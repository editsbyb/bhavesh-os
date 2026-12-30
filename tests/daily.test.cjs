// Run with node --test tests/daily.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync(require.resolve('../daily.js'), 'utf8');
const {advance,normalize} = vm.runInNewContext(src+'\n;({advance:retro.advance, normalize:boundaries.normalize})');
const hour = 3600000;
const start = {seen:hour,baseline:hour,healing:0,initial:0};
const at = (clock,h,event='pulse')=>advance(clock,hour+h*hour,event);

test('no premature wear, then a gradual fade even if the app stays open',()=>{
  const a=at(start,47.99);
  assert.equal(a.damage,0);
  const b=at(a.clock,48);
  const c=at(b.clock,72);
  const d=at(c.clock,96);
  assert.ok(b.damage>0 && b.damage<c.damage && c.damage<d.damage);
  assert.equal(d.damage,1);
  assert.equal(at(d.clock,97,'progress').clock.healing,98*hour);
});
test('return from 4 days away, later completions and opens do not restart recovery',()=>{
  const a=at(start,96,'return');
  assert.equal(a.damage,1);
  const b=at(a.clock,108,'progress');
  assert.equal(b.damage,.75);
  const c=at(b.clock,120,'return');
  assert.equal(c.damage,.5);
  const d=at(c.clock,144);
  assert.equal(d.damage,0);
  assert.equal(d.clock.healing,0);
  assert.equal(at(d.clock,146,'return').damage,0);
  assert.ok(at(d.clock,200,'return').damage>0);
});
test('recent completions keep the screen clean and a clock rollback is safe',()=>{
  let s=start;
  for(let h=10;h<=200;h+=10){
    const result=at(s,h,'progress');
    assert.equal(result.damage,0);
    s=result.clock;
  }
  assert.equal(at(s,2,'return').damage,0);
});
test('dated rule lists of different lengths are imported, with boolean ticks',()=>{
  const list=[{text:'No reels',kept:true},{text:'No junk',kept:'false'},{text:'No phone in bed'}];
  const result=normalize({'2026-03-01':list,'2026-03-02':list.slice(0,2),'2026-03-03':list.slice(0,1),'2026-03-04':[...list,{text:'Read first'}],'2026-03-05':[],bad:list});
  assert.deepEqual(Object.keys(result),['2026-03-01','2026-03-02','2026-03-03','2026-03-04']);
  assert.equal(result['2026-03-01'][0].kept,true);
  assert.equal(result['2026-03-01'][1].kept,false);
  assert.equal(Object.keys(normalize(undefined)).length,0);
});
