// Keep pair.glb intact for downloads. The small browser stream delta-codes
// positions to 0.01 mm, normals to 8 bits, and all other channels losslessly.
const fs=require('node:fs'), zlib=require('node:zlib'),path=require('node:path')
const dir=path.join(__dirname,'../docs/models')
const source=fs.readFileSync(path.join(dir,'pair.glb'))
const length=source.readUInt32LE(12),begin=20+length+8
const doc=JSON.parse(source.subarray(20,20+length))
const compressed=Buffer.from(source), plan=[]
for(const obj of doc.meshes){
 const {attributes,indices}=obj.primitives[0]
 const items=[[attributes.POSITION,3,'coord'],[attributes.NORMAL,3,'normal'],[attributes.COLOR_0,3,'color'],[indices,3,'index']]
 for(const [accessor,cols,kind] of items){
  const view=doc.bufferViews[doc.accessors[accessor].bufferView]
  const bytes=kind==='index'?2:kind==='color'?1:4
  const start=begin+view.byteOffset,n=view.byteLength/bytes,rows=n/cols
  if(!Number.isInteger(rows))throw Error('invalid length')
  plan.push([start,rows,kind])
  const next=kind==='index'?new Uint16Array(n):kind==='coord'?new Int32Array(n):new Uint8Array(n)
  for(let j=0;j<cols;j++){
    let prev=0
    for(let r=0;r<rows;r++){
      const off=start+(r*cols+j)*bytes
      const sample=kind==='index'?source.readUInt16LE(off):kind==='color'?source[off]:Math.round(source.readFloatLE(off)*(kind==='normal'?127:1e5))
      next[r+j*rows]=sample-prev;prev=sample
    }
  }
  compressed.fill(0,start,start+view.byteLength)
  for(let b=0;b<next.BYTES_PER_ELEMENT;b++)for(let i=0;i<n;i++){
    compressed[start+b*n+i]=(next[i]>>>(b*8))&255
  }
 }
}
const head=Buffer.from(JSON.stringify(plan)+'\n')
const packed=zlib.gzipSync(Buffer.concat([head,compressed]),{level:9})
fs.writeFileSync(path.join(dir,'pair.bin'),packed)
console.log(packed.length,'bytes',Math.round(packed.length/source.length*100)+'% of full model')
