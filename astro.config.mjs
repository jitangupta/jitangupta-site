// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

// https://astro.build/config
export default defineConfig({
  site: 'https://jitangupta.com',
  trailingSlash: 'always',
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.includes('/promptmate/sorry-to-see-you'),
    }),
  ],

  redirects: {
    '/article': '/writing/',
    '/article/[...slug]': '/writing/[...slug]',
    '/learn': '/writing/',
    '/learn/[...slug]': '/writing/[...slug]',
    '/resources/promptmate': '/promptmate/',
    '/promptmate-guide': '/promptmate/getting-started/',
    '/writing/migrating-authentication-aka-user-management': '/case-studies/user-management-migration/',
  },

  vite: {
    plugins: [tailwindcss()],
  },

  markdown: {
    rehypePlugins: [rehypeSlug, [rehypeAutolinkHeadings, { behavior: 'wrap' }]],
  },
});