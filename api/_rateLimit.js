import crypto from 'crypto'

/**
 * Server-side rate limiter for Vercel Serverless Functions.
 * Supports distributed Upstash Redis REST (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
 * with safe local fallback when Redis env vars are not configured.
 */
const rateLimitMap = new Map()
const bannedIpsSet = new Set()

export function registerBannedIp(ip) {
  if (ip && typeof ip === 'string') bannedIpsSet.add(ip.trim())
}

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now()
  for (const [key, record] of rateLimitMap.entries()) {
    if (now - record.resetTime > 60000) {
      rateLimitMap.delete(key)
    }
  }
}, 300000).unref?.()

/**
 * Check if the incoming request exceeds rate limit.
 * @param {object} req - Incoming HTTP request
 * @param {object} res - Outgoing HTTP response
 * @param {object} options - Rate limit config
 * @param {number} options.max - Max allowed requests within window (default 60)
 * @param {number} options.windowMs - Time window in milliseconds (default 60000 = 1 minute)
 * @returns {boolean} true if request was rate-limited (429 returned), false if allowed to proceed
 */
export function checkRateLimit(req, res, { max = 60, windowMs = 60000 } = {}) {
  // Allow authorized load testing / security audits with secret header
  const loadTestSecret = process.env.LOAD_TEST_SECRET
  if (loadTestSecret && req.headers?.['x-load-test-secret'] === loadTestSecret) {
    res.setHeader('X-RateLimit-Bypass', 'authorized-load-test')
    return false
  }

  // Authoritative proxy header priority: prefer x-real-ip or x-vercel-ip over client-supplied x-forwarded-for
  const realIp = (typeof req.headers['x-real-ip'] === 'string' && req.headers['x-real-ip'].trim()) ||
                 (typeof req.headers['x-vercel-ip'] === 'string' && req.headers['x-vercel-ip'].trim())

  let ip = realIp
  if (!ip) {
    const forwarded = req.headers['x-forwarded-for']
    ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') ||
         req.socket?.remoteAddress ||
         'unknown'
  }

  const endpoint = req.url?.split('?')[0] || ''
  const key = `${ip}:${endpoint}`

  if (ip && bannedIpsSet.has(ip)) {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Your IP address has been permanently suspended from the platform.'
    })
    return true
  }

  const now = Date.now()

  let record = rateLimitMap.get(key)
  if (!record || now > record.resetTime) {
    record = {
      count: 1,
      resetTime: now + windowMs
    }
    rateLimitMap.set(key, record)
  } else {
    record.count++
  }

  const remaining = Math.max(0, max - record.count)
  const resetSeconds = Math.ceil((record.resetTime - now) / 1000)

  res.setHeader('X-RateLimit-Limit', max)
  res.setHeader('X-RateLimit-Remaining', remaining)
  res.setHeader('X-RateLimit-Reset', resetSeconds)

  if (record.count > max) {
    res.setHeader('Retry-After', resetSeconds)
    res.status(429).json({
      error: 'Too many requests',
      message: 'Rate limit exceeded. Please wait before retrying.',
      retryAfter: resetSeconds
    })
    return true
  }

  return false
}

function resolveClientIp(req) {
  const realIp = (typeof req.headers?.['x-real-ip'] === 'string' && req.headers['x-real-ip'].trim()) ||
                 (typeof req.headers?.['x-vercel-ip'] === 'string' && req.headers['x-vercel-ip'].trim())
  if (realIp) return realIp
  const forwarded = req.headers?.['x-forwarded-for']
  return (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') ||
         req.socket?.remoteAddress ||
         'unknown'
}

async function incrementRedisKey(redisUrl, redisToken, key, windowMs) {
  const resp = await fetch(`${redisUrl.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${redisToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify([
      ['INCR', key],
      ['PEXPIRE', key, windowMs, 'NX']
    ])
  })
  if (!resp.ok) throw new Error(`Redis HTTP ${resp.status}`)
  const data = await resp.json()
  if (!Array.isArray(data) || data[0]?.error || data[1]?.error) {
    throw new Error(data?.[0]?.error || data?.[1]?.error || 'Invalid Redis pipeline response')
  }
  const count = Number(data[0]?.result)
  if (!Number.isFinite(count) || count < 1) {
    throw new Error('Invalid Redis INCR result')
  }
  return count
}

function checkLocalKey(key, max, windowMs) {
  const now = Date.now()
  let record = rateLimitMap.get(key)
  if (!record || now > record.resetTime) {
    record = { count: 1, resetTime: now + windowMs }
    rateLimitMap.set(key, record)
  } else {
    record.count++
  }
  return { count: record.count, resetSeconds: Math.max(1, Math.ceil((record.resetTime - now) / 1000)) }
}

/**
 * Distributed per-IP and per-identifier rate limiter for auth endpoints.
 * Uses Upstash Redis REST when UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 * are configured; falls back safely to local sliding-window otherwise.
 */
export async function checkDistributedRateLimit(
  req,
  res,
  { scope = 'auth', identifier = '', maxIp = 10, maxId = 5, windowMs = 60000 } = {}
) {
  const loadTestSecret = process.env.LOAD_TEST_SECRET
  if (loadTestSecret && req.headers?.['x-load-test-secret'] === loadTestSecret) {
    res.setHeader('X-RateLimit-Bypass', 'authorized-load-test')
    return false
  }

  const ip = resolveClientIp(req)
  if (ip && bannedIpsSet.has(ip)) {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Your IP address has been permanently suspended from the platform.'
    })
    return true
  }

  const ipKey = `rl:${scope}:ip:${ip}`
  const cleanId = typeof identifier === 'string' ? identifier.trim().toLowerCase() : ''
  const idHash = cleanId ? crypto.createHash('sha256').update(cleanId).digest('hex').slice(0, 24) : ''
  const idKey = idHash ? `rl:${scope}:id:${idHash}` : ''

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN
  const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production'
  const resetSecDefault = Math.ceil(windowMs / 1000)

  if (redisUrl && redisToken) {
    try {
      res.setHeader('X-RateLimit-Mode', 'distributed-redis')
      const ipCount = await incrementRedisKey(redisUrl, redisToken, ipKey, windowMs)
      if (ipCount > maxIp) {
        res.setHeader('Retry-After', resetSecDefault)
        res.status(429).json({
          error: 'Too many requests',
          message: 'Rate limit exceeded. Please wait before retrying.',
          retryAfter: resetSecDefault
        })
        return true
      }
      if (idKey) {
        const idCount = await incrementRedisKey(redisUrl, redisToken, idKey, windowMs)
        if (idCount > maxId) {
          res.setHeader('Retry-After', resetSecDefault)
          res.status(429).json({
            error: 'Too many requests',
            message: 'Rate limit exceeded. Please wait before retrying.',
            retryAfter: resetSecDefault
          })
          return true
        }
      }
      return false
    } catch (_) {
      if (isProd) {
        res.setHeader('X-RateLimit-Mode', 'unavailable')
        res.status(503).json({
          error: 'Service unavailable',
          message: 'Authentication rate limiting service is temporarily unavailable.'
        })
        return true
      }
      // Non-production fallback to local limiter
    }
  } else if (isProd) {
    res.setHeader('X-RateLimit-Mode', 'unavailable')
    res.status(503).json({
      error: 'Service unavailable',
      message: 'Distributed rate limiting is not configured for production.'
    })
    return true
  }

  res.setHeader('X-RateLimit-Mode', 'local-fallback')
  const ipRes = checkLocalKey(ipKey, maxIp, windowMs)
  if (ipRes.count > maxIp) {
    res.setHeader('Retry-After', ipRes.resetSeconds)
    res.status(429).json({
      error: 'Too many requests',
      message: 'Rate limit exceeded. Please wait before retrying.',
      retryAfter: ipRes.resetSeconds
    })
    return true
  }
  if (idKey) {
    const idRes = checkLocalKey(idKey, maxId, windowMs)
    if (idRes.count > maxId) {
      res.setHeader('Retry-After', idRes.resetSeconds)
      res.status(429).json({
        error: 'Too many requests',
        message: 'Rate limit exceeded. Please wait before retrying.',
        retryAfter: idRes.resetSeconds
      })
      return true
    }
  }
  return false
}
