const test = require('node:test')
const assert = require('node:assert/strict')
const { chapters, intro } = require('../reader/gita.json')
const index = require('node:vm').runInNewContext(
  require('node:fs').readFileSync(require.resolve('../library.js'),'utf8') + '\ngitaIndex'
)
test('700 verses plus separately numbered introduction',()=>{
  const sizes = [47,72,43,42,29,47,30,28,34,42,55,20,34,27,20,24,28,78]
  assert.deepEqual(chapters.map(x=>x.length), sizes)
  assert.equal(chapters.flat().length,700)
  assert.match(intro[0],/प्रकृतिं/)
  for(const [c,rows] of chapters.entries()){
    const [title,count,examples]=index[c]
    assert.ok(title && examples[1])
    assert.equal(rows.length,count)
    for(const [sa,roman,meaning] of rows){
      assert.match(sa,/\p{Script=Devanagari}/u)
      assert.ok(roman.length>50 && meaning.length>20)
      assert.doesNotMatch(roman+meaning, /[ऀ-ॿ]|editing|client|video/i)
    }
  }
  assert.match(chapters[10][18][1],/anaadi-madhyaantam.*\n.*\n.*\n.*tapantam/)
  assert.match(chapters[17][77][1],/yatra yogeshvarah/)
})
