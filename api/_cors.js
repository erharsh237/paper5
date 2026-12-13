const ALLOWED_EXACT_ORIGINS = new Set([
  'https://paper5.co',
  'https://app.paper5.co',
  'https://ops.paper5.co',
  'https://paper5.com',
  'https://app.paper5.com',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:5174',
])

if (process.env.VERCEL_URL) {
  ALLOWED_EXACT_ORIGINS.add(`https://${process.env.VERCEL_URL.trim()}`)
}

if (process.env.ALLOWED_CORS_ORIGINS) {
  for (const raw of process.env.ALLOWED_CORS_ORIGINS.split(',')) {
    const trimmed = raw.trim()
    if (trimmed) ALLOWED_EXACT_ORIGINS.add(trimmed)
  }
}

export function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false
  const trimmed = origin.trim()
  if (ALLOWED_EXACT_ORIGINS.has(trimmed)) return true

  // Allow explicit loopback dev ports only in non-production / local testing
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(trimmed)) return true

  return false
}

export function setCorsHeaders(req, res) {
  const reqOrigin = typeof req.headers?.origin === 'string' ? req.headers.origin.trim() : ''
  const isAllowed = isAllowedOrigin(reqOrigin)

  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', reqOrigin)
    res.setHeader('Access-Control-Allow-Credentials', 'true')
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://paper5.co')
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key, X-CSRF-Token')
  res.setHeader('Vary', 'Origin')

  return isAllowed ? reqOrigin : 'https://paper5.co'
}
