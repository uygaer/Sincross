// Load the same ordered browser sources up to, but excluding, the DOM bindings.
const {read,files}=require('./source.cjs')
const source=files.slice(0,files.indexOf('src/interface.js')).map(read).join('\n')
module.exports=body=>new Function('assert',source+'\n('+body.toString()+')()')(require('node:assert/strict'))
