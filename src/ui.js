export const $=s=>document.querySelector(s)
export const $$=s=>Array.from(document.querySelectorAll(s))
export function press(selector,cur){for(const el of $$(selector))el.setAttribute('aria-pressed',el===cur)}
export const onAll=(sel,fn)=>$$(sel).forEach(n=>n.addEventListener('click',e=>fn(n,e)))
export const pad=n=>String(n).padStart(2,'0')
const icons={
 play:'<path d="M6 4.8q0-1.5 1.4-.7l12 7.2q1.1.7 0 1.4l-12 7.2q-1.4.8-1.4-.7Z" fill="currentColor" stroke="none"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 box:'M3 6.8 12 2l9 4.8v10.4L12 22l-9-4.8Zm0 0 9 4.9 9-4.9M12 12v10M7.5 4.4l9 4.9v4',
 prompt:'M14 2.8H6a2 2 0 0 0-2 2v14.4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6.2Zm0 0V9h6M8 12.5h8M8 16.5h6',
 menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5 5 19',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
 expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 reduce:'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
 zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3 3V7"/>',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4',
 split:'M9 4H3v16h6m6-16h6v16h-6M12 2v20',
 left:'M15 5 8 12l7 7',right:'m9 5 7 7-7 7',up:'M12 21V3m-7 7 7-7 7 7',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-30 12 12)"/><path d="M4 10a8.5 8.5 0 0 1 15-4M5 18a8.5 8.5 0 0 0 15-4"/>',
 reset:'M3 4v6h6m-5.8-.7a9 9 0 1 1 .2 6',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4q0-2-2-2H5Q3 2 3 4v9q0 2 2 2h.5"/>',
 external:'M8 5H4v15h15v-4m-8-3L21 3m-8 0h8v8',
 move:'M2 12h20M8 6l-6 6 6 6m8-12 6 6-6 6',
 check:'m4 12 5 5L20 6',
 image:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 5 5 3-3 5 5"/><circle cx="15" cy="9" r="1.5"/>'
}
export function icon(name){let d=icons[name];return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d.startsWith('<')?d:'<path d="'+d+'"/>'}</svg>`}
export function mountIcons(){ $$('[data-i]').forEach(el=>{el.outerHTML=icon(el.dataset.i)}) }
export const modelText={ready:'起始三维分镜',middle:'半程三维分镜',win:'获胜三维分镜',back:'反面看握点',shoulders:'查看父亲肩线',desk:'看肘尖和手背',overhead:'俯看两条前臂',grip:'双手与双肘近景',cast:'人物肖像','identity-start':'原始人物与场景参考'}
export function blob(text,name,mime='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a')
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
let timer
export function notify(text){
 const el=$('#toast'); el.textContent=text;el.classList.add('show')
 clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2400)
}
export async function copy(text,button){
 let ok=false
 try{await navigator.clipboard.writeText(text);ok=true}catch{}
 if(!ok){
   const temp=document.createElement('textarea')
   temp.value=text;temp.style.cssText='position:fixed;left:-9999px;top:0'
   document.body.append(temp);temp.select()
   try{ok=document.execCommand('copy')}catch{}
   temp.remove();button.focus({preventScroll:true})
 }
 if(!ok){window.prompt('复制被浏览器拦截，请手动复制',text);return}
 if(!button._init)button._init=button.innerHTML
 button.innerHTML=icon('check')+(button.classList.contains('btn')?'已复制':'')
 clearTimeout(button._timeout)
 button._timeout=setTimeout(()=>button.innerHTML=button._init,2000)
 notify(({prompt:'已复制当前提示词',demo:'已复制调用示例',install:'已复制安装指令'})[button.dataset.copy])
}
export function rangeProgress(el){
 el.style.setProperty('--pct',((el.value-el.min)/(el.max-el.min)*100)+'%')
}
