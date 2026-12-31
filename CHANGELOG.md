# Changelog

## Unreleased

- Project setup.
- A page added to a manifest after the build opens by direct link and from links. Tested with
  Docusaurus 3.10.2.
- Markdown in that content is drawn with the site's styles, with raw HTML left out and only web and
  mail links kept.
- Article list, tag pages and a documentation sidebar made from the manifest and drawn by the classic
  theme's components.
- `useRuntimePages` and `useRuntimeData` for a site's own React pages, imported from `/client`.
- An `article` entry without a readable `date` is now rejected.
