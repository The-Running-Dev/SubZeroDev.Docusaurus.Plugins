import { addressKey } from './address.js';
import { fileUrl, ManifestInvalid, pageBody, parseManifest, type Manifest } from './format.js';

export type ErrorKind =
  | 'ManifestUnavailable'
  | 'ManifestInvalid'
  | 'ContentMissing'
  | 'ContentUnavailable'
  | 'PageNotFound';

export type Page =
  | { status: 'ready'; title: string; body: string; contentUrl: string; manifestUrl: string }
  | { status: 'error'; kind: ErrorKind; message: string };

let manifest: Promise<Manifest> | undefined;

/** Forgets the manifest, so that the next page asks for it again. */
export function forgetManifest(): void {
  manifest = undefined;
}

// One manifest serves one page load; a refresh asks for it again.
function loadManifest(manifestUrl: string): Promise<Manifest> {
  manifest ??= (async () => {
    const response = await fetch(manifestUrl, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`The manifest request answered ${response.status}.`);
    const text = await response.text();
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      throw new ManifestInvalid('The manifest is not valid JSON.');
    }
    return parseManifest(value, manifestUrl);
  })().catch((error: unknown) => {
    manifest = undefined;
    throw error;
  });
  return manifest;
}

export async function loadPage(manifestUrl: string, address: string): Promise<Page> {
  const failed = (kind: ErrorKind, error: unknown): Page => ({
    status: 'error',
    kind: error instanceof ManifestInvalid ? 'ManifestInvalid' : kind,
    message: error instanceof Error ? error.message : String(error),
  });

  let pages: Manifest['pages'];
  try {
    ({ pages } = await loadManifest(manifestUrl));
  } catch (error) {
    return failed('ManifestUnavailable', error);
  }

  const key = addressKey(address);
  const entry = pages.find((page) => addressKey(page.address) === key);
  if (!entry) return { status: 'error', kind: 'PageNotFound', message: 'No entry matches.' };

  try {
    const contentUrl = fileUrl(entry.file, manifestUrl);
    const response = await fetch(contentUrl, { cache: 'no-cache' });
    if (!response.ok) {
      const gone = response.status === 404 || response.status === 410;
      return failed(
        gone ? 'ContentMissing' : 'ContentUnavailable',
        new Error(`The content request answered ${response.status}.`),
      );
    }
    const body = pageBody(await response.text(), entry.format);
    return { status: 'ready', title: entry.title, body, contentUrl, manifestUrl };
  } catch (error) {
    return failed('ContentUnavailable', error);
  }
}
