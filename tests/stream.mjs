import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {unpack} from '../src/unpack.js'
const base=new URL('../docs/models/',import.meta.url)
const src=fs.readFileSync(new URL('pair.glb',base))
const packed=fs.readFileSync(new URL('pair.bin',base))
const out=Buffer.from(unpack(new Uint8Array(gunzipSync(packed))))
assert.equal(out.length,src.length)
const end=src.readUInt32LE(12)+20
const doc=JSON.parse(src.subarray(20,end))
let pos=0,norm=0
for(const mesh of doc.meshes){
 const {POSITION,NORMAL}=mesh.primitives[0].attributes
 for(const index of [POSITION,NORMAL]){
   const view=doc.bufferViews[doc.accessors[index].bufferView]
   const start=end+8+view.byteOffset
   for(let j=start;j<start+view.byteLength;j+=4){
     const change=Math.abs(src.readFloatLE(j)-out.readFloatLE(j))
     if(index===POSITION)pos=Math.max(pos,change)
     else norm=Math.max(norm,change)
   }
   src.copy(out,start,start,start+view.byteLength)
 }
}
assert.ok(pos<0.0000051&&norm<.004)
assert.ok(out.equals(src))
console.log('PASS · color, topology and animation are identical. Max coordinate difference', (pos*1000).toFixed(5),'mm')
