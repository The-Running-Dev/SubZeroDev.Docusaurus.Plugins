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
5. Record the routing and rendering mechanism as a decision before any feature is added.

The proof fails if step 2 or 3 cannot be met without a patched or forked Docusaurus core.

## Open

- Whether HTML is rendered on each request or once at publish time.
- Whether it depends on private, version-specific Docusaurus APIs.
- What a third-party developer's host must run (red team F3).
