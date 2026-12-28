// The animation channels are copied as-is. Only the display geometry is packed.
export function unpack(input){
 const end=input.indexOf(10),plan=JSON.parse(new TextDecoder().decode(input.subarray(0,end)))
 const raw=input.slice(end+1),dv=new DataView(raw.buffer)
 for(const [start,rows,kind] of plan){
   const cols=3,n=rows*cols
   const bytes=kind==='coord'?4:kind==='index'?2:1
   const packed=raw.slice(start,start+n*bytes)
   for(let j=0;j<cols;j++){
     let value=0
     for(let r=0;r<rows;r++){
       const idx=r+j*rows
       let delta=packed[idx]
       for(let b=1;b<bytes;b++)delta|=packed[idx+n*b]<<(b*8)
       value=(value+delta)|0
       const pixel=r*cols+j
       if(kind==='coord')dv.setFloat32(start+pixel*4,value/1e5,true)
       else if(kind==='normal')dv.setFloat32(start+pixel*4,((value<<24)>>24)/127,true)
       else if(kind==='index')dv.setUint16(start+pixel*2,value&65535,true)
       else raw[start+pixel]=value&255
     }
   }
 }
 return raw.buffer
}
export async function loadPair(loader,label){
 if(typeof DecompressionStream==='function'){
  try{
   const data=await fetch('./models/pair.bin')
   if(!data.ok)throw Error('Unable to load preview')
   let buf=new Uint8Array(await data.arrayBuffer())
   label.textContent='正在还原动作'
   if(buf[0]===31&&buf[1]===139){
     const decompressed=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
     buf=new Uint8Array(await new Response(decompressed).arrayBuffer())
   }
   return await loader.parseAsync(unpack(buf),'')
  }catch{label.textContent='切换到完整三维模型'}
 }
 return loader.loadAsync('./models/pair.glb',e=>{
   const pct=Math.min(99,Math.round(100*e.loaded/5168044))
   label.textContent='载入完整模型 '+pct+'%'
 })
}
