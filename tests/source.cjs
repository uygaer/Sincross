// Test-only loader: source modules are authoritative. Omitted asset data may
// be read in memory from the already published playable artifact, never exported.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.join(__dirname,'..')
const files=['src/geometry.js', 'src/shaders.js', 'src/arena.js', 'src/landscape.js', 'src/aretias.js', 'src/dock.js', 'src/boztepe.js', 'src/models.js', 'src/armory-data.js', 'src/armory.js', 'src/loadout-data.js', 'src/karambit-data.js', 'src/loadout.js', 'src/combat-data.js', 'src/combat.js', 'src/tactical-data.js', 'src/tactical.js', 'src/motion.js', 'src/render.js', 'src/modes.js', 'src/tactics.js', 'src/simulation.js', 'src/death.js', 'src/steps-data.js', 'src/footsteps.js', 'src/scenes-data.js', 'src/weapon-data.js', 'src/scenes.js', 'src/sound.js', 'src/controls.js', 'src/i18n.js', 'src/interface.js', 'src/keyboard.js', 'src/main.js']
const disk=f=>fs.readFileSync(path.join(root,f),'utf8')
let packed
function artifact(){
 for(const name of ['Sincross-v1.3.html','index.html','docs/index.html']){
  if(!fs.existsSync(path.join(root,name)))continue
  const html=disk(name)
  if(!/<script src=/.test(html)&&html.includes('<script>'))return html
 }
 throw Error('Playable v1.3 HTML required: place Sincross-v1.3.html in the repository root, or run python build.py with full source.')
}
function read(f){
 if(fs.existsSync(path.join(root,f)))return disk(f)
 assert(files.includes(f)&&f.endsWith('-data.js'),'Missing source: '+f)
 if(!packed){
  packed=Array.from(artifact().matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
  assert.equal(packed.length,files.length,'Unexpected artifact script layout')
 }
 const code=packed[files.indexOf(f)]
 assert(code.includes({'src/armory-data.js': 'const armory=', 'src/loadout-data.js': 'const loadout=', 'src/karambit-data.js': 'const karambitData=', 'src/combat-data.js': 'const combatData=', 'src/tactical-data.js': 'const tacticalData=', 'src/steps-data.js': 'const movementPCM=', 'src/scenes-data.js': 'const cuePCM=', 'src/weapon-data.js': 'const weaponPCM='}[f]),'Unexpected asset module: '+f)
 return code
}
module.exports={read,files,artifact}
