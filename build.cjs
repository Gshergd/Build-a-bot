const fs=require('node:fs')
const list=fs.readdirSync('packages').filter(n=>n.endsWith('.js')).sort()
fs.writeFileSync('dist/packages/index.js','const catalog = [\n'+list.map(n=>fs.readFileSync('packages/'+n,'utf8')).join(',\n')+'\n]')
