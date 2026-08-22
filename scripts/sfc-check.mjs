/**
 * Lightweight SFC sanity check.
 *
 * Parses and compiles the template + `<script setup>` of the given .vue files
 * with `vue/compiler-sfc`. This catches malformed templates, unbalanced tags
 * and broken `<script setup>` syntax without needing a full `vite build`
 * (which needs far more memory than a small sandbox has).
 *
 * Usage: node scripts/sfc-check.mjs <file.vue> [...]
 */
import { parse, compileTemplate, compileScript } from 'vue/compiler-sfc'
import fs from 'node:fs'

const files = process.argv.slice(2).filter(f => f.endsWith('.vue') && fs.existsSync(f))

let bad = 0
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8')
  const { descriptor, errors } = parse(src, { filename: f })

  if (errors.length) {
    console.log(`PARSE  ${f}`)
    for (const e of errors) console.log('       ', e.message ?? e)
    bad++
    continue
  }

  const isTs = descriptor.script?.lang === 'ts' || descriptor.scriptSetup?.lang === 'ts'

  if (descriptor.template) {
    const res = compileTemplate({
      source: descriptor.template.content,
      filename: f,
      id: f,
      compilerOptions: { expressionPlugins: isTs ? ['typescript'] : [] },
    })
    if (res.errors.length) {
      console.log(`TMPL   ${f}`)
      for (const e of res.errors) console.log('       ', e.message ?? e)
      bad++
    }
  }

  if (descriptor.scriptSetup || descriptor.script) {
    try {
      compileScript(descriptor, { id: f })
    } catch (e) {
      console.log(`SCRIPT ${f}`)
      console.log('       ', e.message)
      bad++
    }
  }
}

console.log(
  bad === 0
    ? `\nOK: all ${files.length} SFC(s) compile cleanly.`
    : `\nFAILED: ${bad} of ${files.length} file(s) had errors.`,
)
process.exit(bad ? 1 : 0)
