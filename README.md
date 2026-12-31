# SubZeroDev.Docusaurus.Plugins

A Docusaurus plugin for runtime content: a page listed in a manifest opens on an already built site,
without a rebuild. Early development: nothing is published yet. Pages, article lists, tags and a
documentation sidebar work, drawn with the site's own styles.

## Try it

Needs Docker. This builds the sample site and serves it at http://localhost:8080 (the web server
rewrites unknown addresses to the plugin's page) and http://localhost:8081 (it redirects instead):

```bash
npm start
```

The front page links to the article list, the documentation sidebar and a built page that shows a
curated list from `sample/runtime/data/projects.json`.

Then add an entry to `sample/runtime/manifest.json` with a new Markdown file beside it, and open its
address. No rebuild or restart is needed.

## Use

```js
plugins: [
  [
    '@absolutezerodev/docusaurus-plugin-runtime-content',
    { manifestUrl: '/runtime/manifest.json', addresses: ['/content'] },
  ],
],
```

The web server has to send unknown addresses below each address to the page built for that address
(`content/index.html`, or `content.html` with `trailingSlash: false`); see
[sample/server](sample/server/). A manifest on another origin also needs that origin to allow the
site to fetch it (CORS). The manifest format is in [the contract](design/20-contract.md).

The first address shows the article list (`/content`), with all tags at `/content/tags` and one tag
at `/content/tags/<tag>`. An `article` entry needs a `date`; a bad entry is skipped with a console warning. A `doc` entry is shown beside a sidebar
of all `doc` entries, ordered by `sidebarPosition`. These are drawn by the classic theme's own
components; the blog and docs plugins can stay off.

A built React page reads the manifest and its data files with two hooks:

```js
import { useRuntimeData, useRuntimePages } from '@absolutezerodev/docusaurus-plugin-runtime-content/client';

const projects = useRuntimeData('projects'); // { status, value | error }
const articles = useRuntimePages({ kind: 'article', tag: 'news' });
```

Content is Markdown, in its own file or in the `body` of a JSON file. A page takes its title from the
manifest unless the Markdown starts with its own `#` heading. Raw HTML is left out, links keep only
web and mail addresses, SVG images are not shown and diagram blocks show as code. Image paths are
read from beside the content file and must stay inside the manifest's location; full `https` image
addresses also work.

## Prerequisites

- Node.js 22.13 or later (or 24+) and npm

## Local Setup

1. **Clone the repository**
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

See [docs/architecture.md](docs/architecture.md) for detailed system design.

## Development Workflow

1. Create a feature branch
2. Make focused, atomic commits
3. Write or update tests for new functionality
4. Ensure all tests pass locally
5. Submit a pull request

See [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) for AI assistant guidelines.

## License

[MIT](LICENSE)
