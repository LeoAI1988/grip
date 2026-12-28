import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {$,$$,press,onAll,pad,icon,rangeProgress} from './ui.js'
import {software} from './software.js'
const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
const world=([x,y,z])=>vec(x/1000,z/1000,-y/1000)
const rad=deg=>deg*Math.PI/180
const configs={
 main:[4,11,1.52,.78,0,.216,-.045],
 side:[-20,13,1.56,.81,.03,.235,-.075],
 top:[1,76,1.55,.97,0,.165,-.064],
 arms:[1,29,.68,.5,0,.133,-.134],
 grip:[165,17,.282,.174,0,0,0]
}
const stems=['S_','D_'],colors=['#ff956f','#89d6fc']
const bones=[[25,0],[0,1,2,3,4],[0,5,6,7,8,9],[0,10,11,12,13,14],[0,15,16,17,18,19],[0,20,21,22,23,24]]
const warmth=0xffe4be
window.initRig=async function(){
 const canvas=$('#three'), stage=$('#stage'),host=$('#viewport'), over=$('#overlay'), c=over.getContext('2d')
 const msg=$('#loadState'),timeline=$('#timeline'),split=$('#apart'),rigged=$('#skeleton'),markers=$('#contacts')
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.001,30)
 const [anatomy,gltf]=await Promise.all([
   fetch('./models/motion.json').then(r=>r.json()),
   new GLTFLoader().loadAsync('./models/pair.glb',e=>{if(e.lengthComputable)msg.textContent='载入模型 '+Math.round(e.loaded*100/e.total)+'%'})
 ])
 scene.add(gltf.scene)
 const parts=gltf.scene.children,ref=Object.fromEntries(parts.map(m=>[m.name,m]))
 const meshes=stems.map(s=>ref[s+'hand'])
 for(const m of parts){m.castShadow=m.name!=='Desk';m.receiveShadow=true}
 const light=new THREE.DirectionalLight(0xffedda,2.1)
 light.position.set(-.55,1.18,.56);light.castShadow=true
 light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-.95,right:.95,top:.95,bottom:-.95,near:.16,far:3.2})
 light.shadow.normalBias=.00115;light.shadow.bias=-.00034;light.shadow.radius=3
 scene.add(light,new THREE.HemisphereLight(0xfff7eb,0xd2e0ed,1.54))
 const rim=new THREE.DirectionalLight(0xc6eaff,1.38);rim.position.set(.7,.55,-.72);scene.add(rim)
 const fill=new THREE.DirectionalLight(warmth,.58);fill.position.set(.9,.03,.85);scene.add(fill)
 let paint,native=false
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(context){
   paint=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true})
   paint.shadowMap.enabled=true
   paint.shadowMap.type=THREE.PCFSoftShadowMap
   paint.setClearColor(0,0)
   native=true
 }else paint=software(canvas)
 const mix=new THREE.AnimationMixer(gltf.scene)
 const clip=mix.clipAction(gltf.animations[0])
 clip.setLoop(THREE.LoopOnce,1);clip.clampWhenFinished=true;clip.play();clip.paused=true
 const ctl=new OrbitControls(cam,canvas)
 ctl.minDistance=.11;ctl.maxDistance=6;ctl.minPolarAngle=.06;ctl.maxPolarAngle=Math.PI*.588
 ctl.enablePan=false;ctl.rotateSpeed=.77;ctl.zoomSpeed=1.1;ctl.enableDamping=false
 let pct=1,key='main',w=0,h=0,ratio=1,playing=false,stamp=0,speed=1,task=0,laying=false,noted='',beforeSplit='main',previous=null
 const switchPanel=$('.switches')
 const v3=new THREE.Vector3()
 function place(p){
   const q=v3.copy(p).project(cam)
   return [(q.x+1)*w*.5,(1-q.y)*h*.5,q.z]
 }
 function line(points,stroke,width=2,dash=[]){
   const pp=points.map(place)
   if(pp.some(p=>p[2]>1||p[2]<-1))return
   c.strokeStyle=stroke;c.lineWidth=width;c.setLineDash(dash)
   c.beginPath();pp.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([])
 }
 function spot(p,color,r=4,border='#191918'){
   const [x,y,z]=place(p)
   if(z>1||z< -1)return
   c.fillStyle=color;c.strokeStyle=border;c.lineWidth=1.25;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke()
 }
 function tag(point,word,dir,dy){
   const [u,v,z]=place(point)
   if(z>1||z< -1||u<0||v<0||u>w||v>h)return
   const tw=c.measureText(word).width+16
   const x=Math.max(4,Math.min(w-tw-4,u+dir*(w<490?18:40)-(dir<0?tw:0))),y=Math.min(h-28,Math.max(5,v+dy))
   c.strokeStyle='#ffcd80';c.lineWidth=1.3;c.beginPath();c.moveTo(u,v);c.lineTo(x+tw/2,y+12);c.stroke()
   c.fillStyle='#161613ed';c.beginPath()
   if(c.roundRect)c.roundRect(x,y,tw,24,5);else c.rect(x,y,tw,24)
   c.fill();c.fillStyle='#ffcc80';c.fillText(word,x+8,y+16)
 }
 function convert(p,i){return world(p).applyMatrix4(meshes[i].matrixWorld)}
 function drawDiagram(){
   c.clearRect(0,0,w,h)
   if(!markers.checked&&!rigged.checked)return
   const idx=pct*48,a=anatomy.points[Math.floor(idx)],b=anatomy.points[Math.min(48,Math.ceil(idx))]
   const close=key==='grip'||key==='arms',legs=!split.checked&&key!=='grip'
   const arms=stems.map((s,i)=>a[i].map((p,j)=>world(p).lerp(world(b[i][j]),idx%1)))
   const hands=anatomy.hands.map((points,i)=>points.map(p=>convert(p,i)))
   c.lineCap='round';c.lineJoin='round';c.font=(w<490?'11':'12')+'px "Microsoft YaHei",sans-serif'
   if(rigged.checked){
    arms.forEach((points,i)=>{
     const color=colors[i]
     if(legs){
       for(const list of (key==='arms'?[[1,0]]:[[1,0,2,3,4],[3,6,5],[4,7,8]])){
         const pts=list.map(j=>points[j])
         line(pts,'#101312bf',5.4);line(pts,color,2.6)
         pts.forEach(p=>spot(p,color,4))
       }
       const arc=anatomy.points.map(s=>world(s[i][1]))
       line(arc,'#faf3d9ae',1.4,[4,5])
     }
     if(close){
       const size=key==='grip'?2:1.6
       for(const list of bones){
         const pts=list.map(j=>hands[i][j])
         line(pts,'#1c171692',size+1.8);line(pts,color,size)
         for(const pt of pts)spot(pt,color,size+.85)
       }
     }
    })
   }
   if(markers.checked){
     if(!split.checked&&key!=='grip'){
       for(const [i,x] of [-.116,.116].entries()){
        const e=vec(x,0,0)
        spot(e,'#ffd37c',5)
        tag(e,(i?'父亲':'儿子')+'右肘',place(e)[0]>w/2?1:-1,13)
       }
     }
     for(let i=0;i<(split.checked?2:1);i++){
       for(const pt of anatomy.contacts)spot(convert(pt,i),'#ffe181',key==='grip'?3.8:2.3,'#66491e')
     }
     if(pct>=.999&&!split.checked){
       const pt=convert(anatomy.touch,1)
       spot(pt,'#ffe89b',5);tag(pt,'手背触桌',1,-50)
     }
   }
 }
 function target(){
   if(key!=='grip')return vec(...configs[key].slice(4))
   const a=rad(pct*anatomy.ang)
   return vec(0,.042+.283*Math.cos(a)+.007*Math.sin(a),-.283*Math.sin(a)+.007*Math.cos(a))
 }
 function fit(orient=true){
    if(!w||!h)return
    const [az,el,width,height]=configs[key]
    const gaze=target(),v=orient?vec(Math.cos(rad(el))*Math.sin(rad(az)),Math.sin(rad(el)),Math.cos(rad(el))*Math.cos(rad(az))):cam.position.clone().sub(ctl.target).normalize()
    const dist=Math.max(width/cam.aspect,height)*(split.checked?1.48:1)/(2*Math.tan(rad(cam.fov)/2))
    ctl.target.copy(gaze);cam.position.copy(gaze).addScaledVector(v,dist)
    ctl.update()
 }
 function advance(){
    // Reset before mix.update: Three caches unchanged position tracks.
    for(let i=0;i<2;i++){const hand=meshes[i];hand.position.x=0}
    clip.time=pct*4;mix.update(0)
    if(split.checked){meshes[0].position.x=-.083;meshes[1].position.x=.083}
    if(key==='grip'){
      const t=target();cam.position.add(t.clone().sub(ctl.target));ctl.target.copy(t);ctl.update()
    }
    scene.updateMatrixWorld(true)
 }
 function visibility(){
   for(const m of parts)m.visible=key==='grip'?(m.name.endsWith('_hand')||(m.name==='Desk'&&!split.checked)):key==='arms'?(m.name.endsWith('_hand')||m.name==='Desk'):true
 }
 function paintOnce(){
   if(laying||!w||!h)return
   cam.updateMatrixWorld();paint.render(scene,cam);drawDiagram()
 }
 function syncView(){
   const b=host.getBoundingClientRect()
   if(!(b.width&&b.height))return
   w=Math.round(b.width);h=Math.round(b.height);ratio=Math.min(window.devicePixelRatio||1,2)
   cam.aspect=w/h;cam.updateProjectionMatrix()
   over.width=Math.round(w*ratio);over.height=Math.round(h*ratio)
   c.setTransform(ratio,0,0,ratio,0,0)
   paint.setPixelRatio(ratio);paint.setSize(w,h,false)
   laying=true;fit(false);laying=false;paintOnce()
 }
 function view(which){
   if(which!=='grip')split.checked=false
   key=which;visibility()
   press('[data-view]',$('[data-view="'+key+'"]'))
   laying=true;advance();fit(true);laying=false
   info();paintOnce()
 }
 function info(){
    timeline.value=Math.round(pct*480)
    rangeProgress(timeline)
    const index=Math.round(pct*48),row=anatomy.values[Math.round(pct*180)]
    $('#frameNo').textContent=pad(index+1)+' / 49'
    $('#angle').textContent=(pct*anatomy.ang).toFixed(1)+'°'
    $('#clearance').textContent=row[4]===0?'0 mm':(row[4]<.05?'< 0.1':row[4].toFixed(1))+' mm'
    const delta=Math.round(anatomy.points[0][1][2][2]-anatomy.points[index][1][2][2])
    $('#shoulder').textContent=(delta?'↓ '+delta:'0')+' mm'
    const phase=pct<.12?0:pct<.72?1:pct<.999?2:3
    if(previous!==phase){
      const tips=[
       ['开局，先握紧','两只右手从虎口合拢，四指绕到对方手背。肘尖压在桌面上，前臂在两人之间立起。'],
       ['握点沿弧线下落','握紧的双手一起转。儿子肩膀前送，父亲的右肩顺着右臂走，胸口和头颈跟着它转。'],
       ['靠近桌面，还没分开','从桌面向上看，肘尖依旧在原处。父亲的右臂沿桌面伸向深处，指尖还包着儿子的手。'],
       ['手背刚好触桌','儿子的手掌在上。父亲的手指从下方弯回来，手背贴桌，远侧右肩低于近处左肩。']
      ]
      $('#moveName').textContent=tips[phase][0];$('#moveTip').textContent=tips[phase][1];previous=phase
    }
    const text=split.checked?'这里将双手横向分开以观察手型。比赛中两手始终相握，数值按原姿态计算。':
    (markers.checked?'金色小点表示两手的 16 对接触位置。'+(key==='grip'?'转动模型，可看到掌内被挡住的点。':'两个肘尖始终贴桌，终点另标手背。'):
    (rigged.checked?'实线连接关节。'+(key==='grip'?'近景能看到各指如何弯回手背。':'虚线表示手腕走过的弧线。'):
    '数值来自这套模型。转角以起始为零，沿两肘连线转动。'))
    if(text!==noted){$('#modelNote').textContent=text;noted=text}
 }
 function seek(p){
   pct=Math.max(0,Math.min(p,1))
   laying=true;advance();laying=false;paintOnce();info()
 }
 function pause(){
   if(task)cancelAnimationFrame(task)
   task=0;playing=false
   $('#play').innerHTML=icon('play');$('#play').setAttribute('aria-label',pct===1?'重新播放动作':'播放动作')
 }
 function tick(now){
   if(!playing)return
   const dt=Math.max(0,Math.min(.16,(now-stamp)/1000));stamp=now
   seek(pct+dt*speed/4)
   if(pct===1)pause()
   else task=requestAnimationFrame(tick)
 }
 function play(pos){
   pause()
   if(pos!==undefined)seek(pos);else if(pct>=.999)seek(0)
   $('#play').innerHTML=icon('pause');$('#play').setAttribute('aria-label','暂停动作')
   stamp=performance.now();playing=true;task=requestAnimationFrame(tick)
 }
 function reset(){
   pause();rigged.checked=markers.checked=split.checked=false;view('main');seek(1)
 }
 function zoom(scale){
   cam.position.sub(ctl.target).multiplyScalar(1/scale).add(ctl.target);ctl.update()
 }
 function rotate(dx,dy){
   const s=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target))
   s.theta+=dx;s.phi=THREE.MathUtils.clamp(s.phi+dy,ctl.minPolarAngle,ctl.maxPolarAngle)
   cam.position.setFromSpherical(s).add(ctl.target);ctl.update()
 }
 function enlarge(){
   const on=stage.classList.toggle('enlarged')
   if(on)stage.append(switchPanel)
   else $('#modelNote').before(switchPanel)
   $('#stageSize').innerHTML=icon(on?'reduce':'expand')
   const desc=on?'收起三维视图':'放大三维视图'
   $('#stageSize').setAttribute('aria-label',desc);$('#stageSize').title=desc
   requestAnimationFrame(syncView)
 }
 $('#stageSize').onclick=enlarge
 $('#resetView').onclick=()=>{split.checked=false;view('main')}
 $('#play').onclick=()=>playing?pause():play()
 $('#speed').onclick=()=>{
    const options=[1,.5,.25,1.5];speed=options[(options.indexOf(speed)+1)%options.length]
    $('#speed').textContent=speed+'×'
 }
 timeline.oninput=()=>{pause();seek(Number(timeline.value)/480)}
 onAll('[data-view]',b=>view(b.dataset.view))
 onAll('[data-t]',b=>{pause();seek(+b.dataset.t)})
 onAll('[data-zoom]',b=>zoom(+b.dataset.zoom))
 for(const n of [rigged,markers])n.onchange=()=>{info();drawDiagram()}
 split.onchange=()=>{
    pause()
    if(split.checked){beforeSplit=key;view('grip')}
    else view(beforeSplit)
 }
 ctl.addEventListener('change',()=>{if(!laying&&!playing)paintOnce()})
 ctl.addEventListener('start',()=>{$('#dragHint').hidden=true})
 canvas.onkeydown=e=>{
   const actions={ArrowLeft:()=>rotate(-.13,0),ArrowRight:()=>rotate(.13,0),ArrowUp:()=>rotate(0,-.12),ArrowDown:()=>rotate(0,.12),'+':()=>zoom(1.2),'=':()=>zoom(1.2),'-':()=>zoom(.833),' ':()=>playing?pause():play()}
   if(actions[e.key]){e.preventDefault();e.stopPropagation();actions[e.key]()}
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('enlarged'))enlarge()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 new ResizeObserver(syncView).observe(host)
 canvas.addEventListener('webglcontextlost',e=>{pause();msg.textContent='正在恢复三维视图…';msg.hidden=false;e.preventDefault()})
 canvas.addEventListener('webglcontextrestored',()=>{syncView();msg.hidden=true})
 ctl.target.copy(target());cam.position.copy(ctl.target).add(vec(.11,.32,1.8));ctl.update()
 syncView();view('main');seek(1)
 msg.hidden=true;$('.wait-still').hidden=true
 canvas.dataset.renderer=native?'WebGL':'CPU'
 window.rig={pause,view,play,reset}
 return window.rig
}
