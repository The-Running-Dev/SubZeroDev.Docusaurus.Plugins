function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** The form two addresses are compared in: decoded, lower case, no trailing slash. */
export function addressKey(path: string): string {
  const key = path.split('/').map(decode).join('/').toLowerCase().replace(/\/+$/, '');
  return key === '' ? '/' : key;
}

export function isNormalizedAddress(address: unknown): address is string {
  if (typeof address !== 'string' || !address.startsWith('/')) return false;
  if (address === '/') return true;
  if (/[?#\\]/.test(address) || address.endsWith('/')) return false;
  return address
    .slice(1)
    .split('/')
    .map(decode)
    .every((part) => part !== '' && part !== '.' && part !== '..' && !part.includes('/'));
}

export function isBelow(path: string, address: string): boolean {
  const key = addressKey(path);
  const root = addressKey(address);
  return key === root || key.startsWith(`${root}/`);
}

/** Removes the site's base URL. Returns undefined for a path outside the site. */
export function siteRelative(pathname: string, baseUrl: string): string | undefined {
  if (pathname === baseUrl.replace(/\/$/, '')) return '/';
  return pathname.startsWith(baseUrl) ? `/${pathname.slice(baseUrl.length)}` : undefined;
}

/**
 * The address a web server asked for by redirecting to `<address>/?path=<original path>`.
 * Anything that is not below a runtime address is ignored.
 */
export function redirectedPath(
  search: string,
  baseUrl: string,
  addresses: string[],
): string | undefined {
  if (!search.startsWith('?path=')) return undefined;
  const value = decode(search.slice('?path='.length));
  if (!value.startsWith('/') || value.startsWith('//')) return undefined;
  // Resolves dot segments, so that the check below sees where the path really leads.
  const { pathname } = new URL(value.replace(/[?#]/g, encodeURIComponent), 'http://site.invalid');
  const relative = siteRelative(pathname, baseUrl);
  if (relative === undefined) return undefined;
  return addresses.some((address) => isBelow(relative, address)) ? pathname : undefined;
}
