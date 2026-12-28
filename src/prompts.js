import {$,$$,onAll,press,pad,icon,blob,copy,modelText} from './ui.js'
export function prompts(data,template,show){
 const {defaults,prompts:spec}=template
 let mode='template',selected='pin',historyID=1,current=''
 const form=$('#custom'),fields=form.elements
 const cast=fields.portrait,remove=fields.two,keys=Object.keys(defaults)
 const edited=()=>remove.checked||['left','right','observer'].some(k=>fields[k].value.trim()!==defaults[k])
 const anchor='https://www.pexels.com/video/7254274/'
 function ref(which,idx){
   const n=pad(idx+1),custom=which==='mine'||which==='base'&&mode==='template'&&edited()
   let title=data.names[which]||modelText[which],src=which,thumb='./preview/'+which+'.webp',url='./media/'+which+'.png'
   if(which==='base'){
    src=4;thumb='./preview/03_NanoBanana3.webp';url='./images/03_NanoBanana3.jpg'
    if(mode==='template')title=custom?'你的待修图':'待修示例 · 04'
   }
   if(which==='mine')title='你的人物肖像'
   if(custom)return `<div class="ref"><div class="ref-img blank">${icon('image')}</div><div><h4><span class="mono">${n}</span>${title}</h4><span class="fine">自行附上</span></div></div>`
   if(which==='live')return `<div class="ref"><a target="_blank" rel="noopener" href="${anchor}" class="ref-img blank" style="cursor:pointer" aria-label="查看原视频">${icon('film')}</a><div><h4><span class="mono">${n}</span>${title}</h4><a href="${anchor}" target="_blank" rel="noopener" class="minor gold">2.84 秒取帧 ${icon('external')}</a></div></div>`
   return `<div class="ref"><button class="ref-img" data-ref="${src}" aria-label="放大${title}"><img src="${thumb}" alt="${title}"></button><div><h4><span class="mono">${n}</span>${title}</h4><a href="${url}" download class="minor gold">${icon('download')}下载参考图</a></div></div>`
 }
 function reset(){
   keys.forEach(k=>fields[k].value=defaults[k])
   cast.checked=true;remove.checked=false
 }
 function draw(){
   const history=mode==='history',p=data.photos[historyID-1]
   const out=history?data.history[p.group]:spec[selected]
   let text=out.text,refs=[...out.refs],hint='',kind=out.kind,title=out.title
   $('#personalize').hidden=history
   if(history){
    title='第'+p.group+'组 · '+out.title
    kind=pad(historyID)+' '+(p.phase==='pin'?'获胜':'起始')+' · '+p.model+' · 原始提交文字'
    if(p.phase==='opening')hint='这次原词要求画获胜，实际输出被选作起始。想做开局，请切换到推荐模板。'
    else if(p.group==='4')hint='本组两家入选图都以 04 为底图，第二张用同一张手肘近景。'
    else if(p.group==='5')hint='01 和 07 使用完全相同的提示词和参考图，分别被选作获胜与起始。'
    if(refs.includes('live'))hint+='实拍原片从 0 计帧，25 帧/秒。请从来源视频取第 71 帧。'
   }else{
    const changed=edited(),hasCast=refs.includes('cast')
    $('#observerLabel').hidden=remove.checked||selected==='fix'
    $('#withCast').hidden=!hasCast
    fields.scene.parentNode.hidden=selected==='fix'
    if(hasCast&&!cast.checked){
      refs=refs.filter(r=>r!=='cast')
      text=text.replace('，图二只提供三个人的脸、发型与服装','，人物外观按下文设定').replace('图二只取人物外观和服装。','人物外观按下文设定。')
    }else if(hasCast&&changed)refs[1]='mine'
    if(remove.checked){
     for(const part of ['中间后方是{observer}，','，中间的人笑着看','中间的人开怀大笑。','，后面是{observer}','，后方的人开怀大笑'])text=text.replace(part,'')
     text=text.replaceAll('三个人','两个人').replaceAll('三位人物','两位人物')+'\n只出现两名参赛者。忽略三维示意中后方的旁观者，保留对应位置的室内背景。'
    }
    text=text.replace(/\{(left|right|observer|scene)\}/g,(_,key)=>fields[key].value.trim()||defaults[key])
    hint={
     opening:'开局三维图按第五组工程补做。目标是双手握紧、前臂立起。不要把获胜图也附进来。',
     pin:'沿用第五组获胜动作参考。先对两个肘尖和父亲手背，再对肩线和视线。',
     fix:'图一换成姿态正确、手部需要修正的获胜图。全身方向有误时，先用获胜模板重做。',
     motion:'两张三维图用于推演。实际做视频时换成同机位、同人物的已确认首尾帧，避免人物或桌沿跳动。'
    }[selected]
    if(changed&&hasCast&&cast.checked)hint+='另附你的人物肖像，按画面从左至右排列。'
    if(!cast.checked&&hasCast)hint+='只需一张动作图，外观改用文字描述。'
   }
   $('#promptText').textContent=current=text
   $('#charCount').textContent=Array.from(text.replace(/\s/g,'')).length+' 字符 · '+refs.length+' 张参考图'
   $('#kind').textContent=kind;$('#promptTitle').textContent=title
   $('#shotHint').textContent=hint
   $('#refs').innerHTML=refs.map(ref).join('')+(selected==='motion'&&!history?'<a class="minor gold" style="margin-top:14px" download href="./media/middle.png">'+icon('download')+'半程核对图</a>':'')
   onAll('[data-ref]',b=>show(b.dataset.ref==='4'?4:b.dataset.ref))
   press('#choices button',$('#choices [data-choice="'+(history?historyID:selected)+'"]'))
 }
 function select(tab,id){
   mode=tab
   if(tab==='template'&&id)selected=id
   if(tab==='history'&&id)historyID=id
   press('[data-mode]',$('[data-mode="'+mode+'"]'))
   $('#choices').innerHTML=mode==='template'?
    Object.entries(spec).map(([k,v])=>`<button data-choice="${k}">${v.short}</button>`).join(''):
    data.photos.map(p=>`<button class="mapped" data-choice="${p.id}" title="${p.model}"><img src="./preview/${p.file.replace(/\.[^.]+$/,'')}-sm.webp" alt="">${pad(p.id)} ${p.phase==='pin'?'获胜':'起始'}</button>`).join('')
   onAll('[data-choice]',b=>{if(mode==='history')historyID=Number(b.dataset.choice);else selected=b.dataset.choice;draw()})
   draw()
 }
 function open(tab,id){
   select(tab,id)
   const dest=innerWidth<700?$('.modes'):$('#prompts')
   if(location.hash!=='#prompts')window.history.pushState(null,'','#prompts')
   dest.scrollIntoView({block:'start'})
 }
 $('#install').textContent=data.install;$('#demo').textContent=data.demo
 form.onsubmit=e=>e.preventDefault()
 form.oninput=draw
 form.onreset=e=>{e.preventDefault();reset();draw()}
 onAll('[data-mode]',b=>select(b.dataset.mode))
 onAll('[data-go]',b=>open('template',b.dataset.go))
 onAll('[data-copy]',b=>copy(b.dataset.copy==='prompt'?current:data[b.dataset.copy],b))
 $('#saveText').onclick=()=>blob(current+'\n','掰手腕_'+(mode==='history'?'原词_'+pad(historyID):spec[selected].short)+'.txt')
 reset();select('template')
 return open
}
