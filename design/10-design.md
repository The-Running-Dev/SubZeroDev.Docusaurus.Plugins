# Design — browser-only first version

The plugin's first version needs no server program, and it only reads. The site is configured with a
**manifest URL**. A visitor's browser reads that manifest, which says what content exists, then loads
the pages and creates their links itself. Changing the content does not rebuild the site.

Putting the content and the manifest at that URL is done by something outside the plugin.

The server comes in a later phase and works with this browser side. See the
[brief](00-brief.md#phases) for what waits for it.

## Premises and assumptions

- Browser first, no server program, is the author's choice. So is loading the manifest on every page
  load and refresh.
- The plugin has nothing to do with how content gets to the manifest URL (author's choice).
- Search engines and link previews do not matter in this version (author's choice).
- **Assumed:** one site and at most a few thousand pages.
- Content is styled by the site's existing styles. The plugin builds no header, masthead, sidebar or
  layout of its own (author's choice).
- This version is built against a sample site with hand-written content files.

## Data model

| Entity | Holds | Written by | Read by |
| --- | --- | --- | --- |
| Manifest | Every page entry and the names of data files | Outside the plugin | Browser |
| Page entry (in the manifest) | Identity, address, kind (article, doc, page), title, summary, date, tags, sidebar position, content file name | Outside the plugin | Browser |
| Content file and asset | Page body, data or image | Outside the plugin | Browser |

- Article lists, tag pages and the documentation sidebar are derived in the browser from the manifest. They are not stored.
- The manifest is kept in memory for one page load. Nothing is stored in the browser between loads.
- The format is described in the [contract](20-contract.md#content-format), so that any tool can
  produce it.

## Module boundaries

| Module | Owns | Depends on |
| --- | --- | --- |
| Format | Manifest and entry types, shape checks, address normalization | Nothing |
| Renderer | Turning untrusted Markdown and JSON into safe page elements | Format |
| Browser runtime | Loading the manifest and content, routing under the runtime addresses, listings, sidebar, links, not-found and error views | Format, Renderer, the Docusaurus theme and router |
| Build integration | Plugin options and adding the runtime routes | Format, Docusaurus plugin interface |

Dependencies point one way: Browser runtime and Build integration depend on Format; nothing depends
on them.

The plugin uses Docusaurus's public plugin interface and theme components. It does not patch or fork
Docusaurus.

## Control flow

**Site build (once per site release).** The plugin adds one route for each configured runtime
address, covering everything below it.

**Visit.** The site loads. The runtime fetches the manifest, asking the host to confirm it is
current. It matches the visitor's address to an entry, fetches that content file, renders it inside
the site's existing page layout and creates the links, listings and sidebar. Moving between pages uses the same
manifest without a full page load. A refresh fetches the manifest again, so a removed entry is gone.

**Direct link to a new page.** No file exists at that address, so the web server sends it to the
**content loader**: the catch-all route the plugin built for that runtime address. The loader looks
the address up in the manifest and shows the page. Built files and pages are served first; only
unknown addresses reach the loader, so a built page wins over an entry with the same address.

- **Rewrite (preferred):** the server answers with the loader's file and the browser keeps the page's
  real address. The status is "found", for addresses that turn out not to exist as well.
- **Redirect (for hosts that cannot rewrite):** the server redirects to the loader and passes the
  original path along. The loader puts that path back in the address bar. It accepts only a path
  below a runtime address.

## Lists, tags and sidebar

These reuse what Docusaurus's blog and docs plugins and classic theme already draw (author's choice).
Those plugins fill them at build time, so the runtime hands the same theme components data made from
the manifest.

| Shown | Theme component | Public client export it needs |
| --- | --- | --- |
| Article list | `@theme/BlogListPage` | `BlogPostProvider` (used inside it) |
| Tags and tag pages | `@theme/BlogTagsListPage`, `@theme/BlogTagsPostsPage` | `BlogPostProvider` |
| Documentation sidebar | `@theme/DocRoot/Layout` (draws `DocSidebar`) | `DocsSidebarProvider` |

Gaps, as built against 3.10.2. Every component in the table could be used:

- The components' properties are not a documented, stable interface. Only tested versions are
  supported, and a browser test covers each one.
- A list item expects compiled content. The runtime passes a component that shows the entry's
  summary, with the metadata filled from the manifest.
- The manifest has no sidebar categories, so the sidebar is one level.
- The site needs the classic theme. The blog and docs packages come with it; their plugins do not
  have to be turned on.

If a component cannot be fed this way without patching Docusaurus, the plugin draws that one with
the theme's smaller parts and says so.

## Distribution

One public npm package, `@absolutezerodev/docusaurus-plugin-runtime-content`, holds the plugin, with
a sample site in the repository.

A developer installs it, adds it to the Docusaurus configuration with a manifest URL and one or more
runtime addresses, builds once and deploys. From then on the content at that URL changes without a
build. An upgrade is a new package version followed by a site build.

The host must do three things: rewrite or redirect unknown addresses to the content loader, not serve
the manifest or content files from a cache without checking them, and, if the content is on another
origin, allow the site to read it.

## Failure modes

| What fails | How it shows | What happens |
| --- | --- | --- |
| Manifest cannot be fetched or has the wrong shape | Fetch or shape check fails | Runtime pages show an error with a retry; built pages work |
| Content file missing | "Not found" on the file | The browser reloads the whole page once, then shows an error |
| Address not in the manifest | No match | The site's not-found view |
| Server not set to send unknown addresses to the loader | Direct link shows the host's own error page | Documented host requirement; the sample site shows the setup |
| Hostile content | Renderer | Disallowed markup and link targets are dropped |

Security rules for reading and showing content follow
[06-script-injection-plan.md](06-script-injection-plan.md): everything downloaded is untrusted,
content references stay inside the manifest's own location, and no content is run as code.

## Alternatives considered

| Choice | Chosen | Rejected, and why |
| --- | --- | --- |
| Where pages are put together | In the browser, from the manifest | A server renders each request: the author wants browser first; later phase. |
| How new addresses are reached | Routes added at build time that cover everything below a configured address | A route per page: routes are fixed at build. Addresses after `#`: cannot keep existing article addresses. |
| When Markdown is converted | In the browser | Before upload: the files would no longer be the author's Markdown, and the browser would still have to treat the HTML as untrusted. |
| Freshness during a visit | One manifest per page load | Polling or push: not asked for, and mixes content under a reader. |
| What the plugin does with content | Reads it | Writing or uploading it: the author handles that outside the plugin. |

## Open questions

- Should runtime documentation pages also appear in the site's built documentation sidebar and
  navbar? This version shows them in their own sidebar.
- Does the Journal use raw HTML, embeds, diagrams or SVG that the renderer must keep?
- When does the Journal move? It depends on the server phase unless the brief's real 404, search,
  feed and SEO items are dropped.
- Must a new page be readable without JavaScript, and is server rendering used? (Open in the brief.)

**To prove first:** that a direct link to a new address, sent to the content loader by the web server,
renders correctly in a production build of the supported Docusaurus version. If it cannot without
patching Docusaurus, this design is wrong and comes back for review.
