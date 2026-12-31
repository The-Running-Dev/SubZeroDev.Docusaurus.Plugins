import React, { useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useHistory, useLocation } from '@docusaurus/router';
import { usePluginData } from '@docusaurus/useGlobalData';
import Layout from '@theme/Layout';
import NotFoundContent from '@theme/NotFound/Content';
import { redirectedPath, siteRelative } from '../../address.js';
import { forgetManifest, loadPage, type Page } from '../../load.js';
import { ArticleList, DocLayout, TagList, TagPage } from '../../lists.js';
import { manifestLocation, reloadOnce } from '../../browser.js';
import { ContentBoundary, Markdown } from '../../markdown.js';
import { hasTitle } from '../../title.js';
import { pluginName, type RuntimeContentOptions } from '../../options.js';

type State = Page | { status: 'loading' };

export default function RuntimeContentPage(): React.ReactNode {
  const { siteConfig } = useDocusaurusContext();
  const { manifestUrl, addresses } = usePluginData(pluginName) as RuntimeContentOptions;
  const { pathname, search, hash } = useLocation();
  const history = useHistory();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ pathname: string; state: State }>();

  useEffect(() => {
    const redirected = redirectedPath(search, siteConfig.baseUrl, addresses);
    if (redirected) {
      history.replace(redirected + window.location.hash);
      return undefined;
    }
    let current = true;
    const address = siteRelative(pathname, siteConfig.baseUrl) ?? pathname;
    const url = manifestLocation(manifestUrl, siteConfig.baseUrl);
    loadPage(url, address, addresses[0]!).then((result) => {
      if (current && !reloadOnce(address, result)) setLoaded({ pathname, state: result });
    });
    return () => {
      current = false;
    };
  }, [pathname, search, attempt, manifestUrl, addresses, siteConfig.baseUrl, history]);

  // Never show one address the page that was loaded for another.
  const state: State = loaded?.pathname === pathname ? loaded.state : { status: 'loading' };

  // The content arrives after the page, so the browser cannot scroll to an anchor by itself.
  const shown = state.status === 'ready';
  useEffect(() => {
    if (!shown || !hash) return;
    try {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    } catch {
      // A fragment that is not valid encoding names no heading.
    }
  }, [shown, pathname, hash]);

  if (state.status === 'error' && state.kind === 'PageNotFound') {
    return (
      <Layout title="Page Not Found">
        <NotFoundContent />
      </Layout>
    );
  }

  if (state.status === 'ready' && state.view !== 'page') {
    const root = siteConfig.baseUrl.replace(/\/$/, '') + addresses[0]!;
    if (state.view === 'list') return <ArticleList root={root} articles={state.articles} />;
    if (state.view === 'tags') return <TagList root={root} tags={state.tags} />;
    return <TagPage root={root} tag={state.tag} articles={state.articles} />;
  }

  const article = state.status === 'ready' && (
    <article className="markdown">
      {!hasTitle(state.body) && <h1>{state.title}</h1>}
      <ContentBoundary key={`${state.contentUrl}\n${state.body}`}>
        <Markdown body={state.body} contentUrl={state.contentUrl} manifestUrl={state.manifestUrl} />
      </ContentBoundary>
    </article>
  );

  if (state.status === 'ready' && state.sidebar) {
    return (
      <Layout title={state.title}>
        <DocLayout entries={state.sidebar}>{article}</DocLayout>
      </Layout>
    );
  }

  return (
    <Layout title={state.status === 'ready' ? state.title : undefined}>
      <main className="container margin-vert--lg">
        {state.status === 'loading' && <p>Loading…</p>}
        {article}
        {state.status === 'error' && (
          <div role="alert">
            <h1>This content could not be loaded</h1>
            <p>{state.message}</p>
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                forgetManifest();
                setLoaded(undefined);
                setAttempt((value) => value + 1);
              }}
            >
              Try again
            </button>
          </div>
        )}
      </main>
    </Layout>
  );
}
