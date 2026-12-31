# Script injection plan

A short plan for keeping downloaded content from running script. It is not the design
([10-design.md](10-design.md)) or the slice plan (`30-slices.md`, not written yet). Feeds, sitemap
and MCP output come with the later server phase.

## Direction (mine)

Something must prevent script injection when downloaded content is put into the page.

## Proposed steps (inferred, open to change at design)

1. Treat all downloaded content as untrusted, at every point where it is rendered.
2. Clean the HTML produced from Markdown against an allowlist. Script tags, event handler
   attributes and `javascript:` links do not survive.
3. Escape JSON values, titles, descriptions and metadata wherever they are shown: HTML and
   attributes, data embedded in the page, and rendering in the browser.
4. Apply the same cleaning to the other places content goes, such as RSS, Atom and other outputs.
5. Test with known malicious samples, and check every place the result is rendered.
6. Encode for the place a value is used: HTML, attributes, script data, URLs and XML. Check link and
   image addresses, and treat diagrams and SVG as untrusted too.
7. Let content references, including paths resolved while publishing or serving, reach only the configured content
   location, and check the shape of loaded data. This needs no versioned schema.
8. Require authorization to publish. The example has no open write endpoint and gives no
   unrestricted access to the host's resources.
9. Add a content security policy as a second layer where the host allows it.

This is separate from the optional publish-time check for React code. That check rejects a file.
This protection applies to whatever is rendered.

Check the allowlist against what the Journal actually uses, so it does not remove features.

None of this adds executable MDX, a component registry or a rule that rejects a Markdown file for
containing code examples.

## Malicious-input tests (to write with the code)

Each is checked everywhere the content is rendered:

- script tags, event handlers and `javascript:` links in Markdown;
- markup and script-closing text in JSON values, titles, descriptions and metadata;
- hostile link and image addresses;
- hostile Mermaid and SVG input;
- content that breaks out of RSS, Atom or sitemap XML;
- content references that try traversal or an unapproved location;
- a publication attempt without authorization.

## Open

- Whether pages are also rendered on the server, or must be readable without JavaScript (open in the
  brief). If so, the server response and hydration need the same tests.
- Whether the Journal's articles use raw HTML or embeds that the allowlist must keep.
- How far a site developer can widen the allowlist.
- What a content security policy has to permit for Docusaurus's own inline scripts.
