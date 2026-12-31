import { defineConfig } from 'vitest/config'

// Link previews need full addresses. Vercel gives the site's own name while it builds.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
const site = host ? `https://${host}/` : './'
const preview = {
  'og:type': 'website',
  'og:title': 'Company search',
  'og:description': 'Find a company by its name, old name or number. Sample data, not a live register.',
  'og:url': site,
  'og:image': `${site}preview.png`,
  'og:image:width': '1200',
  'og:image:height': '630',
  'og:image:alt': 'Company search: find a company by its name, old name or number',
}

export default defineConfig({
  // Relative links, so the built page works from any folder.
  base: './',
  plugins: [{
    name: 'link-preview',
    transformIndexHtml: () => [
      ...Object.entries(preview).map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const })),
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' as const },
    ],
  }],
  test: { include: ['tests/**/*.test.ts'] },
})
