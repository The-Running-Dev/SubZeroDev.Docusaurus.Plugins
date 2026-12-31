# Decision log

Append-only. Newest at the top. The rejected alternatives are the point — without them, every future session relitigates the same choice.

Once the entries pass 64 KiB, `node tools/decisions.ts --rotate` moves the oldest word for word into `design/decisions/` and lists every entry in an `## Index` here; `--show "<words>"` prints an archived one.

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

## Open
<Questions still undecided. A *todo* noticed while building is a GitHub issue, not an entry here.>
