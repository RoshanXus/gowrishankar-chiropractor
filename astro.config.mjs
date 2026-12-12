// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Where the site lives, set by the host at build time: GitHub Pages passes SITE_URL and BASE_PATH (a sub-folder);
// Netlify passes URL. Used for canonical links, hreflang, the sitemap and every internal path.
export default defineConfig({
  site: process.env.SITE_URL || process.env.URL || 'https://gowrishankarchiropractor.com',
  base: process.env.BASE_PATH || '/',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'always' },
  i18n: { locales: ['en', 'te'], defaultLocale: 'en' },
  integrations: [sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en-IN', te: 'te-IN' } } })],
});
