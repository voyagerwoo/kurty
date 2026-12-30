// Run node build.mjs on macOS after changing the template, artwork, CSS or scripts.
import { readFileSync, writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const file = name => fileURLToPath(new URL(name, import.meta.url))
const read = name => readFileSync(file(name), 'utf8')
const dir = mkdtempSync(tmpdir() + '/kurty-')
const jpg = dir + '/cover.jpg'
execFileSync('sips', ['-s','format','jpeg','-s','formatOptions','86',file('voyage.png'),'--out',jpg])
const cover = readFileSync(jpg).toString('base64')
unlinkSync(jpg)
rmdirSync(dir)

const css = read('style.css').replaceAll('url(voyage.png)', 'var(--cover)')
const scripts = ['stories.js','app.js'].map(name => '<script>\n'+read(name)+'\n</script>').join('\n')
const html = read('template.html')
  .replace('<link rel="stylesheet" href="style.css">', () =>
    '<!-- Generated with build.mjs from template.html -->\n<style>\n'+css+
    '\n:root{--cover:url("data:image/jpeg;base64,'+cover+'")}\n</style>')
  .replace(/<script defer src="(stories|app)\.js"><\/script>/g,'')
  .replace('</body>', () => scripts+'\n</body>')
writeFileSync(file('index.html'), html)
