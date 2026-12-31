import React, { Component, type ComponentType, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import rehypeSlug from 'rehype-slug';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import MDXComponents from '@theme/MDXComponents';
import { imageSource, linkTarget } from './urls.js';

// The elements Markdown can produce that the theme draws its own way.
const names = ['a', 'code', 'pre', 'ul', 'li', 'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;

function themed(): Components {
  const theme = MDXComponents as unknown as Record<string, ComponentType<Record<string, unknown>>>;
  return Object.fromEntries(
    names.map((name) => {
      const Themed = theme[name]!;
      return [
        name,
        // `node` is the parser's own record of the element; it is not an attribute.
        (props: Record<string, unknown>) => {
          delete props.node;
          if (name === 'a' && !props.href) return <span>{props.children as React.ReactNode}</span>;
          if (name === 'img' && !props.src) return <span>{props.alt as string}</span>;
          return <Themed {...props} />;
        },
      ];
    }),
  );
}

const components = themed();

/**
 * Downloaded Markdown, drawn with the theme's own elements. Raw HTML in it is left out, so it can
 * add no script, element or attribute of its own.
 */
export function Markdown({
  body,
  contentUrl,
  manifestUrl,
}: {
  body: string;
  contentUrl: string;
  manifestUrl: string;
}): React.ReactNode {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkFrontmatter, remarkGfm]}
      rehypePlugins={[rehypeSlug]}
      skipHtml
      components={components}
      urlTransform={(url, key) =>
        key === 'src' ? imageSource(url, contentUrl, manifestUrl) : linkTarget(url)
      }
    >
      {body}
    </ReactMarkdown>
  );
}

/** Keeps content that cannot be drawn from taking the rest of the page with it. */
export class ContentBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? <p role="alert">This content cannot be shown.</p> : this.props.children;
  }
}
