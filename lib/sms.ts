import 'server-only'

type SendResult = { ok: true } | { ok: false; error: string }

export function isSmsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      (process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_MESSAGING_SERVICE_SID),
  )
}

export async function sendSms(to: string, body: string): Promise<SendResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID
  const authToken = process.env.TWILIO_AUTH_TOKEN
  if (!accountSid || !authToken || !isSmsConfigured()) {
    return { ok: false, error: 'Text messages are not set up yet.' }
  }

  const params = new URLSearchParams({ To: to, Body: body })
  if (process.env.TWILIO_MESSAGING_SERVICE_SID) {
    params.set('MessagingServiceSid', process.env.TWILIO_MESSAGING_SERVICE_SID)
  } else {
    params.set('From', process.env.TWILIO_PHONE_NUMBER!)
  }

  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    })
    if (!res.ok) {
      console.error('[sms] Twilio send failed:', res.status, await res.text().catch(() => ''))
      return { ok: false, error: "We couldn't send the text message. Please try again." }
    }
    return { ok: true }
  } catch (error) {
    console.error('[sms] Twilio request failed:', error)
    return { ok: false, error: "We couldn't send the text message. Please try again." }
  }
}
