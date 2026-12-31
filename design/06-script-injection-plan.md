# Script injection plan

A short plan for keeping downloaded content from running script. It is not the design
(`10-design.md`) or the slice plan (`30-slices.md`), neither of which exists yet.

## Direction (mine)

Something must prevent script injection when downloaded content is put into the page.

## Proposed steps (inferred, open to change at design)

1. Treat all downloaded content as untrusted, at the point where it is rendered, both on the server
   and in the browser.
2. Clean the HTML produced from Markdown against an allowlist. Script tags, event handler
   attributes and `javascript:` links do not survive.
3. Escape JSON values wherever they are shown, including any data embedded in the page.
4. Apply the same cleaning to the other places content goes, such as feeds.
5. Test with known malicious samples, and check the server response and the in-browser result.
6. Encode for the place a value is used: HTML, attributes, script data, URLs and XML. Check link and
   image addresses, and treat diagrams and SVG as untrusted too.
7. Let content references resolve only inside the configured content location, and check the shape
   of loaded data. This needs no versioned schema.
8. Require authorization to publish. The example has no open write endpoint.
9. Add a content security policy as a second layer where the host allows it.

This is separate from the optional publish-time check for React code. That check rejects a file.
This protection applies to whatever is rendered.

Check the allowlist against what the Journal actually uses, so it does not remove features.

## Open

- Whether the Journal's articles use raw HTML or embeds that the allowlist must keep.
- How far a site developer can widen the allowlist.
- What a content security policy has to permit for Docusaurus's own inline scripts.
