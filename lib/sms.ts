import 'server-only'

type SmsResult = { ok: true } | { ok: false; error: string }

const NOT_CONFIGURED = "Text message verification isn't set up yet. Please try again later."
const SEND_FAILED = "We couldn't send a code to that number. Check it and try again."

function getTwilioConfig() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim()
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim()
  const from = process.env.TWILIO_PHONE_NUMBER?.trim()
  if (!accountSid || !authToken || !from) return null
  return { accountSid, authToken, from }
}

export function checkSmsDelivery(): SmsResult {
  return getTwilioConfig() ? { ok: true } : { ok: false, error: NOT_CONFIGURED }
}

export async function sendOtpSms(to: string, code: string): Promise<SmsResult> {
  const config = getTwilioConfig()
  if (!config) {
    console.error('[otp] SMS not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER.')
    return { ok: false, error: NOT_CONFIGURED }
  }

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(config.accountSid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: to,
        From: config.from,
        Body: `Your v0 verification code is ${code}`,
      }),
    },
  )

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error('[otp] Twilio rejected the SMS:', response.status, detail)
    return { ok: false, error: SEND_FAILED }
  }

  return { ok: true }
}
