import { cacheGet, cacheSet } from '../../utils/cache'

// The yt-dlp service (see yt-service/). Set NUXT_YT_SERVICE_URL / NUXT_YT_SERVICE_TOKEN in .env.
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const SERVICE_URL = config.ytServiceUrl as string
  const SERVICE_TOKEN = config.ytServiceToken as string
  const body = await readBody(event)
  const { url } = body

  if (!url) {
    throw createError({ statusCode: 400, message: 'YouTube URL is required' })
  }

  const videoId = extractVideoId(url)
  if (!videoId) {
    throw createError({ statusCode: 400, message: 'Invalid YouTube URL' })
  }

  if (!SERVICE_URL) {
    throw createError({ statusCode: 500, message: 'YT_SERVICE_URL not configured' })
  }

  const cached = cacheGet(`yt:${videoId}`)
  if (cached) return JSON.parse(cached)

  try {
    const r: any = await $fetch(`${SERVICE_URL}/transcript`, {
      method: 'POST',
      headers: SERVICE_TOKEN ? { Authorization: `Bearer ${SERVICE_TOKEN}` } : undefined,
      body: { video_id: videoId },
    })

    const result = {
      transcript: r.transcript,
      title: r.title,
      duration: r.duration,
      videoId,
      language: r.language || 'en',
    }
    cacheSet(`yt:${videoId}`, JSON.stringify(result))
    return result
  } catch (error: any) {
    if (error.statusCode) throw error
    throw createError({
      statusCode: 500,
      message: error.message || 'Failed to fetch transcript',
    })
  }
})

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtube\.com\/watch\?.+&v=)([^&]+)/,
    /youtu\.be\/([^?&]+)/,
    /youtube\.com\/embed\/([^?&]+)/,
    /youtube\.com\/shorts\/([^?&]+)/,
    /youtube\.com\/v\/([^?&]+)/,
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match?.[1]) return match[1]
  }

  // If it looks like just a video ID (11 chars)
  if (/^[a-zA-Z0-9_-]{11}$/.test(url)) return url

  return null
}
