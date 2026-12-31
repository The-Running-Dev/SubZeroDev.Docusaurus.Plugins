# SubZeroDev.Docusaurus.Plugins

`@absolutezerodev/docusaurus-plugin-runtime-content` shows content on an already built Docusaurus site.
You put a manifest and Markdown files at a URL, the visitor's browser reads them, and new pages,
articles and documentation appear without a rebuild. Version 0.1.0-alpha.0 is an early release.

## Requirements

- Docusaurus 3.10.2 with the classic theme, and React 19. Only 3.10.x is accepted, and 3.10.2 is the
  tested version.
- Node.js 22.13 or later, or 24 or later, to build the site.
- A web server you can configure to rewrite or redirect unknown addresses. A host that only offers a
  custom error page is not supported.

## Install

```bash
npm install @absolutezerodev/docusaurus-plugin-runtime-content@next
```

## Set up the site

In `docusaurus.config.js`:

```js
plugins: [
  [
    '@absolutezerodev/docusaurus-plugin-runtime-content',
    { manifestUrl: '/runtime/manifest.json', addresses: ['/content'] },
  ],
],
```

- `manifestUrl` is where the browser fetches the manifest. It can be on another origin. A path without
  a leading `/` is read against the site's `baseUrl`.
- `addresses` lists the parts of the site that the manifest fills, relative to `baseUrl`. Each covers
  everything below it. A page the site builds below one of them still wins.

The classic preset's blog and docs plugins can stay on or off.

## Set up the web server

An unknown address below `/content` has to reach the page the build made for `/content`
(`content/index.html`, or `content.html` with `trailingSlash: false`). Built files must still be
served as themselves. With a `baseUrl` other than `/`, put it in front of `/content` below.

Rewrite, which is preferred because the address bar never changes. For nginx:

```nginx
location = /content {
  try_files /content/index.html /content.html =404;
}

location /content/ {
  try_files $uri $uri/index.html $uri.html /content/index.html /content.html;
}
```

Or redirect to `/content/?path=<original path>`, and the plugin puts the original address back. The
complete nginx configurations for [rewrite](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/main/sample/server/rewrite.conf) and
[redirect](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/main/sample/server/redirect.conf) are tested.

### A manifest on another origin

That origin must let your site read it (CORS), for the manifest, content files and data files:

```nginx
add_header Access-Control-Allow-Origin "https://your-site.example";
```

The browser checks for a newer copy of each of these files on every page load.

## Write the content

The manifest is a JSON file. Content and data files are named relative to it and must be in its
folder or below.

```json
{
  "pages": [
    {
      "id": "hello",
      "address": "/content/hello",
      "kind": "article",
      "format": "markdown",
      "file": "hello.md",
      "title": "Hello",
      "summary": "Added without a rebuild.",
      "date": "2026-12-31",
      "tags": ["news"]
    },
    {
      "id": "getting-started",
      "address": "/content/docs/getting-started",
      "kind": "doc",
      "format": "json",
      "file": "getting-started.json",
      "title": "Getting started",
      "sidebarPosition": 1
    }
  ],
  "data": { "projects": "data/projects.json" }
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Any text that names the entry |
| `address` | yes | Where the page opens: starts with `/`, no trailing slash, query or fragment |
| `kind` | yes | `article`, `doc` or `page` |
| `format` | yes | `markdown` (the file is the body) or `json` (an object with the Markdown in `body`) |
| `file` | yes | The content file, relative to the manifest |
| `title` | yes | The page title, shown unless the Markdown starts with its own `#` heading |
| `date` | articles | ISO 8601, such as `2026-12-31` |
| `summary`, `tags` | no | Shown in article lists |
| `sidebarPosition` | no | Order in the documentation sidebar |

A bad entry is skipped with a warning in the browser console, and the rest is used. Two addresses
that differ only in letter case are the same, and the first entry is kept.

To stop readers seeing old and new content mixed, give a changed file a new name and replace the
manifest last.

### What the Markdown can contain

Markdown, with tables and the other GitHub additions.

- Raw HTML is left out, so embeds, `<div>` and `<br>` do not appear.
- SVG images are not shown. Diagram blocks, such as Mermaid, show as code.
- MDX and React components are not run.
- Links can be web or mail addresses, or paths on your site.
- Images are read from beside the content file and must stay inside the manifest's folder. Full
  `https` or `http` image addresses also work.

## Lists, tags and the sidebar

The first address shows the article list (`/content`), all tags at `/content/tags` and one tag at
`/content/tags/<tag>`. A manifest entry with one of these addresses wins over the list. A `doc` entry
is shown beside a sidebar of all `doc` entries.

## Use the content in your own pages

```js
import { useRuntimeData, useRuntimePages } from '@absolutezerodev/docusaurus-plugin-runtime-content/client';

const projects = useRuntimeData('projects'); // { status, value | error }
const articles = useRuntimePages({ kind: 'article', tag: 'news' });
```

`status` is `loading`, `ready` or `error`.

## Try the sample

In a clone of this repository, with Docker:

```bash
npm install
npm start
```

This serves the sample site at http://localhost:8080 (rewrite) and http://localhost:8081 (redirect).
Add an entry to `sample/runtime/manifest.json` with a new Markdown file beside it, then open its
address. No rebuild or restart is needed.

## Develop

```bash
git clone https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins.git
cd SubZeroDev.Docusaurus.Plugins
```

<!-- BEGIN project-commands -->
## Install

```bash
npm install
```

## Build

```bash
npm run build
```

## Test

```bash
npm test
```

The browser tests need Docker and Chrome: `npm run test:e2e`.

## Lint

```bash
npm run lint
```

## Run Locally

```bash
npm start
```
<!-- END project-commands -->

## Architecture

This project consists of:
- **src/** — Main source code
- **tests/** — Test suite
- **docs/** — Architecture and decision records

See [docs/architecture.md](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/main/docs/architecture.md) for detailed system design.

## Development Workflow

1. Create a feature branch
2. Make focused, atomic commits
3. Write or update tests for new functionality
4. Ensure all tests pass locally
5. Submit a pull request

See [AGENTS.md](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/main/AGENTS.md) and [CLAUDE.md](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/main/CLAUDE.md) for AI assistant guidelines.

## License

[MIT](https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins/blob/main/LICENSE)
