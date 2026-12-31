import { addressKey } from './address.js';
import {
  fileUrl,
  ManifestInvalid,
  pageBody,
  parseManifest,
  type Manifest,
  type PageEntry,
} from './format.js';
import { articles, articleTags, docs, listAddress, type Tag } from './listing.js';

export type ErrorKind =
  | 'ManifestUnavailable'
  | 'ManifestInvalid'
  | 'ContentMissing'
  | 'ContentUnavailable'
  | 'PageNotFound';

export interface Failure {
  status: 'error';
  kind: ErrorKind;
  message: string;
}

export type Page =
  | {
      status: 'ready';
      view: 'page';
      title: string;
      body: string;
      contentUrl: string;
      manifestUrl: string;
      /** The documentation sidebar, for a documentation entry. */
      sidebar?: PageEntry[];
    }
  | { status: 'ready'; view: 'list'; articles: PageEntry[] }
  | { status: 'ready'; view: 'tags'; tags: Tag[] }
  | { status: 'ready'; view: 'tag'; tag: Tag; articles: PageEntry[] }
  | Failure;

export type Loaded<T> = { status: 'ready'; value: T } | Failure;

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

function failed(kind: ErrorKind, error: unknown): Failure {
  return {
    status: 'error',
    kind: error instanceof ManifestInvalid ? 'ManifestInvalid' : kind,
    message: error instanceof Error ? error.message : String(error),
  };
}

/** Fetches a file the manifest refers to. */
async function loadFile(
  manifestUrl: string,
  file: string
): Promise<Loaded<{ url: string; text: string }>> {
  try {
    const url = fileUrl(file, manifestUrl);
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) {
      const gone = response.status === 404 || response.status === 410;
      return failed(
        gone ? 'ContentMissing' : 'ContentUnavailable',
        new Error(`The content request answered ${response.status}.`)
      );
    }
    return { status: 'ready', value: { url, text: await response.text() } };
  } catch (error) {
    return failed('ContentUnavailable', error);
  }
}

export async function loadPages(manifestUrl: string): Promise<Loaded<PageEntry[]>> {
  try {
    return { status: 'ready', value: (await loadManifest(manifestUrl)).pages };
  } catch (error) {
    return failed('ManifestUnavailable', error);
  }
}

export async function loadData(manifestUrl: string, name: string): Promise<Loaded<unknown>> {
  let data: Manifest['data'];
  try {
    ({ data } = await loadManifest(manifestUrl));
  } catch (error) {
    return failed('ManifestUnavailable', error);
  }
  if (!data || !Object.hasOwn(data, name)) {
    return failed('ContentMissing', new Error(`The manifest lists no data named "${name}".`));
  }
  const file = await loadFile(manifestUrl, data[name]!);
  if (file.status === 'error') return file;
  try {
    return { status: 'ready', value: JSON.parse(file.value.text) as unknown };
  } catch {
    return failed(
      'ContentUnavailable',
      new ManifestInvalid(`The data file for "${name}" is not valid JSON.`)
    );
  }
}

/** The page at an address. An entry in the manifest wins over a list with the same address. */
export async function loadPage(
  manifestUrl: string,
  address: string,
  listRoot: string
): Promise<Page> {
  const manifestPages = await loadPages(manifestUrl);
  if (manifestPages.status === 'error') return manifestPages;
  const pages = manifestPages.value;
  const notFound: Page = { status: 'error', kind: 'PageNotFound', message: 'No entry matches.' };

  const key = addressKey(address);
  const entry = pages.find((page) => addressKey(page.address) === key);
  if (!entry) {
    const list = listAddress(address, listRoot);
    if (!list) return notFound;
    if (list.view === 'list') return { status: 'ready', view: 'list', articles: articles(pages) };
    const tags = articleTags(pages);
    if (list.view === 'tags') return { status: 'ready', view: 'tags', tags };
    const tag = tags.find((candidate) => candidate.key === list.tag);
    if (!tag) return notFound;
    return { status: 'ready', view: 'tag', tag, articles: articles(pages, tag.key) };
  }

  const file = await loadFile(manifestUrl, entry.file);
  if (file.status === 'error') return file;
  try {
    return {
      status: 'ready',
      view: 'page',
      title: entry.title,
      body: pageBody(file.value.text, entry.format),
      contentUrl: file.value.url,
      manifestUrl,
      sidebar: entry.kind === 'doc' ? docs(pages) : undefined,
    };
  } catch (error) {
    return failed('ContentUnavailable', error);
  }
}
