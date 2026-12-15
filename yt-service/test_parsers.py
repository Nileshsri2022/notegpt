"""Self-check for the transcript parsers. Run: .venv/Scripts/python test_parsers.py"""
from main import _parse_json3, _parse_vtt, _format_duration

# json3
j3 = '{"events":[{"tStartMs":0,"segs":[{"utf8":"hello "}]},{"tStartMs":1000,"segs":[{"utf8":"world"}]}]}'
assert _parse_json3(j3) == "hello world", f"json3 got: {_parse_json3(j3)}"
assert _parse_json3("not json") is None

# vtt
vtt = "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nline one\n\n00:00:01.000 --> 00:00:02.000\nline two\n"
assert _parse_vtt(vtt) == "line one line two", f"vtt got: {_parse_vtt(vtt)}"
assert _parse_vtt("") is None

# durations
assert _format_duration(213) == "3:33"
assert _format_duration(3725) == "1:02:05"
assert _format_duration(None) == "Unknown"

print("All parser checks passed")
