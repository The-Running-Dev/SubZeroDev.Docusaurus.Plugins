# First proof plan

A short plan for the first proof only. It is not the design (`10-design.md`) or the slice plan
(`30-slices.md`), neither of which exists yet.

## Direction (mine)

A newly published page is provided by server-side rendering.

## Proposed steps (inferred, open to change at design)

1. Build a minimal sample site once, then publish an article with a never-before-seen slug as data only.
2. Serve that article as HTML rendered outside `docusaurus build`, with its title, canonical URL,
   metadata and body in the response. An unknown path returns a real 404.
3. Check the raw response with JavaScript disabled, then check that the page hydrates without errors
   and that in-app navigation reaches it.
4. Confirm the built bundles, route table and process start time are unchanged, and that update and
   delete behave the same way.
5. In the same production build, with the real theme, repeat add, update and delete for one
   documentation page, including its sidebar entry, and one JSON page. Check direct loading, the raw
   response, HTTP status, history and anchors, and navigation both ways between these and built
   pages, without a full page reload.
6. Record the routing and rendering mechanism as a decision before any feature is added.

The proof fails if steps 2, 3 or 5 cannot be met without a patched or forked Docusaurus core. A
separate renderer that does not use the site's theme and router does not pass.

## Open

- Whether HTML is rendered on each request or once at publish time.
- Whether it depends on private, version-specific Docusaurus APIs.
- What a third-party developer's host must run (red team F3).
