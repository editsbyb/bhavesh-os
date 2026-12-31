const test=require('node:test')
const assert=require('node:assert/strict')
const layout=require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../page-layout.js'),'utf8')+'\npageLayout')
const page={getViewport:()=>({width:600})}
const row=(x,y,text,w=210,h=12)=>({x,y,w,h,text})
test('Out of order columns read down each side once',()=>{
 const rows=[]
 for(let i=3;i>=0;i--)rows.push(row(320,i*16,'Right column '+i+'.'),row(45,i*16,'Left column '+i+'.'))
 const text=layout.prose(page,rows).parts.join(' ')
 assert.equal(text,'Left column 0. Left column 1. Left column 2. Left column 3. Right column 0. Right column 1. Right column 2. Right column 3.')
})
test('Same baseline, split words, wrapped hyphens and ligatures',()=>{
 const text=layout.prose(page,[row(92,15,'oﬃce print-',100),row(35,15,'In the',52),row(35,31,'er is on.')])
 assert.equal(text.parts.join(' '),'In the office printer is on.')
})
test('Reject corrupted OCR and preserve verse breaks',()=>{
 for(const bad of ['con9cfound','a b c d e f g h i j','title\x01text','\uFFFD'])assert.ok(layout.suspect(bad))
 const block={kind:'verse',text:'line one\nline two'}
 const f=layout.compose([block,{kind:'paragraph',text:'Here is a sentence. '.repeat(85)}])
 assert.equal(f.parts[0],block.text)
 assert.ok(f.keep.has(0)&&!f.keep.has(1))
 assert.ok(f.parts.every(p=>p.length<=360))
 assert.equal(f.parts.slice(1).join(' '),'Here is a sentence. '.repeat(85).trim())
 assert.equal(block.start,undefined)
})
test('A pull quote ends before full-width text resumes',()=>{
 const rows=[row(305,90,'Main line.'),row(80,102,'First quote line',201),
  row(305,111,'Next line.'),row(220,125,'continues.',60),row(305,132,'More body text.'),
  row(188,147,'Author',95),row(305,155,'Last line.'),row(72,177,'Now the page spans the whole width.',468)]
 const text=layout.prose(page,rows).parts.join(' ')
 assert.match(text,/First quote line continues\. Author Main line\. Next line\. More body text\. Last line\. Now the page/)
})
