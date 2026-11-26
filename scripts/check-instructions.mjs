// Garde-fou des instructions Claude Code (voir .claude/skills/maintenance/).
// Vérifie le format, les budgets de taille, les liens et le tiret cadratin.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const BUDGET = { claude: 80, rule: 80, skill: 200, knowledge: 200 }
const errors = []
const fail = (file, msg) => errors.push(`${file} : ${msg}`)
const lines = (s) => s.split('\n').length
const frontmatter = (s) => (s.startsWith('---\n') ? s.slice(4, s.indexOf('\n---', 4)) : null)

function walk(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

// CLAUDE.md : court, n'importe aucune règle.
const claude = readFileSync('CLAUDE.md', 'utf8')
if (/(^|\s)@\.claude\//.test(claude)) fail('CLAUDE.md', 'import @ de .claude/ interdit (chargement forcé)')
if (lines(claude) > BUDGET.claude) fail('CLAUDE.md', `${lines(claude)} lignes > ${BUDGET.claude}`)

// Règles : seule clé de frontmatter lue par Claude Code = paths.
for (const f of walk('.claude/rules').filter((f) => f.endsWith('.md'))) {
  const s = readFileSync(f, 'utf8')
  const fm = frontmatter(s)
  if (fm !== null) {
    for (const key of fm.match(/^[a-zA-Z_]+(?=:)/gm) ?? []) {
      if (key !== 'paths') fail(f, `clé de frontmatter « ${key} » ignorée (seule « paths » est lue)`)
    }
  }
  if (/(^|\s)@\.?[\w./-]+\.md/.test(s)) fail(f, 'import @ interdit dans une règle : renvoyer par chemin')
  if (lines(s) > BUDGET.rule) fail(f, `${lines(s)} lignes > ${BUDGET.rule}`)
}

// Knowledge : pas de frontmatter, budget.
for (const f of walk('.claude/knowledge').filter((f) => f.endsWith('.md'))) {
  const s = readFileSync(f, 'utf8')
  if (frontmatter(s) !== null) fail(f, 'frontmatter inutile dans knowledge/')
  if (lines(s) > BUDGET.knowledge) fail(f, `${lines(s)} lignes > ${BUDGET.knowledge}`)
}

// Skills : name = dossier, description quoi + quand, budget.
for (const dir of readdirSync('.claude/skills')) {
  const f = join('.claude/skills', dir, 'SKILL.md')
  if (!existsSync(f)) {
    fail(join('.claude/skills', dir), 'SKILL.md manquant')
    continue
  }
  const s = readFileSync(f, 'utf8')
  const fm = frontmatter(s) ?? ''
  if (!new RegExp(`^name: ${dir}$`, 'm').test(fm)) fail(f, `name doit valoir « ${dir} »`)
  if (!/^description: .{40,}/m.test(fm)) fail(f, 'description absente ou trop courte (quoi + quand)')
  if (lines(s) > BUDGET.skill) fail(f, `${lines(s)} lignes > ${BUDGET.skill}`)
}

// Liens vers des fichiers du dépôt et tiret cadratin.
const files = ['CLAUDE.md', 'README.md', ...walk('.claude'), ...walk('docs'), ...walk('scripts'), ...walk('src')]
  .filter((f) => /\.(md|mjs|js|json)$/.test(f))
const linkRe = /(?<![\w/@.-])((?:\.claude|docs|scripts|src|\.github)\/[\w./-]*\w)/g
for (const f of files) {
  const s = readFileSync(f, 'utf8')
  if (s.includes(String.fromCharCode(0x2014))) fail(f, 'tiret cadratin interdit')
  for (const [, ref] of s.matchAll(linkRe)) {
    if (!existsSync(ref)) fail(f, `lien mort : ${ref}`)
  }
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log('Instructions OK')
