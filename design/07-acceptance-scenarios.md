# Acceptance scenarios

Scenarios from the [independent red team](redteam/2026-12-31-01-independent.md) to turn into tests. It
is not the design ([10-design.md](10-design.md)) or the slice plan ([30-slices.md](30-slices.md)), and
it selects no mechanism. None of these has been run. Checks of search, feeds, sitemap, MCP, HTTP status,
redirects and the Journal wait for the later [server phase](00-brief.md#phases).

Removal and restore, coherent publication, address ownership and the Journal's rules are checks of
whatever publishes the content, not of the plugin ([brief](00-brief.md#outside-the-plugin)). The
plugin's own checks are in the [slices](30-slices.md).

## Removal and restore (F16)

1. Publish articles A and B as snapshot S1.
2. Delete A, giving S2.
3. Restore S1 to recover B.
4. A stays absent: its address and aliases, data references, search, feeds, sitemap, MCP and the
   site's own caches. B is back.
5. A stale publication job is rejected and does not undo the deletion.

6. A deliberate republish of A succeeds.

How quickly a removal must reach the site's own caches is left to design.

## Coherent publication (F18)

- Interrupt a publication at each output and at activation. The previous complete set stays live.
- Race two publications that add, update and delete the same article. No output goes back to the older
  one, and no MCP reference breaks.
- Move around an already open site during a publication, then restore a snapshot and publish again.

## Address ownership (F20)

- A same-document update succeeds.
- Refused: a trailing-slash or encoded variant of a used address, a reserved path or asset, a generated
  listing or tag route, a redirect or alias, and a rename onto a used address. Existing content and its
  address are unchanged.
- A site release or rollback that introduces a conflicting route is refused.

## Data-only pages (F19)

- Change a project or series list and publish. The page shows it without a rebuild, with its design
  unchanged.

## Journal publishing rules (F22)

- Draft, template, unlisted and noindex samples behave as they do on the live site in routes, listings,
  search, feeds, sitemap, MCP and assets.

## Move and recovery (F17, F23)

- Publish another article while staging is being tested. It is reconciled, parity is rerun for it, and
  it is not lost.
- Fail a condition for the move. The domain does not move.
- Upgrade and roll back the site. Published content stays and renders.
- Lose the content volume and restore onto a clean test server. Content, assets, derived outputs and
  removals are all as before.
