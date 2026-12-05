import 'server-only'

type DevOtpEntry = {
  code: string
  expiresAt: number
}

const globalStore = globalThis as unknown as {
  __v0DevOtpMap?: Map<string, DevOtpEntry>
}

function getMap() {
  if (!globalStore.__v0DevOtpMap) {
    globalStore.__v0DevOtpMap = new Map()
  }
  return globalStore.__v0DevOtpMap
}

export function setDevOtp(email: string, code: string) {
  if (process.env.NODE_ENV === 'production') return
  getMap().set(email.toLowerCase(), {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
  })
}

export function getDevOtp(email: string): string | undefined {
  if (process.env.NODE_ENV === 'production') return undefined
  const entry = getMap().get(email.toLowerCase())
  if (!entry || entry.expiresAt < Date.now()) return undefined
  return entry.code
}
