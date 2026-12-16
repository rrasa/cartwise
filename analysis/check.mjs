import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const d=JSON.parse(readFileSync(new URL("../public/report.json",import.meta.url)))
assert.equal(d.forecast.length,30)
assert(d.forecast.every(([p,a,b])=>p>=0&&a>=0&&a<=b))
assert.equal(d.daily.length,360)
for(const [period,v] of Object.entries(d.periods)){
 for(const group of [v.states,v.cats]){
  assert(Math.abs(Object.values(group).reduce((x,y)=>x+y,0)-v.now[0])<.01)
 }
 assert.equal(d.daily.slice(-Number(period)).reduce((x,y)=>x+y[1],0),v.now[1])
}
for(const pairs of [d.products,d.pairs]){
 assert(pairs.length)
 for(const [a,b,n,s,x,y,lift] of pairs){
  assert(a!==b&&n>=5&&x<=1&&y<=1)
  assert(Math.abs(n/d.orders-s)<1e-8)
  assert(Math.abs(x*y/s-lift)<1e-6)
 }
}
assert(d.segments.every(g=>g.n>=g.active&&g.risk>=0&&g.risk<=1))
console.log("Report checks passed")
