# Decision log

Append-only. Newest at the top. The rejected alternatives are the point — without them, every future session relitigates the same choice.

Once the entries pass 64 KiB, `node tools/decisions.ts --rotate` moves the oldest word for word into `design/decisions/` and lists every entry in an `## Index` here; `--show "<words>"` prints an archived one.

## 2026-12-31 — S1: a content file that fails for another reason does not reload the page

- **Context:** review found a network drop or server error was treated as a removed file.
- **Chosen:** `ContentMissing` only for 404 or 410; otherwise `ContentUnavailable`, with a retry.
- **Rejected:** reloading on any failure, which replaces a working site with the browser's offline
  page.

## 2026-12-31 — S1: the redirect's `path` is everything after `?path=`

- **Context:** the contract gives the redirect form but not how a path holding `&` or `+` is read,
  and a stock web server does not encode it.
- **Chosen:** the loader reads the rest of the query as the path, as the web server passed it on, and
  decodes it only when the whole path is encoded (it starts `%2F`). It accepts only a path below a
  runtime address, after dot segments are resolved.
- **Rejected:** standard query parsing, which would cut such a path at `&` and turn `+` into a space.

## 2026-12-31 — The plugin only reads; publishing is outside it

- **Context:** the first design put a publisher command in the package. Replaces the publisher parts
  of the entries below and the one-file-per-page source layout.
- **Chosen:** the plugin reads a manifest URL and shows what is there; something external writes it.
  The author's choice.
- **Rejected:** a publish, restore and release-check command in the plugin.

## 2026-12-31 — The web server sends unknown addresses to a content loader route

- **Context:** a direct link to a new page has no file. Replaces the general "fallback page" wording
  below. The author's choice.
- **Chosen:** a rewrite to the catch-all content route; a redirect carrying the original path where a
  host cannot rewrite.
- **Rejected:** relying on the router alone (the server answers before it runs); a custom error page
  (answers "not found" for real pages), left uncovered for now.

## 2026-12-31 — Small choices for the first version

- **Context:** needed to build; each is easy to change later.
- **Chosen:** one file per page with its details inside it; JSON pages carry Markdown in `body`; no
  raw HTML, SVG or diagrams; runtime pages have their own sidebar.
- **Rejected:** a separate index file (two places to edit); an HTML allowlist now (nothing in the
  sample site needs it); changing the theme's sidebar (needed only for the Journal).

## 2026-12-31 — Browser-only first version, reading a public manifest

- **Context:** publishing must not rebuild the site.
- **Chosen:** the browser reads a manifest on each load and renders pages itself; no server program.
  The author's choice.
- **Rejected:** server rendering first (later phase); regenerating static files per publication (a
  second renderer outside the theme).

## 2026-12-31 — New addresses through build-time catch-all routes and host fallback

- **Context:** a direct link to a new page has no file on a static host.
- **Chosen:** routes covering everything below configured addresses, reached through the host's
  fallback page. Still to be proven.
- **Rejected:** a route per page (needs a build); addresses after `#` (changes existing addresses).

## 2026-12-31 — Replaced and removed content files are deleted

- **Context:** a visitor may hold an older manifest.
- **Chosen:** delete them; a visitor who misses a file reloads the page.
- **Rejected:** keeping old files for a while, which would keep serving removed content.

## 2026-12-31 — S3: Markdown is drawn with react-markdown and the theme's elements

- **Context:** downloaded Markdown needs the site's styles and must run nothing.
- **Chosen:** `react-markdown` with tables and the other GitHub additions, raw HTML skipped, and the
  theme's own MDX elements. Images may also be full `http` or `https` addresses elsewhere. Front
  matter is hidden, and a body that starts with `#` gets no second title.
- **Rejected:** MDX in the browser (runs code); converting to HTML and cleaning it (more to get
  wrong than never making the elements).

## 2026-12-31 — A bad entry is skipped

- **Context:** The theme's article list fails on an article without a date. Rejecting the whole
  manifest for one bad entry takes every page down.
- **Chosen:** A bad entry is left out with a console warning, and the rest of the manifest loads
  (author's choice).
- **Rejected:** Rejecting the manifest; showing a made-up date.

## Open
<Questions still undecided. A *todo* noticed while building is a GitHub issue, not an entry here.>
