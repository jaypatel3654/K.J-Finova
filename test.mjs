import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
const cloud=readFileSync('cloud.js','utf8')
const elements={}
const document={body:{classList:{toggle(){}}},querySelector(s){return elements[s]??={children:[],close(){},classList:{toggle(){}}}},querySelectorAll(){return []}}
let db=null
async function fetch(url,options){
  assert.match(url,/\/rest\/v1\/finova_budgets/)
  assert.equal(options.headers.Authorization,'Bearer sample')
  const data=options.body && JSON.parse(options.body)
  if(options.method==='POST')db=data
  if(options.method==='PATCH'){
    if(!url.endsWith('revision=eq.'+db.revision))return Response.json([])
    db=data
  }
  return Response.json(db?[db]:[])
}
await runInNewContext(source+'\n'+cloud+`
;(async()=>{
  assert.match(M.innerHTML,/Sign in/)
  demoMode()
  assert.equal(safe().toFixed(2),'1247.63')
  for(let page of [home,activity,planner,goals,reports,more]) assert.ok(page().length)
  session={access_token:'sample',expires_at:9999999999,user:{id:'test',email:'test@example.com'}}
  b=initial()
  b.opening=500
  await save()
  assert.equal(version,1)
  b.tx.push({a:15,c:0,name:'Fruit',d:today})
  await save()
  assert.equal(version,2)
  b=initial()
  await loadBudget()
  assert.equal(balance(),485)
  version=1
  b.opening=0
  pop=()=>{}
  await save()
  assert.equal(balance(),485)
  await loadBudget()
  assert.equal(version,2)
  assert.equal(balance(),485)
})()
`,{document,assert,fetch,AbortSignal})
console.log('Passed dashboard, sample, create, update, reload and conflict checks')
