# Slices — browser-only first version

Built from [10-design.md](10-design.md) and [20-contract.md](20-contract.md), in order. The later
server phase has no slices yet. S2 was publishing, which is outside the plugin; it is removed and its
number is not reused.

## S1 — A new page opens by direct link on a static host
Status: done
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
Out of scope: Markdown rendering, listings, styling, hosts that offer only a custom
error page.

## S3 — Content takes the site's styles, and its scripts are blocked
Status: done
Delivers: A visitor can read articles, documentation and standalone pages, with images, styled by the
site's existing styles, from content held on the site or elsewhere. Scripts in content are blocked.
Touches: Renderer, Browser runtime, Format
Depends on: 1
Acceptance:
  - S3.1 Markdown headings, lists, links, tables, code blocks and images render with the site's
    styles, for a Markdown file and a JSON file, and heading anchors work.
  - S3.2 Script tags, event handler attributes, `javascript:` links, and markup in titles and
    summaries from the sample set run nothing and add no such element or attribute.
  - S3.3 An entry whose file reference leaves the manifest's location is left out, as is a second
    entry with the same address, including with other letter case, or one with a trailing slash.
  - S3.4 An SVG image is not shown, and a diagram block shows as code.
  - S3.5 A visitor whose content file is missing gets one full reload, then the content or an error.
  - S3.6 An entry with a built page's address leaves the built page showing.
  - S3.7 After an entry and its file are removed, a reload shows the not-found view at its address.
  - S3.8 The same site works with the manifest and content served from another origin that allows it.
Out of scope: a header, masthead, sidebar or layout built by the plugin, raw HTML the Journal may
need, diagrams, a content security policy.

## S4 — Lists, tags, sidebar and curated data
Status: done
Delivers: A visitor can find new content through article lists, tag pages and a documentation
sidebar, drawn by the theme's own components, and a curated list changes without rebuilding.
Touches: Browser runtime, public hooks, sample site
Depends on: 3
Acceptance:
  - S4.1 With an article tagged `x` added to the manifest, it appears first by date in the article
    list and on the `x` tag page; with it removed, it is in neither after a reload.
  - S4.2 A doc entry appears in the documentation sidebar in `sidebarPosition` order.
  - S4.4 The lists, tag pages and sidebar use the theme components named in the design, with no patch
    to Docusaurus; any that could not is recorded there.
  - S4.3 A built React page reading `useRuntimeData('projects')` shows the changed list after the data
    file is replaced and the page reloaded.
Out of scope: full-text search, feeds, sidebar categories, joining the site's built sidebar.

## S5 — The package is released
Status: todo
Delivers: A developer can install the package from npm and follow the documentation to show content
on their own site from a manifest URL.
Touches: Documentation, sample site, release workflow
Depends on: 4
Acceptance:
  - S5.3 Rebuilding the sample site leaves its runtime content rendering.
  - S5.4 A clean Docusaurus 3.10.2 site that installs the packed package and follows the README shows
    a page added at its manifest URL without a rebuild.
  - S5.5 The npm package is published, and a draft community write-up is in the repository.
  - S5.6 The README states the host requirements, the tested version and the content format, with an
    example manifest that the plugin accepts.
Out of scope: GitHub Packages, the server phase, the Journal.
