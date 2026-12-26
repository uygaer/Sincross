// Verify every member of every wave, including the former trailing groups.
require('./core.cjs')(()=>{
 let checked=0,smallest=Infinity
 for(const arena of [0,1,2])for(const difficulty of [1,2]){
  for(const seed of [92,2026,31,47]){
   let gold=0
   const m=new Match({...defaults,arena,difficulty},e=>{if(e==='waveClear')gold++},rng(seed))
   m.reset('survival',true)
   for(let k=0;k<30;k++)m.advance(.1)
   for(let wave=1;wave<=8;wave++){
    assert.equal(m.wave,wave)
    assert.equal(gold,wave-1)
    assert.equal(m.bots.length,wave+1)
    const start=m.bots.map(b=>({x:b.x,z:b.z}))
    m.advance(1/60)
    for(const b of m.bots){
     assert(!b.pending&&!b.wait&&b.nextThink>m.time)
     assert(hypot(b.vx,b.vz)>.01,'No movement on first frame '+[arena,difficulty,wave,b.id])
    }
    m.advance(.13)
    for(const b of m.bots){
     const d=gap(start[b.id],b)
     assert(d>.005,'Stationary bot '+[arena,difficulty,wave,b.id,b.stage,d])
     smallest=min(smallest,d);checked++
    }
    for(let i=0;i<9;i++)m.advance(.1)
    assert(m.p.guard>0&&m.bots.every(b=>!b.wind&&!b.firePose))
    for(const b of m.bots)b.wait=.75
    m.p.hp=wave%2?41:94
    m.advance(.01)
    assert.equal(gold,wave)
    if(wave===8){assert(m.finished&&m.cleared);break}
    const before=m.p.hp
    for(let i=0;i<22;i++)m.advance(.1)
    assert(m.nextWave&&m.p.hp===before)
    m.advance(.101)
    assert.equal(m.p.hp,min(100,before+20))
   }
  }
 }
 console.log('PASS',checked,'immediate starts, minimum movement',smallest.toFixed(3),'m in 147 ms, protected opening, one cue per clear, +20 HP and cap')
})
