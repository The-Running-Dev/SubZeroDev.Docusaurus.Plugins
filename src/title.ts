import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const parser = unified().use(remarkParse).use(remarkFrontmatter).use(remarkGfm);

/** Whether the first thing the body shows is its own top heading. */
export function hasTitle(body: string): boolean {
  try {
    const first = parser
      .parse(body)
      .children.find((node) => !['yaml', 'html', 'definition'].includes(node.type));
    return first?.type === 'heading' && first.depth === 1;
  } catch {
    // Content the parser cannot read is shown with the title from the manifest.
    return false;
  }
}
