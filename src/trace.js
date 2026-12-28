import {$,$$,onAll,press,icon,blob,rangeProgress} from './ui.js'
export function trace(data){
 const frame=$('#traceTime'),tracks=data.tracking,chart=$('#tracked')
 let running=0
 const xy=p=>[p[0]-200,p[1]-231]
 const point=p=>xy(p).join(',')
 const colors=['#ff9676','#86c9e4']
 const line=(points,style='')=>`<polyline points="${points.map(point).join(' ')}" ${style} fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
 const dot=(p,r,fill,extra='')=>`<circle cx="${xy(p)[0]}" cy="${xy(p)[1]}" r="${r}" fill="${fill}" ${extra}/>`
 const shift=x=>Math.abs(x)<.05?'0 px':(x>0?'↓ ':'↑ ')+Math.abs(x).toFixed(1)+' px'
 function draw(){
  let n=+frame.value,idx=n-52
  rangeProgress(frame)
  const pair=tracks[idx],ref=tracks[0][1],right=pair[1]
  $('#traceFrame').textContent='F'+n+' · '+(n/25).toFixed(2)+'s'
  $('#watchW').textContent=shift(right[5][1]-ref[5][1])
  $('#watchE').textContent=shift(right[4][1]-ref[4][1])
  $('#watchS').textContent=(right[3][1]-right[2][1]).toFixed(1)+' px'
  let out=''
  pair.forEach((pts,i)=>{
    const c=colors[i],nose=pts[0],ear=pts[1],l=pts[2],r=pts[3],e=pts[4],w=pts[5]
    const mid=[(l[0]+r[0])/2,(l[1]+r[1])/2]
    out+='<g stroke="'+c+'">'
    out+=line(tracks.map(a=>a[i][5]),'stroke-width="3" opacity=".42" stroke-dasharray="6 10"')
    out+=line(tracks.slice(0,idx+1).map(a=>a[i][5]),'stroke-width="5" opacity=".77"')
    out+=line([l,r,pts[7],pts[6],l],'opacity=".25" stroke-width="4"')
    out+=line([nose,ear,mid],'stroke-width="8" opacity=".75"')
    out+=dot(ear,64,c,'opacity=".13"')
    out+=line([l,r,e,w],'stroke-width="12"')
    for(const j of [0,1,2,3,4,5]){
      const q=pts[j]
      out+=dot(q,j===5?14:11,j===5?c:'#161715','stroke-width="5" opacity="'+Math.max(.5,q[2])+'"')
    }
    out+='</g>'
  })
  const label=(j,dx,dy,s)=>`<text x="${xy(right[j])[0]+dx}" y="${xy(right[j])[1]+dy}" fill="#bcdef1" font-size="27" text-anchor="middle">${s}</text>`
  chart.innerHTML=out+label(3,3,-27,'右肩')+label(2,0,-28,'左肩')+label(4,36,40,'右肘')+label(5,-49,-24,'右腕')
 }
 function stop(){
  clearInterval(running);running=0;$('#tracePlay').innerHTML=icon('play');$('#tracePlay').setAttribute('aria-label','慢放实拍骨架')
 }
 frame.oninput=()=>{stop();draw()}
 $('#tracePlay').onclick=()=>{
  if(running)return stop()
  if(+frame.value>=70)frame.value=52
  draw();$('#tracePlay').innerHTML=icon('pause');$('#tracePlay').setAttribute('aria-label','暂停实拍骨架')
  running=setInterval(()=>{frame.stepUp();draw();if(+frame.value===78)stop()},125)
 }
 $('#csv').onclick=e=>{
   e.preventDefault()
   let lines=['frame,time_s,side,joint,x_px,y_px,score']
   tracks.forEach((pair,i)=>pair.forEach((ps,k)=>ps.forEach((p,j)=>lines.push([i+52,((i+52)/25).toFixed(2),k?'right':'left',['nose','left_ear','left_shoulder','right_shoulder','right_elbow','right_wrist','left_hip','right_hip'][j],...p].join(',')))))
   blob(lines.join('\r\n'),'pose_52-78.csv','text/csv;charset=utf-8')
 }
 draw()
 onAll('[data-stepview]',b=>{
  stop();press('[data-stepview]',b)
  $$('[data-detail]').forEach(art=>art.hidden=art.dataset.detail!==b.dataset.stepview)
  if(innerWidth<=600)b.scrollIntoView({block:'nearest',inline:'center'})
 })
}
