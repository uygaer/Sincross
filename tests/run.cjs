const {spawnSync}=require('node:child_process')
const {join}=require('node:path')
const suites=['simulation','training','handling','vault','loadout','fullscreen','rules','tactics','routes','crossings','waves','survival','death','impacts','arenas','lips','armory','renew','update126','update127','mp7-sprint','carry','lens-test','motion','footsteps','draw-audio','butterfly','weapon-actions','karambit','combat','distribution']
for(const name of suites){
 console.log('\nRunning '+name)
 const result=spawnSync(process.execPath,[join(__dirname,name+'.cjs')],{stdio:'inherit'})
 if(result.error)throw result.error
 if(result.status!==0)process.exit(result.status||1)
}
console.log('\nAll '+suites.length+' suites passed.')
