const fs = require('node:fs')
const assert = require('node:assert/strict')
const path = require('node:path')
const hash = require('node:crypto').createHash
const file = key => path.resolve(__dirname,'..',key)
const body = key => fs.readFileSync(file(key))
const json = key => JSON.parse(body(key))
const sha = key => hash('sha256').update(body(key)).digest('hex')
const present = key => assert.ok(fs.statSync(file(key)).size>0,key)
const data = json('docs/assets/case.json')
const skill = 'skills/arm-wrestling/'
const templates = 'docs/assets/templates.json'
const motion = json('docs/models/motion.json')
assert.deepEqual(data.photos.map(x=>x.group),['5','4','4','3','2','3','5'])
assert.equal(data.tracking.length,27)
assert.equal(data.photos.filter(x=>x.phase==='pin').length,4)
assert.equal(data.photos.filter(x=>x.phase==='opening').length,3)
const history = body(skill+'references/storyboard.md').toString().replace(/\r/g,'')
data.photos.forEach((p,i)=>{
  assert.equal(p.id,i+1)
  assert.equal(sha('docs/images/'+p.file),p.sha256)
  const name=p.file.replace(/\.[^.]+$/,'')
  for(const suffix of ['.webp','-sm.webp']) present('docs/preview/'+name+suffix)
  assert.ok(history.includes(p.file))
  assert.ok(history.includes(data.history[p.group].text))
})
assert.equal(data.history['2'].text,data.history['3'].text)
assert.equal(sha(templates),sha(skill+'references/templates.json'))
assert.equal(Object.keys(json(templates).prompts).length,4)
for(const name of ['ready','middle','win','grip','cast']){
  assert.equal(sha('docs/media/'+name+'.png'),sha(skill+'assets/'+name+'.png'))
  present('docs/preview/'+name+'.webp')
}
for(const name of ['back','desk','shoulders','overhead','identity-start'])present('docs/preview/'+name+'.webp')
for(const name of ['docs/models/shot-05.blend','docs/media/study.mp4','docs/assets/song.woff2','docs/assets/site.js','docs/assets/viewer.js','docs/licenses/index.html','docs/licenses/three.txt','docs/licenses/webxr.txt','docs/licenses/font.txt',skill+'SKILL.md',skill+'scripts/prepare.py'])present(name)
const html=body('docs/index.html').toString()
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(a=>a[1])
assert.equal(ids.length,new Set(ids).size)
for(const [,link] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(link.startsWith('./'))present('docs/'+link.split('?')[0]+(link.endsWith('/')?'index.html':''))
  else if(link[0]==='#'&&link.length>1)assert.ok(ids.includes(link.slice(1)),link)
}
for(const t of ['docs/assets/site.js','README.md'])assert.ok(body(t).toString().includes(data.install))
assert.equal(motion.points.length,49)
assert.equal(motion.contacts.length,16)
assert.equal(motion.values.length,181)
for(const row of motion.values){
  assert.ok(row[0]<.001&&row[1]<.051&&row[2]<.051&&row.every(x=>x>=-.0001))
}
assert.ok(motion.values.at(-1)[4]<.001)
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
for(const pts of motion.points){
  assert.equal(dist(pts[0][0],pts[1][0]),232)
  for(const [i,arm] of pts.entries()){
    assert.deepEqual(arm[0],motion.points[0][i][0])
    assert.ok(Math.abs(dist(arm[0],arm[1])-244)<.002)
    assert.ok(Math.abs(dist(arm[0],arm[2])-(i?312:320))<.002)
  }
}
const glb=body('docs/models/pair.glb')
assert.equal(glb.subarray(0,4).toString(),'glTF')
assert.equal(glb.readUInt32LE(8),glb.length)
const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
assert.ok(doc.asset.copyright.includes('2019 Amazon'))
const keys=doc.animations[0].samplers
assert.ok(keys.length>=24)
keys.forEach(t=>assert.equal(doc.accessors[t.input].count,49))
assert.equal(doc.nodes.filter(n=>n.name.endsWith('_hand')).length,2)
console.log('PASS · 7 originals, 4 prompt templates, references, 27 observations, 49 poses, 181 contact samples, GLB animation and local links')
