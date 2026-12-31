export const pluginName = 'docusaurus-plugin-runtime-content';

export interface RuntimeContentOptions {
  /** May be on another origin. A relative URL is resolved against the site's base URL. */
  manifestUrl: string;
  /** Each address covers everything below it, such as `/content`. */
  addresses: string[];
}
