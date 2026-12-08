import { getPlanLimits } from '../src/lib/plans.js'
import { isWorkflowUnlocked } from '../src/lib/workflows.js'

export function resolveAuthoritativePlan(serverPlanId) {
  return getPlanLimits(serverPlanId || 'starter').id
}

export function resolveWorkspacePlanFromRecord(wsRecord) {
  const adminOv = wsRecord?.settings?.admin_override
  if (adminOv?.expiresAt && new Date(adminOv.expiresAt) <= new Date()) {
    return 'starter'
  }
  const rawPlan = wsRecord?.billing_plan_id || wsRecord?.subscription_tier || wsRecord?.settings?.plan || wsRecord?.settings?.subscription_tier || 'starter'
  return resolveAuthoritativePlan(rawPlan)
}

export async function getActiveUserOverride(supabaseAdmin, userId) {
  if (!supabaseAdmin || !userId) return null
  try {
    const nowIso = new Date().toISOString()
    const { data } = await supabaseAdmin
      .from('user_entitlement_overrides')
      .select('id, user_id, override_plan, reason, expires_at, is_active, created_at, updated_at')
      .eq('user_id', userId)
      .eq('is_active', true)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .maybeSingle()
    return data || null
  } catch (_) {
    return null
  }
}

export async function resolveEffectiveUserPlan(supabaseAdmin, userId, fallbackPlan = null) {
  const activeOverride = await getActiveUserOverride(supabaseAdmin, userId)
  if (activeOverride?.override_plan) {
    return {
      plan: resolveAuthoritativePlan(activeOverride.override_plan),
      isLifetime: !activeOverride.expires_at && resolveAuthoritativePlan(activeOverride.override_plan) !== 'starter',
      override: activeOverride
    }
  }
  let rawPlan = fallbackPlan
  if (!rawPlan && supabaseAdmin && userId) {
    const { data: userRow } = await supabaseAdmin
      .from('users')
      .select('billing_plan_id')
      .eq('id', userId)
      .maybeSingle()
    rawPlan = userRow?.billing_plan_id
  }
  return {
    plan: resolveAuthoritativePlan(rawPlan),
    isLifetime: false,
    override: null
  }
}

export function checkSprintLockAllowed(serverPlanId) {
  const plan = resolveAuthoritativePlan(serverPlanId)
  if (!getPlanLimits(plan).hasSprintLock) {
    return {
      allowed: false,
      status: 403,
      error: 'Sprint Scope Lock is not available on the Starter plan. Upgrade to Team or Pro.'
    }
  }
  return { allowed: true, plan }
}

export function checkSprintCreateAllowed({ serverPlanId, requestedStatus = 'active', archived = false, activeSprintCount = 0, requestedWorkflow = null }) {
  const plan = resolveAuthoritativePlan(serverPlanId)
  if (plan === 'starter' && requestedStatus === 'active' && !archived && activeSprintCount >= 1) {
    return {
      allowed: false,
      status: 403,
      error: 'Starter plan allows 1 active sprint at a time. Close or archive the active sprint, or upgrade to Team.'
    }
  }
  if (requestedWorkflow && !isWorkflowUnlocked(requestedWorkflow, plan)) {
    return {
      allowed: false,
      status: 403,
      error: `Workflow "${requestedWorkflow}" is not permitted on the ${plan.toUpperCase()} plan.`
    }
  }
  return { allowed: true, plan }
}

export function checkPaidPlanTransitionAllowed({ currentServerPlanId, requestedPlanId }) {
  const currentPlan = resolveAuthoritativePlan(currentServerPlanId)
  const raw = typeof requestedPlanId === 'string' ? requestedPlanId.toLowerCase().trim() : ''
  const normalizedTarget = raw === 'free' ? 'starter' : (raw === 'scale' ? 'pro' : raw)

  if (normalizedTarget === 'starter') {
    return { allowed: true, targetPlan: 'starter' }
  }
  const isAlreadyEntitled =
    currentPlan === normalizedTarget || (currentPlan === 'pro' && normalizedTarget === 'team')

  if (!isAlreadyEntitled) {
    return {
      allowed: false,
      status: 403,
      error: 'Paid plan activation requires verified billing checkout. Self-service upgrade is disabled.'
    }
  }
  return { allowed: true, targetPlan: normalizedTarget }
}

export function checkWorkspaceCreationAllowed({ serverUserPlanId, existingWorkspaceCount = 0, requestedWorkflow = 'kanban' }) {
  const plan = resolveAuthoritativePlan(serverUserPlanId)
  const limits = getPlanLimits(plan)

  if (!isWorkflowUnlocked(requestedWorkflow, plan)) {
    return {
      allowed: false,
      status: 403,
      error: `Workflow "${requestedWorkflow}" is not permitted on your ${plan.toUpperCase()} plan.`
    }
  }
  if (existingWorkspaceCount !== null && existingWorkspaceCount >= limits.maxWorkspaces) {
    return {
      allowed: false,
      status: 403,
      error: `Workspace quota exceeded: Your ${plan.toUpperCase()} plan allows up to ${limits.maxWorkspaces} workspace${limits.maxWorkspaces === 1 ? '' : 's'}.`
    }
  }
  return { allowed: true, plan, maxWorkspaces: limits.maxWorkspaces }
}

const PROTECTED_WORKSPACE_FIELDS = new Set([
  'billing_plan_id',
  'subscription_tier',
  'plan',
  'planid',
  'billing_status',
  'billing_interval',
  'billing',
  'is_active',
  'grandfathered_workflow',
  'created_by',
  'owner_id',
  'role',
  'roles',
  'permissions',
  'members',
  'member_permissions',
  'entitlements',
  'feature_flags',
  'subscription_id',
  'stripe_customer_id',
  'stripe_subscription_id',
  'quotas',
  'quota',
  '__proto__',
  'constructor',
  'prototype'
])

const ALLOWED_TOP_LEVEL_WORKSPACE_FIELDS = new Set(['name', 'settings'])

const ALLOWED_NESTED_SETTINGS_KEYS = new Set([
  'save_data',
  'strict_passwords',
  'strict_auditing',
  'team_size',
  'agile_workflow',
  'api_keys',
  'description',
  'timezone',
  'notifications',
  'webhook_url',
  'github_repo'
])

const PROTECTED_NESTED_SETTINGS_KEYS = new Set([
  'billing_plan_id',
  'subscription_tier',
  'plan',
  'planid',
  'billing_status',
  'billing_interval',
  'billing',
  'invoices',
  'members',
  'member_permissions',
  'role',
  'roles',
  'permissions',
  'is_active',
  'grandfathered_workflow',
  'created_by',
  'owner_id',
  'subscription_id',
  'quota',
  'quotas',
  'maxworkspaces',
  'maxsprints',
  'maxmembers',
  'entitlements',
  'feature_flags',
  '__proto__',
  'constructor',
  'prototype'
])

export function validateWorkspaceSettingsPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { valid: false, status: 400, error: 'Invalid workspace settings patch: expected a plain object.' }
  }

  let serializedSize = 0
  try {
    serializedSize = JSON.stringify(patch).length
  } catch (_) {
    return { valid: false, status: 400, error: 'Malformed workspace settings patch.' }
  }
  if (serializedSize > 65536) {
    return { valid: false, status: 400, error: 'Workspace settings patch exceeds maximum allowed size (64KB).' }
  }

  const keys = Object.keys(patch)
  if (keys.length === 0) {
    return { valid: false, status: 400, error: 'Empty workspace settings patch.' }
  }

  const sanitizedPatch = {}

  for (const key of keys) {
    const normalizedKey = key.toLowerCase()
    if (PROTECTED_WORKSPACE_FIELDS.has(normalizedKey)) {
      return {
        valid: false,
        status: 403,
        error: `Forbidden: "${key}" is a protected workspace entitlement or ownership field.`
      }
    }
    if (!ALLOWED_TOP_LEVEL_WORKSPACE_FIELDS.has(key)) {
      return {
        valid: false,
        status: 400,
        error: `Unsupported workspace field: "${key}".`
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'name')) {
    if (typeof patch.name !== 'string') {
      return { valid: false, status: 400, error: 'Workspace name must be a string.' }
    }
    const trimmedName = patch.name.trim()
    if (!trimmedName || trimmedName.length > 120) {
      return { valid: false, status: 400, error: 'Workspace name must be between 1 and 120 characters.' }
    }
    sanitizedPatch.name = trimmedName
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'settings')) {
    const rawSettings = patch.settings
    if (!rawSettings || typeof rawSettings !== 'object' || Array.isArray(rawSettings)) {
      return { valid: false, status: 400, error: 'Workspace settings must be a plain object.' }
    }

    const cleanSettings = {}
    for (const sKey of Object.keys(rawSettings)) {
      const normalizedSKey = sKey.toLowerCase()
      if (PROTECTED_NESTED_SETTINGS_KEYS.has(normalizedSKey)) {
        return {
          valid: false,
          status: 403,
          error: `Forbidden: "settings.${sKey}" is a protected entitlement or administrative field.`
        }
      }
      if (!ALLOWED_NESTED_SETTINGS_KEYS.has(sKey)) {
        return {
          valid: false,
          status: 400,
          error: `Unsupported workspace settings key: "${sKey}".`
        }
      }

      const val = rawSettings[sKey]
      if (sKey === 'save_data' || sKey === 'strict_passwords' || sKey === 'strict_auditing') {
        if (typeof val !== 'boolean') {
          return { valid: false, status: 400, error: `settings.${sKey} must be a boolean.` }
        }
        cleanSettings[sKey] = val
      } else if (sKey === 'team_size' || sKey === 'agile_workflow') {
        if (typeof val !== 'string' || val.trim().length > 40) {
          return { valid: false, status: 400, error: `settings.${sKey} must be a string up to 40 characters.` }
        }
        cleanSettings[sKey] = val.trim()
      } else if (sKey === 'description') {
        if (typeof val !== 'string' || val.length > 1000) {
          return { valid: false, status: 400, error: 'settings.description must be a string up to 1000 characters.' }
        }
        cleanSettings[sKey] = val
      } else if (sKey === 'timezone' || sKey === 'github_repo' || sKey === 'webhook_url') {
        if (typeof val !== 'string' || val.length > 500) {
          return { valid: false, status: 400, error: `settings.${sKey} must be a string.` }
        }
        cleanSettings[sKey] = val.trim()
      } else if (sKey === 'api_keys') {
        if (!Array.isArray(val) || val.length > 50) {
          return { valid: false, status: 400, error: 'settings.api_keys must be an array of at most 50 entries.' }
        }
        cleanSettings[sKey] = val.map(k => {
          if (!k || typeof k !== 'object' || Array.isArray(k)) return null
          return {
            id: typeof k.id === 'string' ? k.id.slice(0, 80) : '',
            name: typeof k.name === 'string' ? k.name.slice(0, 120) : '',
            prefix: typeof k.prefix === 'string' ? k.prefix.slice(0, 32) : '',
            token_hash: typeof k.token_hash === 'string' ? k.token_hash.slice(0, 128) : '',
            masked: typeof k.masked === 'string' ? k.masked.slice(0, 64) : '',
            created_at: typeof k.created_at === 'string' ? k.created_at.slice(0, 40) : ''
          }
        }).filter(Boolean)
      } else if (sKey === 'notifications') {
        if (!val || typeof val !== 'object' || Array.isArray(val) || JSON.stringify(val).length > 4096) {
          return { valid: false, status: 400, error: 'settings.notifications must be a plain object under 4KB.' }
        }
        cleanSettings[sKey] = val
      }
    }
    sanitizedPatch.settings = cleanSettings
  }

  return { valid: true, sanitizedPatch }
}
