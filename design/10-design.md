# Design — browser-only first version

The plugin's first version needs no server program. A visitor's browser reads a public **manifest**,
which says what content exists, then loads the pages and creates their links itself. Publishing
writes new content files and a new manifest. The site is not rebuilt.

The server comes in a later phase and works with this browser side. See the
[brief](00-brief.md#phases) for what waits for it.

## Premises and assumptions

- Browser first, no server program, is the author's choice. So is loading the manifest on every page
  load and refresh.
- Search engines and link previews do not matter in this version (author's choice).
- **Assumed:** one site, at most a few thousand pages, and each publication regenerates the whole
  manifest.
- **Assumed:** the Journal's articles should later look close to today, not pixel for pixel.
- This version is built against a sample site. When the Journal moves is open.

## Data model

| Entity | Holds | Owner | Lifetime |
| --- | --- | --- | --- |
| Content source | Markdown and JSON files, assets and page details, written by the site author | Author | Permanent, outside the built site |
| Manifest | Publication number, every page entry, named data files | Publisher writes, browser reads | Replaced on each publication |
| Page entry (in the manifest) | Identity, address, kind (article, doc, page), title, summary, date, tags, sidebar position, content file name | Publisher | One publication |
| Content file and asset | Page body, data or image, named after a hash of its bytes | Publisher | Deleted once no current entry uses it |
| Publisher state | Last publication number, kept snapshots, removed identities | Publisher, never served | Permanent |
| Built address list | Every address the built site already uses | Plugin, at build time | One site release |

- A page's identity stays the same when its address changes.
- Listings, tag pages and sidebars are derived in the browser from the manifest. They are not stored.
- The manifest is kept in memory for one page load. Nothing is stored in the browser between loads.
- Publishing has no editorial rules. Whatever is in the source is published.

## Module boundaries

| Module | Owns | Depends on |
| --- | --- | --- |
| Format | Manifest and entry types, shape checks, address normalization | Nothing |
| Renderer | Turning untrusted Markdown and JSON into safe page elements | Format |
| Browser runtime | Loading the manifest and content, routing under the runtime addresses, listings, sidebar, links, not-found and error views | Format, Renderer, the Docusaurus theme and router |
| Build integration | Plugin options, adding the runtime routes, writing the built address list | Format, Docusaurus plugin interface |
| Publisher | Command that checks the source and writes the publish folder | Format |

Dependencies point one way: Browser runtime, Build integration and Publisher depend on Format;
nothing depends on them. The Publisher and the Browser runtime never call each other. They meet only
at the published files.

The plugin uses Docusaurus's public plugin interface and theme components. It does not patch or fork
Docusaurus.

## Control flow

**Site build (once per site release).** The plugin adds one route for each configured runtime
address, covering everything below it, and records every address the build uses.

**Visit.** The site loads. The runtime fetches the manifest, asking the host to confirm it is
current. It matches the visitor's address to an entry, fetches that content file, renders it inside
the site's layout and creates the links, listings and sidebar. Moving between pages uses the same
manifest without a full page load. A refresh fetches the manifest again.

**Direct link to a new page.** No file exists at that address, so the web server sends it to the
**content loader**: the catch-all route the plugin built for that runtime address. The loader looks
the address up in the manifest and shows the page. Built files and pages are served first; only
unknown addresses reach the loader.

- **Rewrite (preferred):** the server answers with the loader's file and the browser keeps the page's
  real address. The status is "found", for addresses that turn out not to exist as well.
- **Redirect (for hosts that cannot rewrite):** the server redirects to the loader and passes the
  original path along. The loader puts that path back in the address bar. It accepts only a path
  below a runtime address.

**Publication.** The author runs the publisher. It reads the source, normalizes and checks every
address against the other entries and the built address list, writes new content files, and then
replaces the manifest last. It then deletes content files nothing refers to.

**Restore.** The publisher publishes a kept snapshot as a new publication, leaving out identities
removed since, unless the author names them.

**Site release.** Published files live outside the build output, so a release does not touch them.
Before a release goes live, the publisher checks its built address list against the manifest and
refuses a release that would take a published address.

## Distribution

One public npm package, `@absolutezerodev/docusaurus-plugin-runtime-content`, holds the plugin, the
publisher command and a sample site in the repository.

A developer installs it, adds it to the Docusaurus configuration with a manifest location and one or
more runtime addresses, builds once and deploys. From then on they run the publisher command and
upload the publish folder. An upgrade is a new package version followed by a site build; published
content is left in place.

The host must do three things: rewrite or redirect unknown addresses to the content loader, not cache the manifest
without checking it, and, if the content is on another origin, allow the site to read it.

## Failure modes

| What fails | How it shows | What happens | State left |
| --- | --- | --- | --- |
| Manifest cannot be fetched or has the wrong shape | Fetch or shape check fails | Runtime pages show an error with a retry; built pages work | Unchanged |
| Content file missing (removed or replaced since the manifest was read) | "Not found" on the file | The browser reloads the whole page once, then shows not-found or an error | Unchanged |
| Address not in the manifest | No match | The site's not-found view | Unchanged |
| Server not set to send unknown addresses to the loader | Direct link shows the host's own error page | Documented host requirement; the sample site shows the setup | Unchanged |
| Hostile content | Renderer | Disallowed markup and link targets are dropped | Unchanged |
| Publisher stops part way | Error or interrupted command | The old manifest and its files stay live; the next run cleans up | Extra unused files |
| Address collision or older publication | Publisher check | Publication refused, with the reason | Unchanged |
| Upload copies the manifest before the content | Brief missing files | The upload order is documented: content first, manifest next, deletions last | Temporary |

Security rules follow [06-script-injection-plan.md](06-script-injection-plan.md): everything
downloaded is untrusted, content references stay inside the manifest's own location, and no content
is run as code. The plugin has no write endpoint; whoever can write to the publish folder can
publish.

## Concurrency and ordering

- **Two publications at once:** the publisher holds a lock in its state folder, and refuses to
  publish on a manifest that is not the one it wrote last. An older job cannot overwrite a newer one.
- **A visitor during a publication:** they hold one manifest, so they see one publication. If a file
  they need is gone, the page reloads and they see the new one. Old and new are never mixed.
- **Removal against old visitors:** removed files are deleted at once. Keeping them for old visitors
  would conflict with "removed content stays removed".
- **Two machines publishing to one place:** not supported. One publisher state, one publish target.

## Alternatives considered

| Choice | Chosen | Rejected, and why |
| --- | --- | --- |
| Where pages are put together | In the browser, from the manifest | A server renders each request: the author wants browser first; later phase. Static files regenerated per publication: needs a second renderer that does not use the site's theme. A faster Docusaurus build: still a rebuild. |
| How new addresses are reached | Routes added at build time that cover everything below a configured address | A route per page: routes are fixed at build. Addresses after `#`: cannot keep existing article addresses. |
| When Markdown is converted | In the browser | At publication: the published files would no longer be the author's Markdown, and the browser would still have to treat the HTML as untrusted. |
| Freshness during a visit | One manifest per page load | Polling or push: not asked for, and mixes publications under a reader. |
| Old content files | Deleted on publication | Kept for a while: removed content would still be served. |
| How content is published | A publisher command in the package | Editing the manifest by hand: cannot refuse collisions or order publications. A publishing service: needs a server. |

## Open questions

- Should runtime documentation pages appear inside the site's existing documentation sidebar and
  navbar? This version draws its own sidebar. The Journal will likely need the existing one.
- Does the Journal use raw HTML, embeds, diagrams or SVG that the renderer must keep?
- When does the Journal move? It depends on the server phase unless the brief's real 404, search,
  feed and SEO items are dropped.
- Must a new page be readable without JavaScript, and is server rendering used? (Open in the brief.)

**To prove first:** that a direct link to a new address, sent to the content loader by the web server,
renders correctly in a production build of the supported Docusaurus version. If it cannot without patching
Docusaurus, this design is wrong and comes back for review.
