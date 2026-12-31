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
6. Add a content security policy as a second layer where the host allows it.

This is separate from the optional publish-time check for React code. That check rejects a file.
This protection applies to whatever is rendered.

## Open

- Whether the Journal's articles use raw HTML or embeds that the allowlist must keep.
- How far a site developer can widen the allowlist.
- What a content security policy has to permit for Docusaurus's own inline scripts.
