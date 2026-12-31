import { addressKey } from './address.js';
import type { PageEntry } from './format.js';

export interface Tag {
  /** The tag in lower case, which is how tags are compared. */
  key: string;
  /** The first spelling the manifest uses. */
  label: string;
  count: number;
}

export type ListAddress = { view: 'list' } | { view: 'tags' } | { view: 'tag'; tag: string };

const time = (entry: PageEntry) => Date.parse(entry.date ?? '') || 0;

/** The router fails on a link to a tag with "%" in it, so a tag is compared and linked without. */
const tagKey = (label: string): string => label.toLowerCase().replace(/%/g, '-');

/** The tags of one entry, each once however it is spelled. */
export function entryTags(entry: PageEntry): Map<string, string> {
  const tags = new Map<string, string>();
  for (const label of entry.tags ?? []) {
    const key = tagKey(label);
    if (!tags.has(key)) tags.set(key, label);
  }
  return tags;
}

export const hasTag = (entry: PageEntry, tag: string): boolean => entryTags(entry).has(tagKey(tag));

/** The articles, newest first. */
export function articles(pages: PageEntry[], tag?: string): PageEntry[] {
  return pages
    .filter((entry) => entry.kind === 'article' && (tag === undefined || hasTag(entry, tag)))
    .sort((one, other) => time(other) - time(one));
}

/** The tags the articles use. */
export function articleTags(pages: PageEntry[]): Tag[] {
  const tags = new Map<string, Tag>();
  for (const entry of pages) {
    if (entry.kind !== 'article') continue;
    for (const [key, label] of entryTags(entry)) {
      const tag = tags.get(key);
      if (tag) tag.count++;
      else tags.set(key, { key, label, count: 1 });
    }
  }
  // Array.from, because the site's compiler turns spreading a Map into a list holding the Map.
  return Array.from(tags.values());
}

/** The documentation entries in sidebar order. Those without a position come last. */
export function docs(pages: PageEntry[]): PageEntry[] {
  const position = (entry: PageEntry) => entry.sidebarPosition ?? Number.MAX_VALUE;
  return pages
    .filter((entry) => entry.kind === 'doc')
    .sort((one, other) => position(one) - position(other));
}

export const tagAddress = (root: string, key: string): string =>
  `${root}/tags/${encodeURIComponent(key)}`;

/**
 * An address as the router writes the current location, so that the theme can tell that a sidebar
 * link is the page shown.
 */
export function routerPath(address: string): string {
  try {
    const decoded = decodeURI(address);
    return decoded.includes('%') ? address : decoded;
  } catch {
    return address;
  }
}

/** Which list, if any, an address below the list root asks for. */
export function listAddress(address: string, root: string): ListAddress | undefined {
  const key = addressKey(address);
  const base = addressKey(root);
  if (key === base) return { view: 'list' };
  if (key === `${base}/tags`) return { view: 'tags' };
  // A tag may contain an encoded slash, so it is read from the address before decoding.
  const parts = address.replace(/\/+$/, '').split('/');
  const last = parts.pop()!;
  if (addressKey(parts.join('/')) !== `${base}/tags`) return undefined;
  try {
    return { view: 'tag', tag: decodeURIComponent(last).toLowerCase() };
  } catch {
    return { view: 'tag', tag: last.toLowerCase() };
  }
}
