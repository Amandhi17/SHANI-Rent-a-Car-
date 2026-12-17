import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// VITE_SITE_URL is the live web address, e.g. https://shanirentacar.lk (set it in .env or in Vercel/Netlify).
// It fills the canonical link and the social-preview tags in index.html. Until it is set those tags are left out.
function siteUrl(site) {
  return {
    name: 'site-url',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => (site ? html.replaceAll('%SITE_URL%', site) : html.replace(/^.*%SITE_URL%.*\r?\n/gm, '')),
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const site = (env.VITE_SITE_URL || '').trim().replace(/\/+$/, '')
  return {
    plugins: [react(), siteUrl(site)],
  }
})
