# Brief — Docusaurus runtime content plugin

> The problem, the non-goals and the definition of done are mine. A model may interrogate this
> file (`/brief`) or type it from my answers (`/interview`). It may not originate it from an idea.

## Problem
Publishing content on a Docusaurus site means rebuilding it, because article data, per-article
routes, bundles and static generation are all coupled to the build. I want to publish new, changed
and deleted content without rebuilding or restarting the site.

The problem is that coupling, not Docusaurus, React or the theme system. Docusaurus stays.

The result is a reusable open-source plugin, proven against my existing Journal
(`blog.subzerodev.com`), followed by a lossless migration of the Journal from GitHub Pages to my VPS.

This brief covers that whole programme: the plugin, the Journal adapter and publisher, and the VPS
migration. The Journal's changes land in its own repository.

## What we do instead today (and what it costs)
Each publication runs CI, which builds the whole static site and deploys it to GitHub Pages.
On 2026-12-29 one observed build job took about 194 s, about 95 s of it the Docusaurus build.

## Who it is for
- Me, for the Journal.
- Any developer with their own Docusaurus site, who must be able to use the plugin without any
  SubZeroDev package or private registry.

## Non-goals
- Replacing Docusaurus, forking it, or carrying a permanent core patch.
- Another CMS, static-site generator or framework, or a rewrite of the Journal.
- A broad redesign of the Journal or its theme.
- Publishing, in the plugin. Something external puts the content and manifest at a URL; the plugin
  only reads them.
- A message broker in the first version.
- Running downloaded content as code (arbitrary MDX, JSX import paths or evaluated JavaScript).
- Editorial checks, such as holding back drafts. They happen before content reaches the plugin, and
  each site does its own.

## Phases
The definition of done below is for the whole programme. In it, "publish" means changing the content
at the manifest URL, which something outside the plugin does.

**First version: browser only.** No server program. The browser reads a public manifest, loads the
pages and creates their links. It is proven on a sample site. Search engines and link previews do
not matter yet.

**Later phase: a server, working with the browser side.** These wait for it:
- a real 404 for an unknown or removed path, and HTTP 200 for a new page opened directly;
- search, RSS, Atom, sitemap and the MCP content bundle reflecting publications, including the parts
  of the coherence and removal items that name them;
- redirects and a private manifest;
- moving the Journal, which depends on the items above.

In the first version the web server must send unknown addresses to the plugin's content loader, by
rewrite or else redirect, so that a direct link to a new page loads.

## Definition of done
- A developer can install the public plugin from npm into a clean site and publish a new page
  without rebuilding that site.
- Everything publishes without a rebuild: articles, documentation pages and standalone pages alike can
  be added, changed and deleted. Published content is data only (the Journal's articles and docs
  are written in Markdown and may be delivered as JSON; other pages are JSON), shown through a
  content plugin with its own styling, with no versioned schema and no component registry. Pages
  written in React or MDX still need a rebuild. Curated lists shown on a React page, such as the
  Journal's project and series lists, are data too and publish without a rebuild; the page design
  stays in the plugin or theme.
- Publishing, updating and deleting an article leaves the application image, built assets, route
  table and container start time unchanged.
- After a publish, update or delete on the Journal, the home and tag listings, search, RSS, Atom,
  sitemap and MCP content bundle all reflect it, without a rebuild.
- A published article returns HTTP 200 at its own URL. An unknown or removed path returns a real 404.
- The plugin's documentation states what a developer's host must run to serve a newly published page,
  and the runnable example includes it.
- Downloaded content cannot inject script into a page: whether Markdown or JSON, including titles,
  metadata, links and feeds, it is treated as untrusted wherever it is rendered or used, and tests with malicious samples show it. Plan:
  [06-script-injection-plan.md](06-script-injection-plan.md).
- The plugin only reads. A built page wins over an entry with the same address, a missing or broken
  manifest or file is handled without breaking built pages, and a removed entry is not shown after a
  reload. A reader moving around an open site does not see two manifests mixed.
- A release, upgrade or rollback of the site itself keeps the latest published content and leaves it
  rendering, and tests show it.
- The Journal works at its original URLs on the VPS with what it has today, including clean mode,
  search, complete RSS and Atom feeds, sitemap, SEO, redirects and the read-only MCP content bundle.
- A checklist is written from the live site before building starts.
- The production domain moves only when all of these hold:
  - the new server has the latest approved content, including anything published while the move was
    being prepared;
  - parity is measured there, on the same approved content as the live site, against a freshly
    captured baseline, and every checklist item that can be checked before the move passes;
  - the latest approved content, with its assets and derived products, and a compatible release of
    the site have been restored from backup onto a clean test server, as after losing the content
    volume; the pages work there and removed content is still absent;
  - only one publisher will be publishing, and no publication is running;
  - I have given my explicit go-ahead.
- After the move, and before the work is reported as done: the original domain is served by the VPS
  with the latest approved content, the rest of the checklist passes, a content-only publication
  succeeds there and the Journal's GitHub Pages publishing is removed. That state is checked.
- Only tested Docusaurus versions are supported, and the documentation says which.
- The plugin has a public release with documentation, a runnable neutral example, and a draft
  write-up for the Docusaurus community that I submit myself.
- If a condition for the move is not met, the domain does not move. If anything in this list is not
  met, the work is not reported as done.

## Outside the plugin
These still hold. They belong to whatever publishes the content, or to the Journal, not to the plugin.

- Publishing refuses to add or move a page to an address the site already uses or reserves, including
  generated listing and tag pages, redirects, aliases and the same address written differently, such
  as with a trailing slash. Updating a page at its own address works. A release or rollback of the
  site that would take a published page's address is refused.
- An older publication never overwrites a newer one, whichever finishes first.
- Removed content stays removed from everything the site serves, including pages, data files, search,
  feeds, sitemap, the MCP bundle and the site's own caches, also after an earlier snapshot is
  restored. A restore is a new publication that I authorize, not an old one arriving late. A deleted
  article comes back only when I deliberately publish it again. Copies already downloaded, or cached
  by others, are outside this.
- A publication becomes visible as a whole: pages, listings and their paging, search, feeds, sitemap,
  MCP bundle and published assets change together, and an older job cannot overwrite any of them. A
  reader moving around an open site does not see old and new mixed. A broken or interrupted
  publication leaves the previous complete set live, and an earlier content snapshot can be restored.
- The Journal's own publishing rules behave as they do now: drafts and templates are not published,
  unlisted and noindex keep their separate meanings, authoring validation still runs, and pages and
  assets appear in or stay out of search, feeds, sitemap and the MCP bundle as today. These rules
  belong to the Journal's publisher, reusing its existing checks, not to the plugin.
- The Journal's published content is backed up.
- Optional safeguard, not required: the publisher rejects a Markdown file that contains React code,
  with a clear message.

Scenarios for testing these later: [07-acceptance-scenarios.md](07-acceptance-scenarios.md).

## Narrowest useful version
A routing proof in a minimal sample site: build once, then publish an article with a never-before-seen
slug as data only. It loads by direct URL and by in-app navigation, an unknown path shows the
not-found page, and
the built bundles, route table and process start time are unchanged. Updating and deleting work too.
The proof then covers one documentation page, including its sidebar entry, and one JSON page, next to
an ordinary built page, in a production build of a real Docusaurus site: direct loading, navigation
both ways, and add, update and delete without a rebuild or restart.
The chosen routing and rendering mechanism is recorded as a decision before features are added.
Plan: [05-first-proof-plan.md](05-first-proof-plan.md).

## Environment
- TypeScript and React plugin, published to npm as
  `@absolutezerodev/docusaurus-plugin-runtime-content` from this repository.
- Docusaurus 3.10.2 is the first supported version. The range widens only after CI proves it.
- The Journal had 335 public articles and 6 documentation pages on 2026-12-30, all Markdown.
- The Journal's article source, authoring history and validation stay as they are at first.
- Production is my VPS, using my existing infrastructure and deployment conventions.
- Alerts come from my existing VPS setup. This work does not build them.
- The live site and its current publishing keep working until cutover. After cutover the Journal is
  not published from GitHub Pages, and GitHub Pages is not a fallback.
- Secrets and private infrastructure details stay out of this repository, its fixtures, build logs
  and published data.

## Lifespan
Maintained.

## Assumptions and open questions
- Assumed: "Maintained" follows from a public release with a version and support policy.
- Assumed: the non-goals list is drawn from limits the handoff states. Its conditional ones are
  left out: a core patch may be proposed for approval if no extension point works.
- Assumed: a separate content repository is a later follow-up, not part of this work.
- There is no rollback of the move to the VPS at this point, so none is rehearsed.
- Deferred: the plugin also goes to GitHub Packages, after npmjs.com.
- The first version runs on a static host that can rewrite or redirect unknown addresses. Whether GitHub Pages is
  supported and documented for third-party sites is still undecided.
- For design: how quickly a removal must reach the site's own caches. No figure is set.
- Open, to decide later: must a newly published page be readable without JavaScript? These depend on
  the answer: what search engines and link previews see of a new page's title, canonical URL,
  metadata and body, and so whether the Journal keeps its SEO behaviour after the move.
- Open, to decide later: is server-side rendering used? It was an idea, not a decision. Reading without
  JavaScript may depend on it, or on rendering at publish time, and so may what a host must run.
