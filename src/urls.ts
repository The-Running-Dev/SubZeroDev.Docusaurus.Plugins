const base = 'https://base.invalid/';
const absolute = /^\s*(?:[a-z][a-z0-9+.-]*:|[\\/]{2})/i;

function parsed(url: string, against: string): URL | undefined {
  try {
    return new URL(url, against);
  } catch {
    return undefined;
  }
}

function decoded(text: string, decode: (value: string) => string): string | undefined {
  try {
    return decode(text);
  } catch {
    return undefined;
  }
}

/** A link target that downloaded content may use, or nothing. */
export function linkTarget(url: string): string | undefined {
  const target = parsed(url, base);
  if (!target || !['http:', 'https:', 'mailto:'].includes(target.protocol)) return undefined;
  // The router decodes a link within the site as it draws it, and throws on a bad escape.
  if (!absolute.test(url) && decoded(url, decodeURI) === undefined) return undefined;
  return url;
}

/**
 * The address of an image in downloaded content, or nothing. A relative path is read against the
 * content file and must stay inside the manifest's location. SVG images are not shown.
 */
export function imageSource(url: string, contentUrl: string, manifestUrl: string): string | undefined {
  const source = parsed(url, contentUrl);
  if (!url || !source || !['http:', 'https:'].includes(source.protocol)) return undefined;
  const path = decoded(source.pathname, decodeURIComponent);
  if (path === undefined || /\.svgz?(?:$|\/)/i.test(path)) return undefined;
  if (!absolute.test(url)) {
    const folder = new URL('.', manifestUrl).href;
    if (/^[\\/]|%2f|%5c/i.test(url) || !source.href.startsWith(folder)) return undefined;
  }
  return source.href;
}
