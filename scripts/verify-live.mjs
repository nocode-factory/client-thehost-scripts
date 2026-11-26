// Vérifie le site en ligne (voir .claude/skills/verify-live/SKILL.md).
// Usage : node scripts/verify-live.mjs [--base https://www.thehost.place] [--ref vX.Y.Z|sha]
import { execSync } from 'node:child_process'
import { JSDOM, VirtualConsole } from 'jsdom'

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 ? process.argv[i + 1] : def
}
const BASE = arg('base', 'https://www.thehost.place').replace(/\/$/, '')
const REF = arg('ref', execSync('git describe --tags --abbrev=0').toString().trim())
const CDN = `https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@${REF}/src/`
const PAGES = ['/', '/nos-adresses']
const UA = { 'User-Agent': 'Mozilla/5.0 (verify-live)' }

const results = []
const check = (ok, label, detail = '') => results.push({ ok, label, detail })
const get = async (url) => {
  const res = await fetch(url, { headers: UA })
  return { status: res.status, text: await res.text() }
}

// 1. Balises des pages
const html = {}
for (const p of PAGES) {
  const { text } = await get(BASE + p + '?verify=' + Date.now())
  html[p] = text
  for (const file of ['searchbar', 'map']) {
    const re = new RegExp(`<script[^>]*src="${CDN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${file}\\.min\\.js"[^>]*>`)
    const tag = text.match(re)?.[0] ?? ''
    check(!!tag && /\bdefer\b/.test(tag) && /data-mapbox-token="pk\./.test(tag), `${p} : balise ${file}@${REF} (defer, token)`)
  }
  check(!text.includes('val.run'), `${p} : aucun appel Val Town`)
}

// 2. Fichiers jsDelivr
let searchbarCode = ''
for (const file of ['searchbar.min.js', 'map.min.js']) {
  const { status, text } = await get(CDN + file)
  if (file === 'searchbar.min.js') searchbarCode = text
  check(status === 200, `jsDelivr ${file}`, String(status))
}

// 3. Exécution du vrai script sur la vraie page
async function runCatalogue(query) {
  const page = html['/nos-adresses'].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  const vc = new VirtualConsole()
  const logs = []
  vc.on('info', (m) => logs.push(m))
  const dom = new JSDOM(page, { url: BASE + '/nos-adresses' + query, virtualConsole: vc, runScripts: 'outside-only', pretendToBeVisual: true })
  const w = dom.window
  w.fetch = (u) => fetch(new URL(u, w.location.href).href, { headers: UA })
  w.eval(searchbarCode)
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'))
  for (let i = 0; i < 40 && !w.document.querySelector('.th-sb'); i++) await new Promise((r) => setTimeout(r, 250))
  const cards = [...w.document.querySelectorAll('.item-mapbox')]
  const visible = cards.filter((c) => c.style.display !== 'none')
  const pag = w.document.querySelector('.w-pagination-wrapper')
  const out = { cards, visible, pagHidden: !pag || pag.style.display === 'none', widget: !!w.document.querySelector('.th-sb'), logs }
  w.close()
  return out
}

const all = await runCatalogue('')
check(all.widget, 'Widget de recherche initialisé')
check(all.pagHidden, 'Pagination Webflow masquée')
const sitemap = await get(BASE + '/sitemap.xml')
const expected = sitemap.status === 200 ? new Set(sitemap.text.match(/\/etablissement\/[^<]+/g) ?? []).size : null
check(expected === null || all.cards.length >= expected, 'Toutes les cartes chargées', `${all.cards.length} cartes, ${expected ?? '?'} biens dans le sitemap`)

const first = all.cards[all.cards.length - 1]
const slug = first?.getAttribute('custom-data-url')
const city = first?.getAttribute('custom-data-city')
if (slug && city) {
  const r = await runCatalogue('?ville=' + encodeURIComponent(city))
  check(r.visible.some((c) => c.getAttribute('custom-data-url') === slug), `Recherche ?ville=${city} trouve ${slug} (dernière carte chargée)`)
}

// Rapport
for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.label}${r.detail ? ' : ' + r.detail : ''}`)
const failed = results.filter((r) => !r.ok).length
console.log(failed ? `\n${failed} contrôle(s) en échec` : '\nTout est vert')
process.exit(failed ? 1 : 0)
