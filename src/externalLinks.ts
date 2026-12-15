const REPOSITORY = 'https://github.com/CubE135/LoL-SkinAnalyst'

/** Only this app's own GitHub pages may be opened in the default browser. */
export function isAllowedExternalUrl(url: string): boolean {
  if (!URL.canParse(url)) return false
  // The parsed href has "../" segments already resolved.
  const { href } = new URL(url)
  return href === REPOSITORY || href.startsWith(`${REPOSITORY}/`)
}
