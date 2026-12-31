# Contract — browser-only first version

Written from [10-design.md](10-design.md).

## Invariants

Numbers are not reused; the missing ones described publishing, which is outside the plugin.

- **1.** Built assets, routes and the running site are unchanged by any content change.
- **5.** No two manifest entries share a normalized address. A built page wins over an entry with its
  address.
- **7.** Every file reference in a manifest is relative and resolves inside the manifest's location.
- **8.** Nothing downloaded is run as code. Downloaded markup reaches the page only through the
  renderer's allowlist, and link and image targets only with an allowed scheme.
- **9.** One page load uses one manifest.
- **11.** The plugin only reads: it writes and uploads nothing.
- **12.** An entry that is not in the manifest is not shown after a reload.

## Public surface

```ts
export interface RuntimeContentOptions {
  manifestUrl: string; // may be on another origin
  addresses: string[]; // e.g. ['/content']; each covers everything below it
}

export default function runtimeContentPlugin(
  context: LoadContext,
  options: RuntimeContentOptions,
): Plugin;

// For the site's own React pages
export function useRuntimePages(filter?: {
  kind?: PageKind;
  tag?: string;
}): LoadState<PageEntry[]>;
export function useRuntimeData(name: string): LoadState<unknown>;

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; error: RuntimeContentError };
```

The web server sends unknown addresses below a runtime address to that address's content loader:
by rewrite (preferred), or by redirect to `<runtime address>/?path=<original path>`. The loader
ignores a `path` that is not below a runtime address.

The first runtime address shows the article list, with tags under `<address>/tags`. A manifest entry
with one of those addresses wins over the list.

## Content format

This is everything a tool must produce. There is no versioned schema.

```ts
export type PageKind = 'article' | 'doc' | 'page';

export interface Manifest {
  pages: PageEntry[];
  data?: Record<string, string>; // name -> JSON file
}

export interface PageEntry {
  id: string;
  address: string; // normalized, site-relative
  kind: PageKind;
  format: 'markdown' | 'json';
  file: string; // relative to the manifest URL
  title: string;
  summary?: string;
  date?: string; // ISO 8601; required for an article
  tags?: string[];
  sidebarPosition?: number;
}
```

- A `markdown` file is the page body. A `json` page file is an object with its Markdown in `body`.
- Images are referred to by path relative to the content file.
- A normalized address starts with `/`, has no trailing slash, query or fragment, has one encoding
  for each character, and is compared without regard to letter case.
- A tool that wants readers never to see old and new content mixed gives a changed file a new name
  and replaces the manifest last.

## Error semantics

A single bad entry (a missing or wrong field, an article without a readable `date`, a repeated
address, or a file reference outside the manifest's location) is left out with a console warning, and
the rest of the manifest is used. Of two entries with one address, the first is kept.

| Error | Raised when | Result | Retry |
| --- | --- | --- | --- |
| `ManifestUnavailable` | Fetch fails | Error view on runtime pages | Visitor retries |
| `ManifestInvalid` | No `pages` list, `data` not an object, or the manifest or a page file is not valid JSON | Error view; nothing from it is shown | After the manifest is fixed |
| `ContentMissing` | A referenced file is not found | One full reload, then error view | Automatic once |
| `ContentUnavailable` | A referenced file cannot be fetched for another reason | Error view | Visitor retries |
| `PageNotFound` | No entry matches | Not-found view | No |

`RuntimeContentError` is the union of these.

## Renderer allowlist

Markdown elements and tables only. Raw HTML is not rendered, SVG images are not shown and diagram
blocks show as code.

## Unresolved

- What the Journal needs beyond this, including joining its existing documentation sidebar.
