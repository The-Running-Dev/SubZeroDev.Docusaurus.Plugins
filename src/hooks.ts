/// <reference types="@docusaurus/module-type-aliases" />
// For the site's own React pages.
import { useEffect, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { usePluginData } from '@docusaurus/useGlobalData';
import { manifestLocation, reloadOnce } from './browser.js';
import type { PageEntry, PageKind } from './format.js';
import { hasTag } from './listing.js';
import { loadData, loadPages, type ErrorKind, type Loaded } from './load.js';
import { pluginName, type RuntimeContentOptions } from './options.js';

export type { PageEntry, PageKind } from './format.js';

export interface RuntimeContentError {
  kind: ErrorKind;
  message: string;
}

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'error'; error: RuntimeContentError };

function useLoad<T>(what: string, load: (manifestUrl: string) => Promise<Loaded<T>>): LoadState<T> {
  const { siteConfig } = useDocusaurusContext();
  const { manifestUrl } = usePluginData(pluginName) as RuntimeContentOptions;
  const [loaded, setLoaded] = useState<{ what: string; state: LoadState<T> }>();

  useEffect(() => {
    let current = true;
    load(manifestLocation(manifestUrl, siteConfig.baseUrl)).then((result) => {
      if (!current || reloadOnce(what, result)) return;
      const state: LoadState<T> =
        result.status === 'ready'
          ? result
          : { status: 'error', error: { kind: result.kind, message: result.message } };
      setLoaded({ what, state });
    });
    return () => {
      current = false;
    };
    // `what` names everything `load` depends on.
  }, [what, manifestUrl, siteConfig.baseUrl]);

  return loaded?.what === what ? loaded.state : { status: 'loading' };
}

/** The manifest's entries, in manifest order. */
export function useRuntimePages(filter?: {
  kind?: PageKind;
  tag?: string;
}): LoadState<PageEntry[]> {
  const { kind, tag } = filter ?? {};
  return useLoad(JSON.stringify(['pages', kind, tag]), async (manifestUrl) => {
    const result = await loadPages(manifestUrl);
    if (result.status === 'error') return result;
    const value = result.value.filter(
      (entry) =>
        (kind === undefined || entry.kind === kind) && (tag === undefined || hasTag(entry, tag))
    );
    return { status: 'ready', value };
  });
}

/** The parsed JSON of a data file the manifest names. */
export function useRuntimeData(name: string): LoadState<unknown> {
  return useLoad(JSON.stringify(['data', name]), (manifestUrl) => loadData(manifestUrl, name));
}
