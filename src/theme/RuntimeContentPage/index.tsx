import React, { useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useHistory, useLocation } from '@docusaurus/router';
import { usePluginData } from '@docusaurus/useGlobalData';
import Layout from '@theme/Layout';
import NotFoundContent from '@theme/NotFound/Content';
import { redirectedPath, siteRelative } from '../../address.js';
import { forgetManifest, loadPage, type Page } from '../../load.js';
import { pluginName, type RuntimeContentOptions } from '../../options.js';

type State = Page | { status: 'loading' };

/** Reloads once when a listed file is gone, in case the manifest has since changed. */
function reloadOnce(address: string, result: Page): boolean {
  const key = `${pluginName}:reloaded:${address}`;
  try {
    if (result.status === 'error' && result.kind === 'ContentMissing') {
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, 'yes');
      window.location.reload();
      return true;
    }
    sessionStorage.removeItem(key);
  } catch {
    // Without session storage there is no way to reload only once, so do not reload.
  }
  return false;
}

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
      history.replace(redirected + hash);
      return undefined;
    }
    let current = true;
    const address = siteRelative(pathname, siteConfig.baseUrl) ?? pathname;
    const url = new URL(manifestUrl, new URL(siteConfig.baseUrl, window.location.origin)).href;
    loadPage(url, address).then((result) => {
      if (current && !reloadOnce(address, result)) setLoaded({ pathname, state: result });
    });
    return () => {
      current = false;
    };
  }, [pathname, search, hash, attempt, manifestUrl, addresses, siteConfig.baseUrl, history]);

  // Never show one address the page that was loaded for another.
  const state: State = loaded?.pathname === pathname ? loaded.state : { status: 'loading' };

  if (state.status === 'error' && state.kind === 'PageNotFound') {
    return (
      <Layout title="Page Not Found">
        <NotFoundContent />
      </Layout>
    );
  }

  return (
    <Layout title={state.status === 'ready' ? state.title : undefined}>
      <main className="container margin-vert--lg">
        {state.status === 'loading' && <p>Loading…</p>}
        {state.status === 'ready' && (
          <article>
            <h1>{state.title}</h1>
            <div style={{ whiteSpace: 'pre-wrap' }}>{state.body}</div>
          </article>
        )}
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
