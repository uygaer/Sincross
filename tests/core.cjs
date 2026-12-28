// Same browser script order, limited to the modules used by the headless tests.
const fs = require('node:fs')
const path = require('node:path')
const modules = ['geometry', 'arena', 'landscape', 'aretias', 'dock', 'boztepe', 'models', 'modes', 'tactics', 'simulation', 'death', 'controls']
const source = modules.map(name =>
  fs.readFileSync(path.join(__dirname, '..', 'src', name + '.js'), 'utf8')
).join('\n')
module.exports = check => new Function('assert', source + '\n(' + check.toString() + ')()')(
  require('node:assert/strict')
)

