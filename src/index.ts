import { fileURLToPath } from 'node:url';
import type { LoadContext, Plugin } from '@docusaurus/types';
import { isNormalizedAddress } from './address.js';
import { pluginName, type RuntimeContentOptions } from './options.js';

export type { RuntimeContentOptions } from './options.js';

export default function runtimeContentPlugin(
  context: LoadContext,
  options: RuntimeContentOptions,
): Plugin {
  const { manifestUrl, addresses } = options;
  if (!manifestUrl) throw new Error(`${pluginName}: "manifestUrl" is required.`);
  if (!Array.isArray(addresses) || addresses.length === 0) {
    throw new Error(`${pluginName}: "addresses" needs at least one address, such as "/content".`);
  }
  for (const address of addresses) {
    if (!isNormalizedAddress(address) || address === '/' || address.includes('%')) {
      throw new Error(`${pluginName}: "${address}" is not an address such as "/content".`);
    }
  }

  return {
    name: pluginName,
    getThemePath: () => fileURLToPath(new URL('./theme', import.meta.url)),
    async contentLoaded({ actions }) {
      actions.setGlobalData({ manifestUrl, addresses });
      for (const address of addresses) {
        actions.addRoute({
          path: `${context.baseUrl.replace(/\/$/, '')}${address}`,
          component: '@theme/RuntimeContentPage',
          exact: false,
          // Pages the site builds below this address must be matched first.
          priority: -1,
        });
      }
    },
  };
}
