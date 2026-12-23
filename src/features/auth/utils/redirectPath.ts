/**
 * Returns a path inside this site to open after signing in.
 *
 * @param {string | null | undefined} raw - Untrusted `redirect` value from the URL or storage.
 * @returns {string} The path itself, or `/` when it is missing or could leave the site.
 */
export function safeRedirectPath(raw: string | null | undefined): string {
  return raw &&
    raw.startsWith('/') &&
    !raw.startsWith('//') &&
    !raw.includes('\\')
    ? raw
    : '/';
}
