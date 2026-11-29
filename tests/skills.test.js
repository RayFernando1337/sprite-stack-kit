// Keeps the skills in .agents/skills cheap to load and easy to find. Each rule here was a
// finding in a review against Anthropic's skill guidance, so it is enforced in code rather
// than remembered. The numbers are this kit's budgets, set below the spec's hard limits.

import { test, expect } from 'bun:test'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dir, '..', '.agents', 'skills')
const DESCRIPTION_MOST = 400 // characters. The spec allows 1,024; every description loads in every session
const DESCRIPTIONS_MOST = 3000 // all descriptions together
const SKILL_LINES_MOST = 200 // the spec's ceiling is 500; past 200, split into reference files
const CONTENTS_AFTER = 100 // a reference file longer than this lists its sections near the top

// A file named in backticks must be found beside the file that names it, or in one of these.
const KIT = resolve(ROOT, '..', '..')
const LOOK_IN = ['', 'scripts', 'scripts/lib', 'docs', 'docs/images', 'examples/starter', 'examples/starter/src', 'examples/worldfight/src']
// Files a skill tells the agent to make, or that only exist after a download. Nothing to find.
const MADE_LATER = new Set([
  'GAME.md', // written by the new-game playbook into each new game
  'boat.js', // the example name for a new model file
  'combat.js', // where combat code goes in a new game
  'fx.js', // where effects code goes in a new game
  'post.js', // where the last pass over each frame goes
  'tutorial.js', // where a tutorial's page code goes
  'share-metadata.json', // in reference/, after bun run fetch-reference
])

// The evals compare a run with the skills against one with .agents deleted. That run has no
// skills to lint, and its test suite must still pass, so every test here waits for the folder.
const present = existsSync(ROOT)
const skills = present ? readdirSync(ROOT).filter((name) => statSync(join(ROOT, name)).isDirectory()) : []
const check = test.skipIf(!present)

function files(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.md') ? [path] : []
  })
}

// Parsed as YAML, the way an agent's harness reads it, so a value it would reject fails here.
// \r?\n: a Windows checkout may turn line endings into CRLF.
function frontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  if (!match) return { error: 'no frontmatter between --- lines' }
  // Bun.YAML came in Bun 1.2.21 and the kit runs on Bun 1.0 or later, so older Bun reads the
  // fields line by line instead, which checks less but never fails a good file.
  if (!Bun.YAML) return Object.fromEntries(match[1].split(/\r?\n/).filter((line) => line.indexOf(':') > 0).map((line) => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim().replace(/^"(.*)"$/, '$1')]))
  try {
    const fields = Bun.YAML.parse(match[1])
    return fields && typeof fields === 'object' ? fields : { error: 'frontmatter is not a set of fields' }
  } catch (error) {
    return { error: `frontmatter is not valid YAML: ${error.message}` }
  }
}

const all = skills.map((name) => {
  const path = join(ROOT, name, 'SKILL.md')
  const text = existsSync(path) ? readFileSync(path, 'utf8') : ''
  return { name, path, text, fields: frontmatter(text) }
})
const playbooks = present ? readdirSync(join(ROOT, 'sprite-stack-game', 'playbooks')).map((file) => file.replace(/\.md$/, '')) : []

check('every skill folder has a SKILL.md whose name matches the folder', () => {
  for (const skill of all) {
    expect(skill.text.length, `${skill.name} has no SKILL.md`).toBeGreaterThan(0)
    expect(skill.fields.error, `${skill.name}: ${skill.fields.error}`).toBeUndefined()
    expect(skill.fields.name, `${skill.name}: name in the frontmatter`).toBe(skill.name)
    expect(skill.fields.license, `${skill.name}: license`).toBeTruthy()
  }
})

check(`each description says when to use the skill, in at most ${DESCRIPTION_MOST} characters`, () => {
  for (const { name, fields } of all) {
    const description = fields.description ?? ''
    expect(description.length, `${name}: description is empty`).toBeGreaterThan(0)
    expect(description.length, `${name}: description is ${description.length} characters`).toBeLessThanOrEqual(DESCRIPTION_MOST)
    expect(/Use (when|for|before)/.test(description), `${name}: description has no "Use when" clause`).toBe(true)
    expect(/[<>]/.test(description), `${name}: description has an angle bracket`).toBe(false)
  }
})

check(`all descriptions together stay under ${DESCRIPTIONS_MOST} characters`, () => {
  const total = all.reduce((sum, { fields }) => sum + (fields.description ?? '').length, 0)
  expect(total, `descriptions total ${total} characters`).toBeLessThanOrEqual(DESCRIPTIONS_MOST)
})

check(`each SKILL.md is at most ${SKILL_LINES_MOST} lines`, () => {
  for (const { name, text } of all) {
    const lines = text.split('\n').length
    expect(lines, `${name}/SKILL.md is ${lines} lines`).toBeLessThanOrEqual(SKILL_LINES_MOST)
  }
})

check(`reference files longer than ${CONTENTS_AFTER} lines list their contents near the top`, () => {
  for (const path of files(ROOT)) {
    if (path.endsWith('SKILL.md')) continue
    const lines = readFileSync(path, 'utf8').split('\n')
    if (lines.length <= CONTENTS_AFTER) continue
    expect(lines.slice(0, 6).some((line) => line.startsWith('Contents:')), `${path} has no Contents line`).toBe(true)
  }
})

check('skills name other skills and files that exist, without a hardcoded install path', () => {
  for (const path of files(ROOT)) {
    const text = readFileSync(path, 'utf8')
    expect(text.includes('.agents/skills'), `${path} hardcodes .agents/skills, which moves when the skills are installed`).toBe(false)
    for (const [, name] of text.matchAll(/`([a-z0-9-]+)` skill/g)) {
      expect(skills.includes(name), `${path} calls ${name} a skill, and there is no skill by that name`).toBe(true)
    }
    // Anywhere else, a hyphenated name in backticks is a skill or a playbook.
    for (const [, name] of text.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g)) {
      expect(skills.includes(name) || playbooks.includes(name), `${path} names a skill or playbook that does not exist: ${name}`).toBe(true)
    }
    // The first column of a Skill or Playbook table names one, hyphen or not.
    let column = null
    for (const line of text.split(/\r?\n/)) {
      if (!line.startsWith('|')) { column = null; continue }
      const first = line.split('|')[1].trim()
      if (column === null) { column = first === 'Skill' ? skills : first === 'Playbook' ? playbooks : []; continue }
      const name = first.match(/^`([^`]+)`$/)?.[1]
      if (column.length && name) expect(column.includes(name), `${path} lists ${name}, which does not exist`).toBe(true)
    }
    for (const [, target] of text.matchAll(/\]\(([^)#:]+\.md)\)/g)) {
      expect(existsSync(resolve(dirname(path), target)), `${path} links to a missing file: ${target}`).toBe(true)
    }
    // Resolved from the file that names it, so a path one folder too shallow fails.
    for (const [target] of text.matchAll(/(?:\.\.\/)+[a-z0-9-]+\/SKILL\.md/g)) {
      expect(existsSync(resolve(dirname(path), target)), `${path} points at ${target}, which is not there from this file`).toBe(true)
    }
    for (const [, name] of text.matchAll(/`([\w./-]+\.(?:md|mjs|js|json|png|html))`/g)) {
      if (MADE_LATER.has(name)) continue
      const found = [dirname(path), ...LOOK_IN.map((dir) => join(KIT, dir))].some((dir) => existsSync(resolve(dir, name)))
      expect(found, `${path} names a file that is not there: ${name}`).toBe(true)
    }
  }
})
