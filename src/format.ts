import { addressKey, isNormalizedAddress } from './address.js';

export type PageKind = 'article' | 'doc' | 'page';

export interface PageEntry {
  id: string;
  address: string;
  kind: PageKind;
  format: 'markdown' | 'json';
  file: string;
  title: string;
  summary?: string;
  date?: string;
  tags?: string[];
  sidebarPosition?: number;
}

export interface Manifest {
  pages: PageEntry[];
  data?: Record<string, string>;
}

export class ManifestInvalid extends Error {
  override name = 'ManifestInvalid';
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** Resolves a manifest's file reference, which must stay inside the manifest's location. */
export function fileUrl(file: unknown, manifestUrl: string): string {
  if (
    !isText(file) ||
    file.startsWith('/') ||
    file.includes('\\') ||
    /%2f|%5c/i.test(file) ||
    /^[a-z][a-z0-9+.-]*:/i.test(file)
  ) {
    throw new ManifestInvalid(`"${String(file)}" is not a relative file reference.`);
  }
  const folder = new URL('.', manifestUrl).href;
  const url = new URL(file, manifestUrl).href;
  if (!url.startsWith(folder)) {
    throw new ManifestInvalid(`"${file}" is outside the manifest's location.`);
  }
  return url;
}

function checkEntry(page: unknown, manifestUrl: string, addresses: Set<string>): PageEntry {
  const fail = (what: string): never => {
    throw new ManifestInvalid(what);
  };
  if (!isObject(page)) fail('is not an object');
  const entry = page as Record<string, unknown>;
  if (!isText(entry.id)) fail('has no "id"');
  if (!isText(entry.title)) fail('has no "title"');
  if (!isNormalizedAddress(entry.address)) fail('has no valid "address"');
  if (!['article', 'doc', 'page'].includes(entry.kind as string)) fail('has an unknown "kind"');
  if (!['markdown', 'json'].includes(entry.format as string)) fail('has an unknown "format"');
  for (const name of ['summary', 'date'] as const) {
    if (entry[name] !== undefined && typeof entry[name] !== 'string') fail(`has a bad "${name}"`);
  }
  if (entry.kind === 'article' && Number.isNaN(Date.parse((entry.date as string) ?? ''))) {
    fail('is an article without a readable "date"');
  }
  const tags = entry.tags;
  if (tags !== undefined && !(Array.isArray(tags) && tags.every(isText))) fail('has bad "tags"');
  if (entry.sidebarPosition !== undefined && typeof entry.sidebarPosition !== 'number') {
    fail('has a bad "sidebarPosition"');
  }
  fileUrl(entry.file, manifestUrl);
  const key = addressKey(entry.address as string);
  if (addresses.has(key)) fail(`repeats the address "${entry.address}"`);
  addresses.add(key);
  return entry as unknown as PageEntry;
}

/** Runs a check, and reports and drops what fails it. */
function keep<T>(what: string, check: () => T): T[] {
  try {
    return [check()];
  } catch (error) {
    if (!(error instanceof ManifestInvalid)) throw error;
    console.warn(`[runtime-content] Skipped ${what}: ${error.message}`);
    return [];
  }
}

/** A bad entry is left out. Only a manifest without a "pages" list or a "data" object fails. */
export function parseManifest(value: unknown, manifestUrl: string): Manifest {
  if (!isObject(value) || !Array.isArray(value.pages)) {
    throw new ManifestInvalid('The manifest has no "pages" list.');
  }
  const addresses = new Set<string>();
  const pages = value.pages.flatMap((page: unknown, index) =>
    keep(`page ${index + 1} of the manifest`, () => checkEntry(page, manifestUrl, addresses)),
  );
  if (value.data === undefined) return { pages };
  if (!isObject(value.data)) throw new ManifestInvalid('The manifest\'s "data" is not an object.');
  const data = Object.entries(value.data).flatMap(([name, file]) =>
    keep(`data "${name}" of the manifest`, () => {
      fileUrl(file, manifestUrl);
      return [name, file as string] as const;
    }),
  );
  return { pages, data: Object.fromEntries(data) };
}

/** The Markdown body of a page file. */
export function pageBody(text: string, format: PageEntry['format']): string {
  if (format === 'markdown') return text;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ManifestInvalid('A page file is not valid JSON.');
  }
  if (!isObject(value) || typeof value.body !== 'string') {
    throw new ManifestInvalid('A JSON page file has no "body" text.');
  }
  return value.body;
}
