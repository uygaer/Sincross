const { spawnSync } = require('node:child_process')
const { join } = require('node:path')

const suites = ['simulation', 'training', 'handling', 'vault', 'crossings', 'routes', 'tactics', 'waves', 'survival', 'death']
for (const suite of suites) {
  console.log('\nRunning ' + suite)
  const result = spawnSync(process.execPath, [join(__dirname, suite + '.cjs')], { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status || 1)
}
console.log('\nAll ' + suites.length + ' suites passed.')

