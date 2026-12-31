const base = 'https://base.invalid/';
const absolute = /^\s*(?:[a-z][a-z0-9+.-]*:|[\\/]{2})/i;

function parsed(url: string, against: string): URL | undefined {
  try {
    return new URL(url, against);
  } catch {
    return undefined;
  }
}

/** A link target that downloaded content may use, or nothing. */
export function linkTarget(url: string): string | undefined {
  const target = parsed(url, base);
  return target && ['http:', 'https:', 'mailto:'].includes(target.protocol) ? url : undefined;
}

/**
 * The address of an image in downloaded content, or nothing. A relative path is read against the
 * content file and must stay inside the manifest's location. SVG images are not shown.
 */
export function imageSource(url: string, contentUrl: string, manifestUrl: string): string | undefined {
  const source = parsed(url, contentUrl);
  if (!url || !source || !['http:', 'https:'].includes(source.protocol)) return undefined;
  if (/\.svgz?(?:$|\/)/i.test(source.pathname.replace(/%2e/gi, '.'))) return undefined;
  if (!absolute.test(url)) {
    const folder = new URL('.', manifestUrl).href;
    if (/^[\\/]|%2f|%5c/i.test(url) || !source.href.startsWith(folder)) return undefined;
  }
  return source.href;
}
