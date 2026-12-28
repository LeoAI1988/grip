import {$,$$,press,onAll,icon,pad,modelText} from './ui.js'
export function gallery({photos},openPrompt){
 const light=$('#light'),stage=$('#lightStage'),pic=$('#lightImg')
 const detail=key=>['back','desk','shoulders','overhead'].includes(key)?'./preview/'+key+'.webp':'./media/'+key+'.png'
 const compare=$('#compare'),wipe=$('#wipe'),left=$('#leftShot'),right=$('#rightShot')
 const thumb=p=>'./preview/'+p.file.replace(/\.[^.]+$/,'')
 const name=p=>p.phase==='pin'?'获胜':'起始'
 const alt=p=>`${name(p)} · ${p.key}。${p.desc}`
 let active=1,large=null,macro=false,fromShelf=false,requestNo=0
 function choose(n,scroll=true){
   active=(n+6)%7+1
   const p=photos[active-1],tile=$('#frame'+active)
   press('.frame-btn',tile)
   $('#index').textContent=pad(active)
   const next=thumb(p)+'.webp'
   if(!$('#hero').src.endsWith(next.slice(1))){
     $('#hero').src=thumb(p)+'-sm.webp'
     const fresh=new Image()
     fresh.onload=()=>{if(active===n||active===p.id)$('#hero').src=next}
     fresh.src=next
   }
   $('#hero').alt=alt(p)
   $('#hero').classList.remove('reveal')
   requestAnimationFrame(()=>$('#hero').classList.add('reveal'))
   $('#key').textContent=p.key;$('#caption').textContent=p.desc
   $('#phase').textContent=name(p);$('.badge').classList.toggle('opening',p.phase==='opening')
   $('#modelName').textContent=p.model
   $('#resolution').textContent=`${p.w} × ${p.h}`
   $('#downloadPhoto').href='./images/'+p.file
   if(scroll){
    const rail=$('#frames')
    if(rail.scrollWidth>rail.clientWidth+5){
     const t=tile.getBoundingClientRect(),r=rail.getBoundingClientRect()
     if(t.left<r.left+5||t.right>r.right-5)rail.scrollBy({left:t.left-r.left+(t.width-r.width)/2,behavior:'smooth'})
    }
   }
 }
 $('#frames').innerHTML=photos.map(p=>`<button class="frame-btn" id="frame${p.id}" aria-label="分镜 ${p.id}，${name(p)}，${p.model}" title="${p.model} · ${p.key}"><span class="crop"><img alt="" src="${thumb(p)}-sm.webp"></span><span class="tag"><span class="mono">${pad(p.id)}</span>${name(p)}</span></button>`).join('')
 onAll('.frame-btn',b=>choose(+b.id.slice(5)))
 choose(1,false)
 function resizeLight(){
   if(!light.open)return
   const aspect=large?large.w/large.h:(pic.naturalWidth&&pic.naturalHeight?pic.naturalWidth/pic.naturalHeight:16/9)
   const width=Math.min(light.clientWidth,Math.min(.76*innerHeight,innerHeight-145)*aspect)
   stage.style.width=width+'px';stage.style.height=width/aspect+'px'
   stage.classList.toggle('macro',macro)
   stage.classList.toggle('static',!large)
   $('#fullHand span').textContent=macro?'看全图':'看握点'
   if(macro&&large){
    const [cx,cy,w]=large.focus
    const offset=t=>Math.min(1-w,Math.max(0,t-w/2))
    pic.style.transform=`scale(${1/w}) translate(${-offset(cx)*100}%,${-offset(cy)*100}%)`
   }else pic.style.transform=''
 }
 function preview(source,zoom=false,shelf=false){
   large=typeof source==='number'?photos[source-1]:null
   macro=Boolean(large&&zoom);fromShelf=shelf
   const desc=large?`${pad(large.id)} · ${name(large)} · ${large.model}`:modelText[source]
   $('#lightTitle').textContent=desc
   $('#fullHand').hidden=!large
   for(const a of $$('#light [data-step]'))a.hidden=!large
   pic.alt=large?alt(large):desc
   $('#lightCaption').textContent=large?large.desc:({ready:'按第五组同一工程补做。用于新任务的开局参考。',middle:'按第五组同一工程补做，供观察过渡姿态。',win:'第五组生成实际使用的动作参考。',grip:'第四组生成实际使用的手部结构参考。',cast:'人物参考，从左至右是儿子、旁观者和父亲。','identity-start':'第二组使用的人物与场景参考，未计入七张入选图。'}[source]||'第五组模型的辅助机位，供观察空间关系。')
   const url=large?'./images/'+large.file:detail(source)
   // Open immediately at screen resolution. Upgrade only if this is still the selected photo.
   const serial=++requestNo
   const mid=large?thumb(large)+'.webp':'./preview/'+source+'.webp'
   pic.src=mid
   $('#downloadLight').href=url
   if(url!==mid){
     const hd=new Image()
     hd.onload=()=>{if(serial===requestNo&&light.open)pic.src=url}
     hd.src=url
   }
   if(!light.open)light.showModal()
   resizeLight()
 }
 pic.onload=resizeLight;addEventListener('resize',resizeLight)
 function shift(step){
   if(light.open){
     if(!large)return
     const dest=(large.id+step+6)%7+1
     if(fromShelf)choose(dest)
     preview(dest,macro,fromShelf)
   }else choose(active+step)
 }
 onAll('[data-step]',b=>shift(+b.dataset.step))
 onAll('[data-large]',b=>preview(b.dataset.large))
 onAll('[data-photo]',b=>preview(+b.dataset.photo))
 onAll('#magnify,#zoomhand,#expand',b=>preview(active,b.id==='zoomhand',true))
 onAll('#lightStage,#fullHand',()=>{if(large){macro=!macro;resizeLight()}})
 $('#showOriginal').onclick=()=>openPrompt('history',active)
 document.addEventListener('keydown',e=>{
   if(!['ArrowRight','ArrowLeft'].includes(e.key)||e.ctrlKey||e.altKey||e.metaKey)return
   if(!light.open&&($('dialog[open]')||$('input:focus,textarea:focus,select:focus,canvas:focus')||$('#gallery').getBoundingClientRect().bottom<innerHeight*.4))return
   if(!light.open&&!e.target.matches('body,.frame-btn,#magnify,[data-step]'))return
   e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)
   if(e.target.matches('.frame-btn'))$('#frame'+active).focus({preventScroll:true})
 })
 for(const el of [stage,$('#magnify')]){
   let x,y,blocked=false
   el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;blocked=false},{passive:true})
   el.addEventListener('touchend',e=>{
     const t=e.changedTouches[0],dx=t.clientX-x
     if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(t.clientY-y)*1.4){
      shift(dx>0?-1:1);blocked=true;setTimeout(()=>blocked=false,400)
     }
   },{passive:true})
   el.addEventListener('click',e=>{if(blocked){e.stopImmediatePropagation();e.preventDefault()}},true)
 }
 let compareMode='pair'
 function setOptions(mode){
   compareMode=mode
   press('[data-compare]',$('[data-compare="'+mode+'"]'))
   const options=mode==='pair'?[[5,6,7],[1,2,3,4]]:mode==='from3d'?[['win'],[1,7]]:[[4],[2,3]]
   options.forEach((ids,idx)=>{
      const list=idx?right:left
      list.replaceChildren()
      for(const id of ids){
        if(id==='win'){list.add(new Option('第五组 · 三维底图',id));continue}
        const p=photos[id-1]
        list.add(new Option(pad(p.id)+' '+name(p)+' · '+p.model,p.id))
      }
      list.disabled=ids.length===1
   })
   if(mode==='pair'){left.value=7;right.value=1}
   $('#wipe input').value=50;split(50);drawPair()
 }
 function drawPair(){
   const a=photos[left.value-1],b=photos[right.value-1],from3d=compareMode==='from3d'
   $('#startImage').src=from3d?'./preview/win.webp':thumb(a)+'.webp'
   $('#startImage').alt=from3d?'获胜三维底图':alt(a)
   $('#endImage').src=thumb(b)+'.webp';$('#endImage').alt=alt(b)
   const tip=compareMode==='fix'?'第四组都以 04 为底图，另附一张双手与两肘的结构图。注意机位和肘尖的变化。':
    from3d?(b.id===1?'第五组从三维全景换成故事里的人物。对照父亲的肩和两条前臂，留意窗格和肘尖的变化。':'同一张获胜分镜交给即梦，手重新立了起来。这张被选作起始。'):
    (a.group===b.group?'这两张都来自第'+a.group+'组，使用了相同的参考图和提示词。':'两张图的输入条件不同，适合比较动作。')
   $('#compareInfo').textContent=(wipe.classList.contains('beside')?'并排看两张图。':'拖动分隔线观察。')+tip
 }
 onAll('[data-compare]',b=>setOptions(b.dataset.compare))
 $('#seeTransformation').onclick=()=>{setOptions('from3d');compare.showModal()}

 function split(v){wipe.style.setProperty('--split',v+'%')}
 left.onchange=right.onchange=drawPair
 $('#wipe input').oninput=e=>split(e.target.value)
 $('#layout').onclick=()=>{const beside=wipe.classList.toggle('beside');$('#layout span').textContent=beside?'滑动看':'并排看';drawPair()}
 onAll('.compare-btn',b=>{
   setOptions('pair')
   const picked=photos[active-1]
   const preferred=b.closest('.step-body')?1:active
   const pair=preferred===1||preferred===7?[7,1]:preferred===4||preferred===6?[6,4]:picked.phase==='pin'?[7,preferred]:[preferred,1]
   left.value=pair[0];right.value=pair[1]
   $('#wipe input').value=50;split(50);drawPair();compare.showModal()
 })
 return preview
}
