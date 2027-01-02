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

const store=new Map()
const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const env={document,assert,localStorage,AbortSignal,location:{reload(){}},fetch:async(url,options)=>{
  if(url.includes('logout'))return new Response(null,{status:204})
  if(url.includes('refresh_token')){
    const token=JSON.parse(options.body).refresh_token
    if(token==='expired')return new Response(null,{status:400})
    assert.equal(token,'first')
    return Response.json({user:{id:'test',email:'test@example.com'},access_token:'sample',refresh_token:'next',expires_at:9999999999})
  }
  return fetch(url,options)
}}
const run=script=>runInNewContext(source+'\n'+cloud.replace(/start\(\)\s*$/, '')+'\n'+';'+script,{...env})
run("remember({refresh_token:'first',password:'never-store'},'device')")
assert.ok(!JSON.stringify([...store]).includes('never-store'))
await run(`(async()=>{
  await start()
  assert.equal(balance(),485)
  assert.equal(saved().token,'next')
  await logout()
  assert.equal(saved(),null)
})()`)
assert.equal(store.size,0)
await run(`(async()=>{
  await start()
  assert.match(M.innerHTML,/Sign in/)
  remember({refresh_token:'expired'},'device')
  await start()
  assert.equal(session,null)
  assert.equal(saved(),null)
})()`)
console.log('Passed session restore, rotation, logout and revoked session checks')
