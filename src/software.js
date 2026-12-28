// Depth-buffered triangle rasterizer for browsers without WebGL 2.
// Uses the same animated GLB meshes, camera and vertex colors as the GPU path.
import {Matrix4,Matrix3} from 'three'
export function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:true})
 let width,height,frame,zbuf,buffer,dpr=1
 const vp=new Matrix4(),m=new Matrix4(),n=new Matrix3()
 const store=new WeakMap()
 const lut=Uint8Array.from({length:1024},(_,v)=>Math.min(255,Math.round(255*Math.pow(v/255,.4545))))
 function dims(w,h){
    const ratio=Math.min(dpr,Math.sqrt(920000/(w*h)))
    canvas.width=width=Math.round(w*ratio);canvas.height=height=Math.round(h*ratio)
    frame=ctx.createImageData(width,height);buffer=new Uint32Array(frame.data.buffer)
    zbuf=new Float32Array(width*height)
 }
 function model(mesh){
   if(!mesh.visible)return
   const {position:P,normal:N,color:C}=mesh.geometry.attributes
   const indices=mesh.geometry.index.array, pos=P.array, normal=N.array, color=C.array
   const count=P.count,ne=n.getNormalMatrix(mesh.matrixWorld).elements
   const ma=m.multiplyMatrices(vp,mesh.matrixWorld).elements
   let a=store.get(mesh)
   if(!a){a=new Float32Array(count*6);store.set(mesh,a)}
   for(let i=0,j=0,k=0;i<count;i++,j+=3,k+=6){
     const x=pos[j],y=pos[j+1],z=pos[j+2]
     const iz=1/(ma[3]*x+ma[7]*y+ma[11]*z+ma[15])
     a[k]=(.5+.5*(ma[0]*x+ma[4]*y+ma[8]*z+ma[12])*iz)*width
     a[k+1]=(.5-.5*(ma[1]*x+ma[5]*y+ma[9]*z+ma[13])*iz)*height
     a[k+2]=iz
     const u=normal[j],v=normal[j+1],w=normal[j+2]
     const nx=ne[0]*u+ne[3]*v+ne[6]*w,ny=ne[1]*u+ne[4]*v+ne[7]*w,nz=ne[2]*u+ne[5]*v+ne[8]*w
     const br=.32+.13*(ny+1)+.53*Math.max(0,-.46*nx+.7*ny+.53*nz)+.34*Math.max(0,.77*nx+.23*ny-.59*nz)
     a[k+3]=color[j]*br*1.03;a[k+4]=color[j+1]*br;a[k+5]=color[j+2]*br*.975
   }
   for(let f=0;f<indices.length;f+=3){
     const i=indices[f]*6,j=indices[f+1]*6,k=indices[f+2]*6
     const x=a[i],y=a[i+1],z=a[i+2],s=a[j+2],t=a[k+2]
     if(z<=0||s<=0||t<=0)continue
     const x1=a[j],y1=a[j+1],x2=a[k],y2=a[k+1]
     const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(width-1,Math.floor(Math.max(x,x1,x2)))
     const b=Math.max(0,Math.ceil(Math.min(y,y1,y2))),e=Math.min(height-1,Math.floor(Math.max(y,y1,y2)))
     if(l>r||b>e)continue
     const dx=x1-x,dy=y1-y,sx=x2-x,sy=y2-y,area=dx*sy-sx*dy
     if(Math.abs(area)<1e-7)continue
     const du=sy/area,dv=-dy/area,eu=-sx/area,ev=dx/area
     let u0=(l-x)*du+(b-y)*eu,v0=(l-x)*dv+(b-y)*ev
     for(let row=b;row<=e;row++,u0+=eu,v0+=ev){
       let u=u0,v=v0,offset=row*width+l
       for(let col=l;col<=r;col++,offset++,u+=du,v+=dv){
         const w=1-u-v
         if(w<-.00001||u<-.00001||v<-.00001)continue
         const depth=z*w+s*u+t*v
         if(depth<zbuf[offset])continue
         zbuf[offset]=depth
         const red=lut[(a[i+3]*w+a[j+3]*u+a[k+3]*v)|0]
         const green=lut[(a[i+4]*w+a[j+4]*u+a[k+4]*v)|0]
         const blue=lut[(a[i+5]*w+a[j+5]*u+a[k+5]*v)|0]
         buffer[offset]=0xff000000|(blue<<16)|(green<<8)|red
       }
     }
   }
 }
 function render(scene,cam){
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    zbuf.fill(0);buffer.fill(0)
    scene.traverseVisible(o=>{if(o.isMesh)model(o)})
    ctx.putImageData(frame,0,0)
 }
 return {render,setPixelRatio(v){dpr=v},setSize:dims}
}
