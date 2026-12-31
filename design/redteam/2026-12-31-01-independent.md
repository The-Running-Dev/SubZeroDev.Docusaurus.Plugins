# Independent red-team review — SubZeroDev.Docusaurus.Plugins PR #3

## How the findings were handled

Added when this review was committed. The review text below is as received, except that two names of
private tooling were replaced with neutral wording.

| Finding | State | Where |
|---|---|---|
| F16 removal, restore and caches | Addressed; the author ruled a deliberate republish may restore. Cache timing left to design | Brief, definition of done; 07 scenarios |
| F17 circular cutover condition | Addressed | Brief, definition of done; 07 scenarios |
| F18 mixed publication state | Addressed | Brief, definition of done; 07 scenarios |
| F19 article-only proof | Addressed; the author ruled the project and series lists are data | Brief, definition of done and narrowest version; 05 plan; 07 scenarios |
| F20 address ownership | Addressed | Brief, definition of done; 07 scenarios |
| F21 script injection coverage | Addressed | Brief, definition of done; 06 plan |
| F22 Journal draft and unlisted behaviour | Addressed | Brief, definition of done; 07 scenarios |
| F23 recovery not proven | Addressed | Brief, definition of done; 07 scenarios |

Later, the author reopened two things these findings assumed: that a new page is readable without
JavaScript, and that server-side rendering provides it. Both are now open questions in the brief. This
changes F2's disposition, and removes the no-JavaScript and hydration checks from F19's proof. The
review below is kept as received.

"Addressed" means the wording now rules out the counterexample. Nothing is implemented or tested, and
this review has not been rerun on the new wording.

**Date:** 2026-12-31\
**PR:** https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/pull/3\
**Reviewed head:** `2d973b7d3fd4c37eb882a9b5e312e051315ec716`\
**Base:** `346a55e25200da0701a6665bc4c395e9702f4539`\
**Verdict:** Request changes to the brief; approve the overall direction. Two blocking contract defects and six structural acceptance gaps. No code implementation or production cutover is approved by this review. No repository changes or PR comments were made.

## Evidence and scope

This is a documentation-only PR: four files, 317 additions, 22 commits. Reviewed the exact final brief, first-proof and injection plans, the existing red-team report, the original brief at its target `c98e6bb2e439aa3e0d5471148b7a6159a7de90f8`, all intervening commit subjects, the repository source tree, package and tests, and CI. The earlier red-team target is 21 commits behind the reviewed head; it was explicitly a same-session Anthropic review, not independent. The PR contains no implementation of routing, SSR, publication, content rendering, or migration. The existing CI [run 52949342783](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/actions/runs/52949342783) passed on Ubuntu Node 22/24. That is scaffold CI: the source currently logs a greeting, and the sole test asserts the greeting. It is not plugin proof.

Reviewed current Journal main at `cb65bbda470fedf5bfb64a18980706afd0dc5218` (confirmed Git ref during review). The tree has 344 `.md` blog files including drafts/template, zero blog `.mdx` files, six doc Markdown files, and 16 React TSX standalone page files. Previous audited public parity baseline has 335 published articles, 548 sitemap URLs and 341 MCP documents; re-capture live parity rather than treating historical counts as final. Reviewed Docusaurus 3.10.2 upstream default Markdown configuration and SSR/build source. The earlier implementation handoff is an architectural reference, but this user-owned brief supersedes any explicitly ruled decisions. In particular: keep Docusaurus/no permanent core patch; all data-only page kinds runtime; no versioned content schema or component registry required; actual React/MDX still rebuild; leave editorial checks to sites; no publishing-speed target; no rollback to GitHub Pages after cutover; existing alerts; separate source repository deferred. Do not silently reverse any of those choices. A finding is a request to clarify a contractual invariant, not permission to redesign the project.

## Review of previous F1–F15

| Previous finding | Assessment at current head |
|---|---|
| F1 stale derived outputs | Explicitly addressed in brief L47–48. Reopen narrowly for coherence and failure semantics (F18). |
| F2 first proof excludes raw SSR | Addressed in brief and proof plan. The actual SSR/hydration path remains unproven; broaden the proof boundary as F19. |
| F3 actual host support | Addressed. Example must actually run the same host contract; document limits. |
| F4 content scope | Addressed by explicit articles/docs/standalone data pages, which expands the earlier handoff's first integration scope. F19 clarifies how to prove it. |
| F5 Markdown vs executable MDX | Author ruled no React content. Accept the ruling; extension counts are not a parser audit. Docusaurus v3.10.2 defaults to `markdown.format: 'mdx'`, and Journal config does not set an override. Require corpus rendering parity as a design/test gate, not a mandatory publisher rejection rule or allegation that React content exists. |
| F6 speed | Respect explicit no speed target. Measure observed elapsed time and build count, not a new acceptance threshold. |
| F7 stale publication | Addressed as intent; ordering and authorized restore must be distinguished (F16/F18). |
| F8 deletion vs restore | **Not closed.** New text requires both but doesn't resolve the contradictory behavior or cache boundaries (F16). |
| F9 code release/rollback | Intent addressed; require executable compatibility and restoration evidence (F23), without mandating schema versioning. |
| F10 rollback to Pages | Closed by explicit author choice: no Pages fallback. Do not reopen that decision. F17/F23 address execution ordering and VPS recovery, not rollback of the migration. |
| F11 parity pass condition | Checklist requirement added; pin final shared content revision and distinguish pre-/post-cutover gates (F17/F19). |
| F12 editorial checks and injection | Correct to keep editorial filtering outside generic plugin. Journal-specific preservation still required (F22); injection plan needs a clear invariant across Markdown AND JSON (F21). |
| F13 route collision | Added for new pages. Incomplete for route changes/normalization and subsequent app releases (F20). |
| F14 backups/alerts | Backup requirement added; no new alert system. A restore demonstration is still needed with Pages deliberately retired (F23). |
| F15 support policy | Addressed. No support beyond tested versions. |

## Independent findings

### F16 — BLOCKING: Deletion, rollback, and caching are not yet a satisfiable contract

**Where:** [Brief L58–62](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L58-L62).

**Attack:** Publish A and B in snapshot S1; delete A in S2; restore S1 because B's update is broken. A normal snapshot restore republishes A. If the canonical route is blocked but the S1 JSON/blob/HTML, search index, old MCP document or cache is still directly accessible, deletion is still defeated. A literal guarantee that removed content never exists in *any* cached copy is impossible for already downloaded browser pages, RSS readers, and third-party caches outside the host's control. Additionally an authorized restore of an earlier snapshot is distinct from an older CI job overwriting a newer release.

**Consequence:** Either rollback is unusable, removed content returns, or the acceptance criterion demands an impossible outcome. F7 and F8 cannot both be marked closed merely by adding contradictory sentences.

**Required resolution:** Get the owner's ruling on the precise removal/restore semantics: an authorized restore is a new activation, not an old publication winning a race; previously removed content remains unavailable through site-controlled endpoints and caches unless explicitly republished in a later approved release. Distinguish ordinary unpublish/withdrawal and explicit republish if necessary; define cache scope and propagation bound that the service controls. Retained backups can be private while public stale content is no longer served. Don't claim to erase third-party downloads. Choose the simplest mechanism in design (e.g. filtered restore with retained removal history), not a prescribed new schema or service.

**Acceptance scenario:** S1 add A+B → S2 delete A → restore S1 for B → check A canonical and aliases, old referenced public data/HTML, feeds, search, MCP, controlled CDN/cache; A absent, B restored, stale publication job rejected. Explicitly approved future republish of A succeeds if owner wants that behavior. Failure cannot lose the previous good publication.

### F17 — BLOCKING: Cutover prerequisite is circular and latest-content handoff is undefined

**Where:** [Brief L63–75](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L63-L75) and [L93–94, L108](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L93-L108).

**Attack:** The final bullet forbids cutover if *any* done criterion is not met. The live original domain on VPS and removal of GitHub Pages publishing are post-cutover facts. A pre-cutover checklist cannot prove both. Also a baseline captured at source revision R may pass staging while R+1 is published to Pages during the migration; switching to R loses the new article. Turning off Pages prematurely risks a publishing gap.

**Required resolution:** Separate pre-cutover gates (same-revision staging parity, verified VPS recovery, complete synced approved content, exact owner approval, documented sequence and no concurrent writers) from post-cutover completion gates (actual live domain, current publication, fresh approved publish, retire Pages publishing). Reconcile final approved revision and enforce a serialized handoff. No new Pages fallback / no rehearsal of a reversal of the migration; these were explicitly rejected. Do not turn the owner's assent into an implicit cutover approval.

**Acceptance scenario:** Publish another article while staging test runs; reconcile/re-run affected parity at latest approved revision; prove no lost article. Confirm exactly one publisher at the switch and live host verified before retiring Pages. Fail a pre-cutover gate and show DNS stays unchanged. After switch, verify cutover facts and mark done only then.

### F18 — STRUCTURAL: A published revision can still expose a mixed set of projections

**Where:** [Brief L45–48, L58–62](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L45-L62).

**Attack:** Activate new route and article data, then index/feed/MCP update fails. Or a delayed older job updates only the sitemap after the newer publication. Both lists might eventually reflect a publish in a happy-path test, but readers can encounter mismatched generations. A timestamp-only edit can similarly leave stale snippets. Existing MCP manifest references immutable documents; an inconsistent pointer/artifact sequence makes the reader fail.

**Required resolution:** Define publication completion as a validated coherent generation, with all affected routes/documents/derived products available together; failures leave the previous complete generation active. Older jobs cannot overwrite any active projection. Validate source/activation identity and compatible version selection across multi-request client reads, with no new service requirement or versioned *schema* imposed. Document bounded cache/revalidation behavior and ensure already-open navigation receives updated data without a whole document refresh (not necessarily real-time push).

**Acceptance scenario:** Inject failure at each publication output and pointer activation, race two approved revisions that add/update/delete the same article, use the actual reader endpoints, prove no newer article with stale index or broken MCP reference after completed publish. Include rollback and subsequent publish.

### F19 — STRUCTURAL: Article-only proof can approve an architecture unable to meet the expanded page scope

**Where:** [Brief L40–46, L77–83](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L40-L46), [proof L12–21](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/05-first-proof-plan.md#L12-L21).

**Verified Journal evidence:** [docs/sidebar.ts](https://github.com/The-Running-Dev/SubZeroDev.Journal/blob/cb65bbda470fedf5bfb64a18980706afd0dc5218/docs/sidebar.ts) autogenerates the docs tree; [config](https://github.com/The-Running-Dev/SubZeroDev.Journal/blob/cb65bbda470fedf5bfb64a18980706afd0dc5218/docs/docusaurus.config.ts) actively uses `docSidebar` navbar item, plus blog root and static page routes. Curated project/series entries are inline arrays in e.g. [GameEngine page](https://github.com/The-Running-Dev/SubZeroDev.Journal/blob/cb65bbda470fedf5bfb64a18980706afd0dc5218/docs/src/pages/projects/game-engine.tsx#L4-L42), [BuildingTheBlog page](https://github.com/The-Running-Dev/SubZeroDev.Journal/blob/cb65bbda470fedf5bfb64a18980706afd0dc5218/docs/src/pages/series/building-the-blog.tsx#L4-L30). A generic blog-only runtime component does not preserve dynamic docs navigation or independently editable hub data. Docusaurus's own server build is normally cleaned up [upstream](https://github.com/meta/docusaurus/blob/v3.10.2/packages/docusaurus/src/commands/build/buildLocale.ts#L116-L140), so server rendering outside the build must be proved, not assumed.

**Attack:** A separate miniature React renderer serves a new article and reports 200; it has no existing Docusaurus docs or page routes, doesn't share Docusaurus's actual layout/session/theme/router, and a doc addition requires rebuilding the generated sidebar. The first proof passes despite failure to meet the advertised universal data-only publication contract.

**Required resolution:** Keep first spike small but ensure it runs through a real production-built Docusaurus site with unchanged generated router/assets. Article SSR first, then a targeted proof of one Markdown doc (sidebar order/navigation update) and one JSON data page, coexistence with a genuinely static Docusaurus page and navigation both ways between built and runtime routes. Before adopting the design gate, prove add/edit/delete/discovery for each kind with no reload for internal navigation, and no rebuild/restart, raw HTML and correct HTTP status for each. Identify in Journal scope which current React pages stay code and which author-editable entries move to JSON; no component registry or arbitrary downloaded React required. Keep React and MDX pages as the explicitly approved rebuild exception. Use real theme/hydration, direct URL and history/anchor tests, not dev server magic.

### F20 — STRUCTURAL: Route ownership is not enforced for updates and releases in both directions

**Where:** [Brief L56–60](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L56-L60). Last address-change commit deliberately limits refusal to new pages so updates still publish.

**Attack:** Runtime page `/about` and built `/about/` may match the same route. A path alias, generated tag page, redirect, asset/API/manifest path, or root child route collides with existing routing. Conversely a later code release introduces a static page at an already-published runtime slug, which hides the article. An update that changes a slug can also steal another identity's path. A check only on new pages cannot detect these cases.

**Required resolution:** Preserve legitimate same-document updates, with normalized route ownership enforced for both publisher and app release/rollback. Treat a path move as reserving a new path and validate old alias/redirect ownership. Check actual host/router normalization and reserved paths, not just string equality. Refuse collisions in either direction without broadening the runtime URL convention or requiring a global route service. Preserve existing Journal slug permanence and compatibility redirects.

**Acceptance scenario:** `/docs` vs `/docs/`, encoded/ambiguous path, reserved asset, duplicate generated tag/redirect, rename to occupied path, app release introducing a collision with live dynamic content. Same-identity update succeeds; invalid change leaves existing content and route owner untouched.

### F21 — STRUCTURAL: Script-injection plan needs to cover all data sinks and server-side trust boundaries

**Where:** [Injection plan L12–19, L24–28](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/06-script-injection-plan.md#L12-L28).

**Attack:** Markdown-body allowlist is correct but insufficient if JSON metadata is inserted into SSR HTML attributes, bootstrap script text, link/image URLs, feed XML, or other HTML/DOM sinks. Valid JSON serialization can close an HTML script element. Mermaid/SVG and developer-expanded allowlists present additional rendering boundaries. Runtime server resolves paths and data references from outside the application; if references aren't constrained to known safe sources, a malformed manifest can cause arbitrary file/URL access. Generic plugin does not own editorial checks, but public host example must not unintentionally permit unauthenticated writes.

**Required resolution:** Make the security invariant context-safe rendering of *all* loaded data on server and browser including JSON standalone pages/metadata and derived output, with malicious fixtures across contexts. Context-aware serialization and URI validation, equivalent sanitizer policy, safe parser and diagram/SVG behavior, no executed remote MDX/JS. Explicit host/provider read boundaries and authenticated publication responsibility (or no public write endpoint). Bound path/reference resolution to configured namespace and validate data shapes; no versioned schema or component registry required. CSP is defense in depth, not the primary guarantee. Allowlist restrictions should be tested against real Journal features, not strip features by default. Don't mandate wholesale rejection of Markdown files containing code examples contrary to the author's ruling.

**Acceptance scenario:** inert malicious fixture strings in title, canonical metadata, JSON block, HTML/Markdown, URLs, feeds, diagram/SVG; inspect raw HTML and hydrated DOM, no injected script/event/unsafe navigation. Untrusted route reference attempting external/unapproved data location or traversal is refused. No public publication write path without explicit host authorization. These are prospective tests, not vulnerabilities found in existing plugin code.

### F22 — STRUCTURAL: Editorial exclusion is a Journal adapter obligation, not a generic-plugin non-goal exemption

**Where:** [Brief L34–35, L63–69](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L34-L69).

**Verified source:** [Journal discovery plugin L14](https://github.com/The-Running-Dev/SubZeroDev.Journal/blob/cb65bbda470fedf5bfb64a18980706afd0dc5218/docs/plugins/journal-discovery.cjs#L14) explicitly excludes unlisted and draft posts; [artifact checks](https://github.com/The-Running-Dev/SubZeroDev.Journal/blob/cb65bbda470fedf5bfb64a18980706afd0dc5218/build/Test-DocumentationArtifact.ps1#L439) exercise MCP visibility and document/feed parity. Historical audit counted eight draft posts and a template outside the public feed. Removing the classic blog build removes a piece of this existing behavior.

**Attack:** A normal authoring change introduces a draft; the new publisher includes it in public snapshot or projected search/feed/MCP even though the plugin itself does not own editorial rules. Public direct URL or asset may leak despite no list item. Unlisted and noindex have different existing visibility semantics.

**Required resolution:** Keep generic plugin non-goal intact. Explicitly require Journal publishing/adapter parity for current public/private, draft, unlisted, noindex, template/asset exposure and authoring validations, using the existing site-owned rules. Reuse existing validators and tests; no generic editorial subsystem or dependency on another publishing tool.

**Acceptance scenario:** Same revision's draft/template/unlisted/noindex fixtures behave exactly as today on routes, listings, search, feeds, sitemap, MCP and assets. Test actual current validated corpus before cutover and after new publish. No unintended leakage, no false assumption that unlisted equals draft.

### F23 — STRUCTURAL: Backups and code rollback aren't reliable without proving content recovery

**Where:** [Brief L60–69, L93–94, L108](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md#L58-L69).

**Attack:** VPS volume lost or full; backup exists but lacks a current asset generation, manifests/unpublish history or a compatible app version. A code release changes hashed frontend assets while previously published HTML links to old hashes. Rolling the image back cannot render the currently published content. Since Pages fallback is explicitly rejected, correctness of VPS recovery becomes more important, not less.

**Required resolution:** Test a real restore of the last valid approved publication and compatible code/assets to a recovery environment before cutover. Verify all content/derived artifacts and non-resurrection rules; preserve or regenerate only the necessary compatible HTML/assets without reverting the content source. Define app upgrade and rollback compatibility by executable tests, not a mandated schema version. Reuse existing backups and alerts where appropriate. This is **content/application recovery on the VPS**, not rolling the domain back to Pages or requiring another hosting service.

**Acceptance scenario:** Publish new data, update app, verify old/new assets and every public route, roll app back without losing latest published data, then simulate volume loss and restore onto a clean staging host. Prove revision and derived products, recovery and health, no deleted content revived. Backup presence alone is not acceptance.

## Independent adversarial checks performed

Five local synthetic counterexamples were executed against naive interpretations of the brief (Python model/parser checks; no plugin exists yet). Final run passed all five assertions, demonstrating the modeled risks:

1. Raw restore of an older snapshot resurrects a deleted path and its payload.
2. Separate activation of article and index admits inconsistent generations.
3. Distinct string keys `/docs` and `/docs/` can normalize to the same route.
4. A valid JSON value containing an HTML script-end delimiter creates an extra inert parser-visible script element if embedded without HTML-context protection; escaping the HTML delimiter prevents that parser breakout. No malicious script executed.
5. Requiring production live state and retirement of Pages before permission to switch creates a circular gate.

These are counterexamples to insufficiently specified contracts; **not reproduced plugin bugs or end-to-end implementation tests**. The first draft of the local inert-marker parser fixture had an incorrectly escaped attribute assertion; it was corrected and the complete final run passed. I did not perform a full current article parser/corpus scan, VPS staging, SSR/build, security execution, or host migration because the PR is documentation only and the implementation does not exist. Source analysis verifies the Docusaurus default Markdown mode and actual Journal integrations, not that any existing article contains executable JSX.

## Disposition and Opus next step

Amend the existing PR #3, no new PR and no implementation yet. Ask Ben only for genuine unresolved product decisions (F16 meaning of removal/republish and controlled-cache scope, F17 pre/post-cutover acceptance ordering if needed, F19 scope classification for content vs existing React pages). Do not manufacture additional decisions or undo documented author rulings. Preserve the brief's user ownership: propose exact minimal wording for approval. Append this independent review as a separate review artifact rather than claiming the original self-review was independent. Reconcile F1/F7/F8/F9/F11/F12/F13/F14 statuses with the new findings; do not mark issues closed until the brief/plan actually removes the counterexample. Carry detailed technical mechanisms to upcoming design/contracts/slice decisions rather than expanding the brief into an implementation specification. Rerun a focused review on the updated head; only then approve the brief and perform the smallest proof. Do not create additional PRs merely to record reruns.

**Sources:** [Final brief](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/00-brief.md), [first proof](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/05-first-proof-plan.md), [script injection plan](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/06-script-injection-plan.md), [original self-red-team report](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/design/redteam/2026-12-31-00-brief.md), [historical target vs head comparison](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/compare/c98e6bb2e439aa3e0d5471148b7a6159a7de90f8...2d973b7d3fd4c37eb882a9b5e312e051315ec716), [scaffold test](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/2d973b7d3fd4c37eb882a9b5e312e051315ec716/tests/index.test.ts), [Docusaurus markdown default](https://github.com/meta/docusaurus/blob/v3.10.2/packages/docusaurus/src/server/configValidation.ts#L139-L145).
