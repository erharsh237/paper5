import {
  handleContact,
  handleFeedback,
  handleProductFeedback,
  handleForgotPassword,
  handleNotFound,
  handleServerError,
  handleCheckAccount
} from './_publicHandlers.js'
import { handleGithubWebhook } from './_githubWebhook.js'
import { handleSendDigest, handlePublicSprintReport, handleCronDigest } from './_shippedDigest.js'
import { handleScanBlockers, handleCronBlockerScan } from './_blockerDetector.js'
import { handleCronOnboarding, handleUnsubscribeOnboarding } from './_onboardingEmails.js'

const ACTION_HANDLERS = {
  contact: handleContact,
  feedback: handleFeedback,
  'product-feedback': handleProductFeedback,
  'forgot-password': handleForgotPassword,
  'not-found': handleNotFound,
  '500': handleServerError,
  'server-error': handleServerError,
  'check-account': handleCheckAccount,
  'github-webhook': handleGithubWebhook,
  'send-digest': handleSendDigest,
  'sprint-report': handlePublicSprintReport,
  'cron-digest': handleCronDigest,
  'scan-blockers': handleScanBlockers,
  'cron-blockers': handleCronBlockerScan,
  'cron-onboarding': handleCronOnboarding,
  'unsubscribe-onboarding': handleUnsubscribeOnboarding
}

/**
 * Resolves the target public action from the rewritten query param or URL path.
 */
function resolveAction(req) {
  const queryAction = typeof req.query?.action === 'string' ? req.query.action.trim().toLowerCase() : ''
  if (queryAction && ACTION_HANDLERS[queryAction]) {
    return queryAction
  }

  const pathname = String(req.url || '').split('?')[0].toLowerCase()
  if (pathname === '/api/contact') return 'contact'
  if (pathname === '/api/feedback') return 'feedback'
  if (pathname === '/api/product-feedback') return 'product-feedback'
  if (pathname === '/api/forgot-password') return 'forgot-password'
  if (pathname === '/api/check-account') return 'check-account'
  if (pathname === '/api/github-webhook') return 'github-webhook'
  if (pathname === '/api/send-digest') return 'send-digest'
  if (pathname === '/api/sprint-report') return 'sprint-report'
  if (pathname === '/api/scan-blockers') return 'scan-blockers'
  if (pathname === '/api/unsubscribe-onboarding') return 'unsubscribe-onboarding'
  if (pathname === '/api/500' || pathname === '/500') return '500'
  return 'not-found'
}

/**
 * Unified public endpoint consolidating contact, feedback, password recovery,
 * SSR 404 responses, and resilient 500 error handling within Vercel's Serverless Function limit.
 */
export default async function handler(req, res) {
  try {
    const action = resolveAction(req)
    return await ACTION_HANDLERS[action](req, res)
  } catch (err) {
    return handleServerError(req, res, err)
  }
}
