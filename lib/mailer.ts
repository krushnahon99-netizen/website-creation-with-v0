import 'server-only'

type SendResult = { ok: true } | { ok: false; error: string }

const DEFAULT_SENDER = 'v0 <onboarding@resend.dev>'
const SENDER_PATTERN = /^(?:[^<>]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/

function resolveSender() {
  const configured = process.env.RESEND_FROM_EMAIL?.trim()
  if (configured && SENDER_PATTERN.test(configured)) return configured
  if (configured) {
    console.warn(`[otp] RESEND_FROM_EMAIL is not a valid sender; falling back to ${DEFAULT_SENDER}.`)
  }
  return DEFAULT_SENDER
}

export async function sendOtpEmail(to: string, code: string): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error('[otp] RESEND_API_KEY is not set; cannot deliver verification email.')
    return { ok: false, error: 'Email delivery is not configured yet. Please try again later.' }
  }

  const from = resolveSender()
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `${code} is your v0 verification code`,
        text: `Your v0 verification code is ${code}.\n\nIt expires in 10 minutes. If you didn't request this, you can ignore this email.`,
        html: `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#171717">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:12px;border:1px solid #e5e5e5;padding:32px">
<tr><td style="font-size:20px;font-weight:600;padding-bottom:8px">Verify your email</td></tr>
<tr><td style="font-size:15px;line-height:24px;color:#525252;padding-bottom:24px">Enter this code to finish creating your v0 account.</td></tr>
<tr><td align="center" style="font-family:ui-monospace,Menlo,monospace;font-size:32px;font-weight:600;letter-spacing:6px;background:#f5f5f5;border-radius:8px;padding:16px">${spaced}</td></tr>
<tr><td style="font-size:13px;line-height:20px;color:#737373;padding-top:24px">This code expires in 10 minutes. If you didn&#39;t request it, you can safely ignore this email.</td></tr>
</table></td></tr></table></body></html>`,
      }),
    })

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      console.error('[otp] Resend rejected email:', res.status, body)
      if (res.status === 403 && from === DEFAULT_SENDER) {
        console.error(
          '[otp] The default resend.dev sender can only email your own Resend account. Verify a domain in Resend and set RESEND_FROM_EMAIL to send to any address.',
        )
      }
      return { ok: false, error: "We couldn't send the email. Please try again in a moment." }
    }
    return { ok: true }
  } catch (error) {
    console.error('[otp] Resend request failed:', error)
    return { ok: false, error: "We couldn't send the email. Please try again in a moment." }
  }
}
