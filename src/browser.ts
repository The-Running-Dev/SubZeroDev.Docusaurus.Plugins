import type { ErrorKind } from './load.js';
import { pluginName } from './options.js';

/** The manifest URL as the browser fetches it. */
export const manifestLocation = (manifestUrl: string, baseUrl: string): string =>
  new URL(manifestUrl, new URL(baseUrl, window.location.origin)).href;

/** Reloads once when a listed file is gone, in case the manifest has since changed. */
export function reloadOnce(
  what: string,
  result: { status: 'ready' } | { status: 'error'; kind: ErrorKind }
): boolean {
  const key = `${pluginName}:reloaded:${what}`;
  try {
    if (result.status === 'error' && result.kind === 'ContentMissing') {
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, 'yes');
      window.location.reload();
      return true;
    }
    sessionStorage.removeItem(key);
  } catch {
    // Without session storage there is no way to reload only once, so do not reload.
  }
  return false;
}
