import html
import os
import yt_dlp
import requests
from fastapi import FastAPI, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi import Depends
from pydantic import BaseModel

app = FastAPI(title="yt-transcript-service")

# Auth: a shared secret, set via SERVICE_TOKEN env var. Requests without it are rejected.
_bearer = HTTPBearer(auto_error=False)
_SERVICE_TOKEN = os.environ.get("SERVICE_TOKEN")


def _check_auth(creds: HTTPAuthorizationCredentials = Depends(_bearer)):
    if not _SERVICE_TOKEN:
        return  # auth disabled if no token configured (local dev)
    if not creds or creds.credentials != _SERVICE_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized")


# One yt-dlp instance reused across requests; extract_info with download=False is cheap.
_ydl_opts = {"quiet": True, "skip_download": True, "no_warnings": True}
_ydl = yt_dlp.YoutubeDL(_ydl_opts)

PREFERRED_LANGS = ("en", "en-US", "en-GB")


class TranscriptRequest(BaseModel):
    video_id: str  # 11-char YouTube video ID


def _format_duration(seconds):
    if not seconds:
        return "Unknown"
    seconds = int(seconds)
    h, rem = divmod(seconds, 3600)
    m, s = divmod(rem, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def _pick_track(info):
    """Return a subtitle track and its language, preferring manual english then auto."""
    # subtitles = manual, automatic_captions = auto-generated. Prefer manual english, fall back to auto.
    # Skip 'live_chat' — it's not a real caption track.
    for key in ("subtitles", "automatic_captions"):
        subs = info.get(key) or {}
        # Note: keys may include 'live_chat' or 'live_chat_surrogate' — skip them
        real = {k: v for k, v in subs.items() if "live_chat" not in k}
        for lang in PREFERRED_LANGS:
            if lang in real:
                return real[lang], lang
        # any first real language track
        if real:
            first_lang = next(iter(real))
            return real[first_lang], first_lang
    return None, None


def _fetch_track_text(track):
    """Download a track's text from its best format URL. Returns joined text."""
    if not track:
        return None
    # formats are ordered; prefer a vtt/srv3/json3 text format
    fmts = track if isinstance(track, list) else [track]
    for fmt in fmts:
        url = fmt.get("url")
        if not url:
            continue
        ext = fmt.get("ext", "")
        resp = requests.get(url, timeout=30)
        if resp.status_code != 200:
            continue
        body = resp.text
        if ext == "json3" or "json3" in (fmt.get("format") or ""):
            return _parse_json3(body)
        if ext in ("vtt", "srv3") or body.lstrip().startswith("WEBVTT"):
            return _parse_vtt(body)
        # plain text
        return html.unescape(body).strip() or None
    return None


def _parse_json3(body):
    import json
    try:
        data = json.loads(body)
    except json.JSONDecodeError:
        return None
    # youtube timedtext json3: {"events":[{tStartMs, segs:[{utf8}]}]}
    events = data.get("events") or []
    parts = []
    for ev in events:
        for seg in ev.get("segs") or []:
            txt = (seg.get("utf8") or "").strip()
            if txt:
                parts.append(txt)
    return " ".join(parts).strip() or None


def _parse_vtt(body):
    parts = []
    for line in body.splitlines():
        stripped = line.strip()
        if not stripped or stripped == "WEBVTT" or "-->" in stripped:
            continue
        parts.append(stripped)
    return " ".join(parts).strip() or None


@app.post("/transcript", dependencies=[Depends(_check_auth)])
def get_transcript(req: TranscriptRequest):
    vid = req.video_id.strip()
    if not vid or len(vid) > 12:
        raise HTTPException(status_code=400, detail="Invalid video ID")

    try:
        info = _ydl.extract_info(f"https://www.youtube.com/watch?v={vid}", download=False)
    except Exception as exc:
        raise HTTPException(status_code=404, detail=f"Video unavailable: {exc}")

    track, lang = _pick_track(info)
    transcript = _fetch_track_text(track)
    if not transcript:
        raise HTTPException(status_code=404, detail="No captions available for this video")

    return {
        "transcript": transcript,
        "title": info.get("title"),
        "duration": _format_duration(info.get("duration")),
        "video_id": vid,
        "language": lang,
    }


@app.get("/health")
def health():
    return {"status": "ok"}
