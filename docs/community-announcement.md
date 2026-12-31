# Community announcement draft

**Publish to your Docusaurus site without rebuilding it (early alpha)**

I wrote a plugin that lets an already built Docusaurus site show new content. You put a JSON manifest
and Markdown files at a URL, the visitor's browser reads them, and the new pages open with the site's
own styles, with article lists, tag pages and a documentation sidebar.

It is meant for content that changes more often than the site does. It needs Docusaurus 3.10.2 and a
web server that can rewrite or redirect unknown addresses. It does not patch or fork Docusaurus.

Know before you try it: pages are drawn in the browser, so they are not in the built HTML, search
engines may not index them and site search does not find them. There are no feeds. Raw HTML, MDX,
SVG images and diagrams are not rendered.

Install `@absolutezerodev/docusaurus-plugin-runtime-content@next` and see the README:
https://github.com/The-Running-Dev/SubZeroDev.Docusaurus.Plugins

Feedback is welcome, especially on hosts and content this does not handle.
