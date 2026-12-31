# Project Working Agreement

- **Project:** SubZeroDev.Docusaurus.Plugins
- **Last Updated:** 2026-12-31

<!-- BEGIN project-commands -->
## Essential Commands

- **Install:** `npm install`
- **Build:** `npm run build`
- **Test:** `npm test`
- **Lint/Format:** `npm run lint`
- **Run locally:** `npm start`
<!-- END project-commands -->

## Code Map

When `graphify-out/GRAPH_REPORT.md` exists, read it before searching the code: it lists the modules, how they connect and the most connected nodes. Rebuild it with `graphify update .` after structural changes. Git ignores `graphify-out/`.

## Architecture & Design

- Keep domain logic independent from infrastructure
- Put external integrations behind well-defined interfaces
- Avoid circular dependencies between modules
- Record all consequential architecture decisions in [docs/decisions/](docs/decisions/)

### Project Structure

```
SubZeroDev.Docusaurus.Plugins/
├── src/           # Source code
├── tests/         # Test suite
├── docs/          # Documentation
│   ├── architecture.md
│   └── decisions/  # Architecture Decision Records (ADRs)
└── README.md
```

## Development Workflow

1. **Before making changes:**
   - Read relevant tests to understand expected behavior
   - Review [docs/architecture.md](docs/architecture.md) for design context

2. **During implementation:**
   - Make the smallest coherent change possible
   - Keep commits focused and well-described
   - Run the checks affected by your change

3. **Commit safety:**
   - Never commit secrets, generated credentials, or local .env files
   - Ensure all tests pass locally
   - Verify no unwanted files in the diff
