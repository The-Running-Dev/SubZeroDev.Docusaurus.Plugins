/// <reference types="@docusaurus/module-type-aliases" />
/// <reference types="@docusaurus/theme-classic" />
// The theme's own list, tag and sidebar components, given data made from the manifest instead of
// data the blog and docs plugins make at build time.
import React, { type ComponentProps, type ReactNode } from 'react';
import { DocsSidebarProvider } from '@docusaurus/plugin-content-docs/client';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import BlogListPage from '@theme/BlogListPage';
import BlogTagsListPage from '@theme/BlogTagsListPage';
import BlogTagsPostsPage from '@theme/BlogTagsPostsPage';
import DocRootLayout from '@theme/DocRoot/Layout';
import type { PageEntry } from './format.js';
import { entryTags, tagAddress, type Tag, routerPath } from './listing.js';

function useSitePath(): (address: string) => string {
  const base = useDocusaurusContext().siteConfig.baseUrl.replace(/\/$/, '');
  return (address) => base + address;
}

/** An entry in the shape of a compiled blog post: its summary stands in for its content. */
function post(entry: PageEntry, permalink: string, root: string) {
  const Summary = () => (entry.summary ? <p>{entry.summary}</p> : null);
  const metadata = {
    permalink,
    title: entry.title,
    description: entry.summary ?? '',
    date: new Date(entry.date!).toISOString(),
    tags: Array.from(entryTags(entry)).map(([key, label]) => ({
      label,
      permalink: tagAddress(root, key),
    })),
    authors: [],
    frontMatter: {},
    hasTruncateMarker: false,
  };
  const content = Object.assign(Summary, {
    metadata,
    frontMatter: {},
    assets: { authorsImageUrls: [] },
    toc: [],
  });
  return { content };
}

function usePosts(entries: PageEntry[], root: string) {
  const path = useSitePath();
  return entries.map((entry) => post(entry, path(entry.address), root));
}

const listMetadata = (permalink: string, count: number) => ({
  permalink,
  page: 1,
  totalPages: 1,
  totalCount: count,
  postsPerPage: count,
  blogTitle: 'Articles',
  blogDescription: 'Articles',
});

const themeTag = (tag: Tag, root: string) => ({
  label: tag.label,
  permalink: tagAddress(root, tag.key),
  count: tag.count,
});

export function ArticleList({
  root,
  articles,
}: {
  root: string;
  articles: PageEntry[];
}): ReactNode {
  const items = usePosts(articles, root);
  const props = { items, metadata: listMetadata(root, items.length) };
  return <BlogListPage {...(props as unknown as ComponentProps<typeof BlogListPage>)} />;
}

export function TagList({ root, tags }: { root: string; tags: Tag[] }): ReactNode {
  const props = { tags: tags.map((tag) => themeTag(tag, root)) };
  return <BlogTagsListPage {...(props as unknown as ComponentProps<typeof BlogTagsListPage>)} />;
}

export function TagPage({
  root,
  tag,
  articles,
}: {
  root: string;
  tag: Tag;
  articles: PageEntry[];
}): ReactNode {
  const items = usePosts(articles, root);
  const props = {
    tag: { ...themeTag(tag, root), allTagsPath: `${root}/tags`, unlisted: false },
    items,
    listMetadata: listMetadata(tagAddress(root, tag.key), items.length),
  };
  return <BlogTagsPostsPage {...(props as unknown as ComponentProps<typeof BlogTagsPostsPage>)} />;
}

/** A documentation page beside the sidebar of all documentation entries. */
export function DocLayout({
  entries,
  children,
}: {
  entries: PageEntry[];
  children: ReactNode;
}): ReactNode {
  const path = useSitePath();
  const items = entries.map((entry) => ({
    type: 'link' as const,
    label: entry.title,
    href: path(routerPath(entry.address)),
    docId: entry.id,
  }));
  return (
    <DocsSidebarProvider name="runtime" items={items}>
      <DocRootLayout>{children}</DocRootLayout>
    </DocsSidebarProvider>
  );
}
