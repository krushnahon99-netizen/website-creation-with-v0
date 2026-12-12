import 'server-only'
import nodemailer, { type Transporter } from 'nodemailer'

type SendResult = { ok: true } | { ok: false; error: string }

type OtpEmail = { to: string; subject: string; text: string; html: string }

const NOT_CONFIGURED = 'Email delivery is not configured yet. Please try again later.'
const SEND_FAILED = "We couldn't send the email. Please try again in a moment."

const DEFAULT_RESEND_SENDER = 'Krushna <onboarding@resend.dev>'
const SENDER_PATTERN = /^(?:[^<>]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/

let gmailTransport: Transporter | undefined
let gmailTransportKey: string | undefined
let gmailVerifiedKey: string | undefined

function getGmailTransport(user: string, pass: string) {
  const key = `${user}:${pass}`
  if (!gmailTransport || gmailTransportKey !== key) {
    gmailTransport = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    })
    gmailTransportKey = key
    gmailVerifiedKey = undefined
  }
  return gmailTransport
}

async function sendWithGmail(user: string, appPassword: string, email: OtpEmail): Promise<SendResult> {
  const senderName = process.env.MAIL_FROM_NAME?.trim() || 'Krushna'
  const normalizedPass = appPassword.replace(/\s/g, '')
  try {
    await getGmailTransport(user, normalizedPass).sendMail({
      from: { name: senderName, address: user },
      to: email.to,
      subject: email.subject,
      text: email.text,
      html: email.html,
    })
    return { ok: true }
  } catch (error) {
    gmailVerifiedKey = undefined
    console.error('[otp] Gmail SMTP send failed:', error)
    return { ok: false, error: SEND_FAILED }
  }
}

function resolveResendSender() {
  const configured = process.env.RESEND_FROM_EMAIL?.trim()
  if (configured && SENDER_PATTERN.test(configured)) return configured
  if (configured) {
    console.warn(`[otp] RESEND_FROM_EMAIL is not a valid sender; falling back to ${DEFAULT_RESEND_SENDER}.`)
  }
  return DEFAULT_RESEND_SENDER
}

async function sendWithResend(apiKey: string, email: OtpEmail): Promise<SendResult> {
  const from = resolveResendSender()
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text, html: email.html }),
    })

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      console.error('[otp] Resend rejected email:', res.status, body)
      if (res.status === 403 && from === DEFAULT_RESEND_SENDER) {
        console.error(
          '[otp] The default resend.dev sender can only email your own Resend account. Verify a domain in Resend and set RESEND_FROM_EMAIL to send to any address.',
        )
      }
      return { ok: false, error: SEND_FAILED }
    }
    return { ok: true }
  } catch (error) {
    console.error('[otp] Resend request failed:', error)
    return { ok: false, error: SEND_FAILED }
  }
}

function buildOtpEmail(to: string, code: string): OtpEmail {
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`
  return {
    to,
    subject: `${code} is your Krushna verification code`,
    text: `Your Krushna verification code is ${code}.\n\nIt expires in 10 minutes. If you didn't request this, you can ignore this email.`,
    html: `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#171717">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:12px;border:1px solid #e5e5e5;padding:32px">
<tr><td style="font-size:20px;font-weight:600;padding-bottom:8px">Verify your email</td></tr>
<tr><td style="font-size:15px;line-height:24px;color:#525252;padding-bottom:24px">Enter this code to verify your email and continue to Krushna.</td></tr>
<tr><td align="center" style="font-family:ui-monospace,Menlo,monospace;font-size:32px;font-weight:600;letter-spacing:6px;background:#f5f5f5;border-radius:8px;padding:16px">${spaced}</td></tr>
<tr><td style="font-size:13px;line-height:20px;color:#737373;padding-top:24px">This code expires in 10 minutes. If you didn&#39;t request it, you can safely ignore this email.</td></tr>
</table></td></tr></table></body></html>`,
  }
}

/**
 * Better Auth swallows errors thrown from sendVerificationOTP, so the client
 * would see success even when Gmail rejects the credentials. Checking the SMTP
 * login up front lets the request fail visibly instead.
 */
export async function checkEmailDelivery(): Promise<SendResult> {
  const gmailUser = process.env.GMAIL_USER?.trim()
  const gmailPassword = process.env.GMAIL_APP_PASSWORD
  if (gmailUser && gmailPassword) {
    const normalizedPass = gmailPassword.replace(/\s/g, '')
    const key = `${gmailUser}:${normalizedPass}`
    if (gmailVerifiedKey === key) return { ok: true }
    try {
      await getGmailTransport(gmailUser, normalizedPass).verify()
      gmailVerifiedKey = key
      return { ok: true }
    } catch (error) {
      gmailVerifiedKey = undefined
      console.error('[otp] Gmail SMTP login failed. Check GMAIL_USER and GMAIL_APP_PASSWORD:', error)
      return { ok: false, error: SEND_FAILED }
    }
  }
  if (process.env.RESEND_API_KEY) return { ok: true }
  return { ok: false, error: NOT_CONFIGURED }
}

/**
 * Delivers the code through Gmail SMTP when GMAIL_USER and GMAIL_APP_PASSWORD
 * are set (free, any recipient domain), otherwise through Resend.
 */
export async function sendOtpEmail(to: string, code: string): Promise<SendResult> {
  const email = buildOtpEmail(to, code)

  const gmailUser = process.env.GMAIL_USER?.trim()
  const gmailPassword = process.env.GMAIL_APP_PASSWORD
  if (gmailUser && gmailPassword) {
    return sendWithGmail(gmailUser, gmailPassword, email)
  }

  const resendKey = process.env.RESEND_API_KEY
  if (resendKey) {
    return sendWithResend(resendKey, email)
  }

  console.error('[otp] No email provider configured. Set GMAIL_USER and GMAIL_APP_PASSWORD.')
  return { ok: false, error: NOT_CONFIGURED }
}
