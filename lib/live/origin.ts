// Only an operator-supplied origin can be used in outbound links.
export function applicationOrigin(raw?: string) {
  if (!raw) return undefined
  try {
    const parsed = new URL(raw)
    if (raw !== parsed.origin && raw !== parsed.origin + '/') return undefined
    if (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(parsed.hostname))
    )
      return parsed.origin
  } catch {
    return undefined
  }
}
