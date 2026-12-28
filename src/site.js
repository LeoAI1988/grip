import data from '../docs/assets/case.json'
import template from '../docs/assets/templates.json'
import {$,$$,onAll,mountIcons,icon} from './ui.js'
import {gallery} from './gallery.js'
import {prompts} from './prompts.js'
import {trace} from './trace.js'
mountIcons()
const preview=gallery(data,(...args)=>openPrompt(...args))
const openPrompt=prompts(data,template,preview)
trace(data)
const menu=$('.menu'),nav=$('nav')
function setMenu(open){menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open);menu.innerHTML=icon(open?'close':'menu')}
menu.onclick=()=>setMenu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!menu.contains(e.target))setMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)})
const jumps=$$('nav a')
const blocks=jumps.map(a=>$(a.hash))
function monitor(){
 const mark=innerHeight*.32
 let idx=0;blocks.forEach((n,i)=>{if(n.getBoundingClientRect().top<=mark)idx=i})
 jumps.forEach((n,i)=>n.classList.toggle('on',idx===i&&$('#skill').getBoundingClientRect().top>mark))
}
addEventListener('scroll',monitor,{passive:true});monitor()
onAll('[data-close]',b=>b.closest('dialog').close())
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&(!e.target.matches(':hover')||e.offsetX<0||e.offsetY<0||e.offsetX>d.clientWidth||e.offsetY>d.clientHeight))d.close()}))
const movie=$('#movie'),video=$('#movie video')
$('#watch').onclick=()=>{window.rig?.pause();movie.showModal();video.play().catch(()=>{})}
movie.onclose=()=>video.pause()
let load
function startRig(){
 if(!load)load=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='./assets/viewer.js?v=2'
  s.onload=()=>window.initRig().then(resolve,reject);s.onerror=reject;document.head.append(s)
 }).catch(()=>{
  const hint=$('#loadState');hint.hidden=false
  hint.innerHTML='三维模型加载中断。<button class="gold" id="again">重新载入</button>'
  $('#again').onclick=()=>location.reload()
  $('#play').onclick=()=>$('#watch').click()
 })
 return load
}
if('IntersectionObserver' in window){
 const obs=new IntersectionObserver(all=>{if(all.some(a=>a.isIntersecting)){obs.disconnect();startRig()}},{rootMargin:'640px'})
 obs.observe($('#model'))
}else startRig()
$('#showMotion').onclick=async e=>{
 e.preventDefault()
 if(location.hash!=='#model')window.history.pushState(null,'','#model')
 $('#stage').scrollIntoView({block:'start'})
 const rig=await startRig()
 if(rig){rig.reset();rig.play(0)}else $('#watch').click()
}
$('[data-detail="1"] a').onclick=async()=>{const rig=await startRig();if(rig){rig.reset();rig.view('top')}}
