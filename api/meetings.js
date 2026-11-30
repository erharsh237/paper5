import { createClient } from '@supabase/supabase-js'
import { setCorsHeaders } from './_cors.js'
import { checkRateLimit } from './_rateLimit.js'
import { verifyWorkspaceAccess } from './_auth.js'
import { sanitizeError } from './_errors.js'

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty'])
const EVENT_ID_RE = /^[a-zA-Z0-9._:@-]{1,128}$/
const MAX_NOTES_JSON_BYTES = 32768

export function validateMeetingEventId(eventId) {
  if (typeof eventId !== 'string') {
    return { valid: false, error: 'Invalid eventId: must be a non-empty string.' }
  }
  const clean = eventId.trim()
  if (!clean || clean.length > 128) {
    return { valid: false, error: 'Invalid eventId length (1-128 characters required).' }
  }
  if (FORBIDDEN_KEYS.has(clean)) {
    return { valid: false, error: 'Invalid eventId: reserved key name not permitted.' }
  }
  if (!EVENT_ID_RE.test(clean)) {
    return { valid: false, error: 'Invalid eventId format.' }
  }
  return { valid: true, eventId: clean }
}

export function validateMeetingNotesObj(notesObj) {
  if (!notesObj || typeof notesObj !== 'object' || Array.isArray(notesObj)) {
    return { valid: false, error: 'Invalid notesObj: must be a plain object.' }
  }
  try {
    const serialized = JSON.stringify(notesObj)
    if (serialized.length > MAX_NOTES_JSON_BYTES) {
      return { valid: false, error: 'Meeting notes payload exceeds maximum size (32KB).' }
    }
  } catch (_) {
    return { valid: false, error: 'Invalid notesObj payload.' }
  }
  return { valid: true }
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (req.body && typeof req.body === 'string') {
    try { return JSON.parse(req.body) } catch (_) { return {} }
  }
  return req.body || {}
}

export default async function handler(req, res) {
  setCorsHeaders(req, res)
  res.setHeader('Content-Type', 'application/json')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (checkRateLimit(req, res, { max: 120, windowMs: 60000 })) return

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const rawUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

  if (!rawUrl || !serviceKey) {
    return res.status(500).json({ error: 'Server configuration error: Supabase service credentials missing' })
  }

  const supabaseUrl = rawUrl.replace(/["']/g, '').trim()
  const supabaseAdmin = createClient(supabaseUrl, serviceKey.replace(/["']/g, '').trim())
  const body = parseBody(req)
  const { action, workspaceId, eventId, notesObj } = body || {}

  if (!workspaceId) return res.status(400).json({ error: 'Missing workspaceId' })

  const authRes = await verifyWorkspaceAccess(req, supabaseAdmin, workspaceId, { requireActive: true })
  if (authRes.error) {
    return res.status(authRes.status || 403).json({ error: authRes.error })
  }

  const eventValidation = validateMeetingEventId(eventId)
  if (!eventValidation.valid) {
    return res.status(400).json({ error: eventValidation.error })
  }
  const safeEventId = eventValidation.eventId

  try {
    if (action === 'save_event_note') {
      const notesValidation = validateMeetingNotesObj(notesObj)
      if (!notesValidation.valid) {
        return res.status(400).json({ error: notesValidation.error })
      }

      const { data: wsData } = await supabaseAdmin.from('workspaces').select('settings').eq('id', workspaceId).maybeSingle()
      const currentWsSettings = (wsData?.settings && typeof wsData.settings === 'object' && !Array.isArray(wsData.settings)) ? wsData.settings : {}
      const rawCurrentNotes = (currentWsSettings.eventNotes && typeof currentWsSettings.eventNotes === 'object' && !Array.isArray(currentWsSettings.eventNotes))
        ? currentWsSettings.eventNotes
        : {}

      const updatedNotes = {}
      for (const [k, v] of Object.entries(rawCurrentNotes)) {
        if (!FORBIDDEN_KEYS.has(k)) updatedNotes[k] = v
      }
      updatedNotes[safeEventId] = notesObj

      await supabaseAdmin.from('workspaces').update({
        settings: { ...currentWsSettings, eventNotes: updatedNotes }
      }).eq('id', workspaceId)

      return res.status(200).json({ success: true, eventNotes: updatedNotes })
    }

    if (action === 'delete_event_note') {
      const { data: wsData } = await supabaseAdmin.from('workspaces').select('settings').eq('id', workspaceId).maybeSingle()
      const currentWsSettings = (wsData?.settings && typeof wsData.settings === 'object' && !Array.isArray(wsData.settings)) ? wsData.settings : {}
      const rawCurrentNotes = (currentWsSettings.eventNotes && typeof currentWsSettings.eventNotes === 'object' && !Array.isArray(currentWsSettings.eventNotes))
        ? currentWsSettings.eventNotes
        : {}

      const updatedNotes = {}
      for (const [k, v] of Object.entries(rawCurrentNotes)) {
        if (k !== safeEventId && !FORBIDDEN_KEYS.has(k)) updatedNotes[k] = v
      }

      await supabaseAdmin.from('workspaces').update({
        settings: { ...currentWsSettings, eventNotes: updatedNotes }
      }).eq('id', workspaceId)

      return res.status(200).json({ success: true, eventNotes: updatedNotes })
    }

    return res.status(400).json({ error: 'Unknown action' })
  } catch (err) {
    console.error('API meetings error:', err?.message || err)
    return res.status(500).json({ error: sanitizeError(err, 'Failed to process meeting action') })
  }
}
