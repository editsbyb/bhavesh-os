const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const books=JSON.parse(fs.readFileSync(require.resolve('../hinglish.js'),'utf8').replace(/^const readingHindi=/,''))
test('All shelf books have unique headings, complete paragraphs and covers',()=>{
 assert.equal(new Set(books.map(b=>b.title)).size,20)
 assert.deepEqual(books.map(b=>b.sections.length),[6,7,6,8,8,7,6,6,6,6,7,6,7,7,7,6,8,7,7,18])
 for(const [i,b] of books.entries()){
   assert.ok(b.author && fs.existsSync(require.resolve('../reader/covers/'+i+'.jpg')))
   assert.equal(new Set(b.sections.map(s=>s.heading)).size,b.sections.length)
   for(const s of b.sections){
     assert.ok(s.heading && s.paragraphs.length>=3)
     for(const p of s.paragraphs){
       assert.ok(p.trim().length>30)
       assert.doesNotMatch(p,/skool|�|\|/i)
     }
   }
 }
})
