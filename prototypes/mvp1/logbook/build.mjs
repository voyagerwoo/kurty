// Run node build.mjs on macOS after changing the template, artwork, CSS or scripts.
import { readFileSync, writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const file = name => fileURLToPath(new URL(name, import.meta.url))
const read = name => readFileSync(file(name), 'utf8')
const dir = mkdtempSync(tmpdir() + '/kurty-')
const jpg = dir + '/cover.jpg'
execFileSync('sips', ['-s','format','jpeg','-s','formatOptions','86',file('harbor.png'),'--out',jpg])
const cover = readFileSync(jpg).toString('base64')
unlinkSync(jpg)
rmdirSync(dir)

const css = read("style.css")
const scripts = ['stories.js','app.js','ink.js'].map(name => '<script>\n'+read(name)+'\n</script>').join('\n')
const html = read('template.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>'+css+'</style>')
  .replace('src="harbor.png"', 'src="data:image/jpeg;base64,'+cover+'"')
  .replace(/<script defer src="(stories|app|ink)\.js"><\/script>/g,'')
  .replace('</body>', () => scripts+'\n</body>')
writeFileSync(file('index.html'), html)
