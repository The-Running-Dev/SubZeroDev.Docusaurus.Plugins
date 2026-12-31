# Changelog

## 0.1.0-alpha.0

- First release.
- A page added to a manifest after the build opens by direct link and from links. Tested with
  Docusaurus 3.10.2.
- Markdown in that content is drawn with the site's styles, with raw HTML left out and only web and
  mail links kept.
- Article list, tag pages and a documentation sidebar made from the manifest and drawn by the classic
  theme's components.
- `useRuntimePages` and `useRuntimeData` for a site's own React pages, imported from `/client`.
- A bad manifest entry, such as an `article` without a readable `date`, is skipped with a console
  warning instead of rejecting the whole manifest.
