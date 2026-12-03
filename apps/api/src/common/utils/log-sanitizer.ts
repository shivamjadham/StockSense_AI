/**
 * Masks credentials, database URIs, JWT bearer strings, and passwords before logging or formatting errors.
 */
export function sanitizeSensitiveText(input: string): string {
  if (!input) return '';
  return input
    .replace(/(postgresql:\/\/[^:]+:)[^@]+(@)/gi, '$1***$2')
    .replace(/(Bearer\s+)[A-Za-z0-9\-_.]+/gi, '$1[REDACTED]')
    .replace(/("?(?:password|secret|token|refreshToken|accessSecret|refreshSecret)"?\s*[:=]\s*"?)[^"\s,}]+/gi, '$1[REDACTED]');
}
