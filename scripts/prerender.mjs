// Runs after `vite build` (see "build" in package.json). It makes the built site friendlier to Google:
//   1. Writes the home page's text into dist/index.html, so search engines see real content
//      straight away instead of an empty page that only fills in after JavaScript runs.
//   2. Adds schema markup (JSON-LD): the rental business, the website and the FAQ answers.
//   3. Writes dist/robots.txt and dist/sitemap.xml.
// Set VITE_SITE_URL (e.g. https://shanirentacar.lk) so the sitemap and links use the real address.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createServer, loadEnv } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const env = loadEnv('production', root, '')
const site = (process.env.VITE_SITE_URL || env.VITE_SITE_URL || '').trim().replace(/\/+$/, '')

const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' })
let html = readFileSync(path.join(dist, 'index.html'), 'utf8')
try {
  const { default: App } = await vite.ssrLoadModule('/src/App.jsx')
  const { BUSINESS } = await vite.ssrLoadModule('/src/config.js')
  const { FAQS } = await vite.ssrLoadModule('/src/data/faq.js')
  const { SERVICES } = await vite.ssrLoadModule('/src/components/Services.jsx')

  // 1. Page content
  const body = renderToString(React.createElement(App))
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`)

  // 2. Schema markup
  const url = site ? `${site}/` : undefined
  const abs = (p) => (site ? site + p : undefined)
  const realAddress = BUSINESS.address && !/your address/i.test(BUSINESS.address)
  const business = {
    '@type': 'AutoRental',
    '@id': url ? `${url}#business` : undefined,
    name: BUSINESS.name,
    description: 'Car rental and island tours in Sri Lanka — self drive or with driver, airport transfers, wedding cars and tour packages.',
    url,
    logo: abs('/icon-512.png'),
    image: abs('/og-image.jpg'),
    telephone: `+${BUSINESS.whatsapp}`,
    email: BUSINESS.email,
    currenciesAccepted: 'LKR',
    address: { '@type': 'PostalAddress', ...(realAddress ? { streetAddress: BUSINESS.address } : {}), addressCountry: 'LK' },
    areaServed: { '@type': 'Country', name: 'Sri Lanka' },
    openingHoursSpecification: [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '00:00',
      closes: '23:59',
    }],
    contactPoint: [{ '@type': 'ContactPoint', telephone: `+${BUSINESS.whatsapp}`, contactType: 'reservations', availableLanguage: ['English', 'Sinhala'] }],
    sameAs: [BUSINESS.facebook, BUSINESS.instagram, BUSINESS.tiktok].filter(Boolean),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Rental services',
      itemListElement: SERVICES.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.text } })),
    },
  }
  const website = { '@type': 'WebSite', '@id': url ? `${url}#website` : undefined, name: BUSINESS.name, url, inLanguage: 'en' }
  const faq = {
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  const graph = JSON.parse(JSON.stringify({ '@context': 'https://schema.org', '@graph': [business, website, faq] })) // drops empty fields
  const ld = JSON.stringify(graph).replace(/</g, '\\u003c')
  html = html.replace('</head>', `    <script type="application/ld+json">${ld}</script>\n  </head>`)

  writeFileSync(path.join(dist, 'index.html'), html)
} finally {
  await vite.close()
}

// 3. robots.txt and sitemap.xml
const today = new Date().toISOString().slice(0, 10)
writeFileSync(
  path.join(dist, 'robots.txt'),
  ['User-agent: *', 'Allow: /', 'Disallow: /admin', ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : []), ''].join('\n'),
)
if (site) {
  writeFileSync(
    path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${site}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
  )
}
console.log(`✓ SEO: page content, schema markup and robots.txt written${site ? ' (+ sitemap.xml)' : ' — set VITE_SITE_URL to add the sitemap and full links'}`)
