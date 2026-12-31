# Contract — browser-only first version

Written from [10-design.md](10-design.md).

## Invariants

1. Built assets, routes and the running site are unchanged by any publication.
2. The manifest is replaced only after every file it refers to is in place.
3. A content file's name is derived from its bytes; a published file is never edited.
4. Each publication number is greater than the one it replaces.
5. No two entries share a normalized address, and no entry takes a built address.
6. A removed identity returns only when the author names it.
7. Every file reference in a manifest is relative and resolves inside the manifest's location.
8. Nothing downloaded is run as code. Downloaded markup reaches the page only through the renderer's
   allowlist, and link and image targets only with an allowed scheme.
9. One page load shows content from one manifest.
10. Publisher state is never written inside the publish folder.

## Public surface

```ts
export interface RuntimeContentOptions {
  manifestUrl: string;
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

export interface PublishOptions {
  sourceDir: string;
  publishDir: string;
  stateDir: string;
  builtAddressList: string;
  republish?: string[]; // removed identities to bring back
}
export function publish(options: PublishOptions): Promise<PublishResult>;
export function restore(options: PublishOptions, snapshot: number): Promise<PublishResult>;
export function checkRelease(builtAddressList: string, publishDir: string): Promise<AddressConflict[]>;

export interface PublishResult {
  publication: number;
  added: string[];
  changed: string[];
  removed: string[];
}
export interface AddressConflict {
  address: string;
  pageId: string;
}
```

The web server sends unknown addresses below a runtime address to that address's content loader:
by rewrite (preferred), or by redirect to `<runtime address>/?path=<original path>`. The loader
ignores a `path` that is not below a runtime address.

The publisher functions are also a command: `publish`, `restore`, `check-release`.

## Persisted schemas

```ts
export type PageKind = 'article' | 'doc' | 'page';

export interface Manifest {
  publication: number; // a counter, not a schema version
  pages: PageEntry[];
  data: Record<string, string>; // name -> file
}

export interface PageEntry {
  id: string;
  address: string; // normalized, site-relative
  kind: PageKind;
  format: 'markdown' | 'json';
  file: string;
  title: string;
  summary?: string;
  date?: string; // ISO 8601
  tags?: string[];
  sidebarPosition?: number;
}
```

A normalized address starts with `/`, has no trailing slash, query or fragment, has one encoding for
each character, and is compared without regard to letter case.

## Error semantics

| Error | Raised when | Result | Retry |
| --- | --- | --- | --- |
| `ManifestUnavailable` | Fetch fails | Error view on runtime pages | Visitor retries |
| `ManifestInvalid` | Shape, address or reference check fails | Error view; nothing from it is shown | After republishing |
| `ContentMissing` | A referenced file is not found | One full reload, then error view | Automatic once |
| `PageNotFound` | No entry matches | Not-found view | No |
| `SourceInvalid` | Source cannot be read or an entry is incomplete | Publication refused | After fixing |
| `AddressConflict` | Invariant 5 would break | Publication or release refused | After fixing |
| `StalePublication` | Manifest is not the publisher's last, or the lock is held | Publication refused | After resolving |

`RuntimeContentError` is the union of the first four.

## Source layout

- `pages/`: one file per page. A `.md` file gives its details in front matter; a `.json` file gives
  them as fields, with its Markdown in `body`.
- Details are the `PageEntry` fields except `format` and `file`. `id`, `address`, `kind` and `title`
  are required.
- `data/<name>.json`: a named data file. `assets/`: images, referred to by relative path.

## Renderer allowlist

Markdown elements and tables only. Raw HTML is not rendered, SVG assets are refused and diagram
blocks show as code.

## Unresolved

- What the Journal needs beyond this, including its existing documentation sidebar.
