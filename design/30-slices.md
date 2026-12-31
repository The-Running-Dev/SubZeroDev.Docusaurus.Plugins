# Slices — browser-only first version

Built from [10-design.md](10-design.md) and [20-contract.md](20-contract.md), in order. The later
server phase has no slices yet.

## S1 — A new page opens by direct link on a static host
Status: todo
Delivers: A site author can add a page to the content list of an already built site and a visitor can
open it, by its link or from inside the site, without the site being rebuilt.
Touches: Build integration, Browser runtime, Format; a sample site and its web server settings
Depends on: none
Acceptance:
  - S1.1 After one production build of the sample site, adding an entry and its file to a hand-written
    manifest makes `/content/never-seen-before` show that entry's title and its body as plain text,
    when served by a web server that rewrites unknown addresses below `/content` to the content
    loader. The response status is 200 and the address bar is unchanged.
  - S1.2 Following a link to that address from a built page shows it without a full page load.
  - S1.3 `/content/missing` shows the site's not-found view; a built page still opens.
  - S1.4 The hashes of all files in the build output are the same before and after the addition.
  - S1.5 A manifest that cannot be fetched or has the wrong shape shows an error with a retry, and
    built pages work.
  - S1.6 The above passes as an automated browser test in CI on Docusaurus 3.10.2, with no patch to
    Docusaurus. If it cannot, stop and reopen the design.
  - S1.7 With the server set to redirect to `/content/?path=/content/never-seen-before` instead, the
    same page shows and the address bar reads `/content/never-seen-before`. A `path` outside
    `/content` is ignored.
  - S1.8 An address that has a built file is served that file, not the loader.
Out of scope: Markdown rendering, the publisher, listings, styling, hosts that offer only a custom
error page.

## S2 — Publish with one command
Status: todo
Delivers: A site author can keep content in a folder and publish additions, changes and deletions
with one command.
Touches: Publisher, Format, Build integration (built address list), Browser runtime (missing file)
Depends on: 1
Acceptance:
  - S2.1 `publish` on a folder with one new, one changed and one deleted page reports them in `added`,
    `changed` and `removed`, raises `publication` by one, and the running site shows the result.
  - S2.2 Content files are named from a hash of their bytes, and unreferenced ones are deleted after
    the manifest is replaced.
  - S2.3 Stopping the command before the manifest is replaced leaves the previous pages working.
  - S2.4 An address that duplicates another or a built one, including with a trailing slash or other
    letter case, is refused with `AddressConflict` and nothing changes.
  - S2.5 A second publisher running at once, or a manifest the publisher did not write last, is refused
    with `StalePublication`.
  - S2.6 A visitor whose content file has gone gets one full reload, then the new content or an error.
  - S2.7 No publisher state is written inside the publish folder.
Out of scope: uploading to a host, restore, any editorial rule.

## S3 — Pages look like pages, and hostile content is harmless
Status: todo
Delivers: A visitor can read articles, documentation and standalone pages, with images, in the site's
own look, and content cannot run script on them.
Touches: Renderer, Browser runtime, Publisher (assets, reference checks)
Depends on: 2
Acceptance:
  - S3.1 Markdown headings, lists, links, tables, code blocks and images render inside the site
    layout, for a Markdown source and a JSON source, and heading anchors work.
  - S3.2 Script tags, event handler attributes, `javascript:` links, and markup in titles and
    summaries from the sample set run nothing and add no such element or attribute.
  - S3.3 A file reference that leaves the manifest's location is refused by the publisher and by the
    browser (`ManifestInvalid`).
  - S3.4 SVG assets are refused by the publisher, and a diagram block shows as code.
Out of scope: raw HTML the Journal may need, diagrams, a content security policy.

## S4 — Lists, tags, sidebar and curated data
Status: todo
Delivers: A visitor can find newly published content through article lists, tag pages and a
documentation sidebar, and the author can change a curated list without rebuilding.
Touches: Browser runtime, public hooks, Publisher (data files), sample site
Depends on: 3
Acceptance:
  - S4.1 After publishing an article with tag `x`, it appears first by date in the article list and on
    the `x` tag page; after deleting it, it is in neither.
  - S4.2 A published doc page appears in the runtime sidebar in `sidebarPosition` order.
  - S4.3 A built React page reading `useRuntimeData('projects')` shows a changed list after publishing.
Out of scope: full-text search, feeds, joining the site's built sidebar.

## S5 — Removal stays removed, and the package is released
Status: todo
Delivers: A developer can install the package from npm, follow the documentation on their own site,
and restore an earlier publication or release the site without losing or reviving content.
Touches: Publisher (`restore`, `check-release`), sample site, documentation, release workflow
Depends on: 4
Acceptance:
  - S5.1 Publish A and B, delete A, restore the first snapshot: B is back, A is absent. Publishing with
    `republish` naming A brings it back.
  - S5.2 `check-release` fails and names the page when a build takes a published address.
  - S5.3 Rebuilding the sample site leaves published content in place and rendering.
  - S5.4 A clean Docusaurus 3.10.2 site that installs the packed package and follows the README
    publishes a new page without a rebuild; the README states the host requirements and tested
    version.
  - S5.5 The npm package is published, and a draft community write-up is in the repository.
Out of scope: GitHub Packages, the server phase, the Journal.
