// Only a public client key belongs here. Database permissions are enforced by RLS.
const base = 'https://rmlcpkdalqucfasgukqm.supabase.co'
const apiKey = 'sb_publishable_XDGOQYqWrc8fuFsrDVN1YA_WpqMEmIc'
let session=null, version=0, committed='', loading=false
const table='/rest/v1/finova_budgets'
const initial=()=>({...seed(),opening:0,buffer:0,tx:[],goals:[],cards:[],demo:false})
async function request(path,method='GET',body,auth=false){
  const headers={apikey:apiKey,'Content-Type':'application/json'}
  if(auth){
    if(session.expires_at*1000 < Date.now()+60000){
      session=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token})
    }
    headers.Authorization='Bearer '+session.access_token
    if(path.startsWith(table))headers.Prefer='return=representation'
  }
  const response=await fetch(base+path,{method,headers,body:JSON.stringify(body),signal:AbortSignal.timeout(18000)})
  if(!response.ok)throw Error(String(response.status))
  return response.status===204?null:response.json()
}
function login(){
  D.close();session=null;version=0;b=initial();committed='';page=0;filter='';scope='All'
  document.body.className='';$('nav').innerHTML='';$('#actions').innerHTML=''
  M.innerHTML='<section class="card hero" style="max-width:490px;margin:2vh auto 0;min-height:190px">'+art()+'<div><h1>K.J Finova</h1><small>Your personal budget</small></div></section><section class=card style="max-width:490px;margin:14px auto"><h2>Welcome</h2><p>Sign in to access your budget across devices.</p><form id=auth><label>Email<input required type=email autocomplete=username name=email></label><label>Password<input required type=password autocomplete=current-password name=password minlength=8></label><div class="flex wrap"><button class=primary>Sign in</button><button class=soft value=new>Create account</button></div></form><p role=status id=notice></p><hr>'+btn('Explore with sample data','demoMode()')+'</section>'
  $('#auth').onsubmit=authenticate
}
function demoMode(){b=seed();render()}
async function authenticate(e){
  e.preventDefault()
  if(loading)return
  const form=e.target, info=$('#notice'), create=e.submitter?.value==='new'
  loading=true;info.textContent='Connecting…';M.inert=true
  try{
    const data=await request(create?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',Object.fromEntries(new FormData(form)))
    if(!data.access_token){
      info.textContent='Check your email to confirm your account, then return here to sign in.'
      return
    }
    session=data
    await loadBudget()
  }catch(err){
    info.textContent=err.message==='429'?'Too many attempts. Please try again later.':session?'Could not load the budget. No data was changed. Try signing in again.':'Check your connection, email confirmation and password, then try again.'
    session=null
  }finally{loading=false;M.inert=false}
}
async function loadBudget(){
  const rows=await request(table+'?select=budget,revision&owner_id=eq.'+session.user.id,'GET',undefined,true)
  b=rows[0]?.budget||initial()
  version=rows[0]?.revision||0
  committed=JSON.stringify(b)
  render()
  if(!version)settings()
}
async function save(){
  D.close()
  if(!session){render();return}
  M.inert=true;$('header').inert=true;D.inert=true
  const snapshot=JSON.stringify(b)
  const next=version+1
  const url=table+(version?'?owner_id=eq.'+session.user.id+'&revision=eq.'+version:'')
  try{
    const result=await request(url,version?'PATCH':'POST',{revision:next,budget:JSON.parse(snapshot)},true)
    if(result?.length!==1||result[0].revision!==next)throw Error('conflict')
    version=next;committed=snapshot
    render()
  }catch(error){
    D.close();b=JSON.parse(committed);render()
    pop('Save could not be confirmed','<p>Another device may have saved changes or your connection may have dropped. Reload the saved version and check your last edit before retrying.</p>'+btn('Reload saved budget','refreshBudget()','primary'))
  }finally{M.inert=false;$('header').inert=false;D.inert=false}
}
async function refreshBudget(){
  D.close();M.inert=true;$('header').inert=true
  try{await loadBudget()}catch{alert('Unable to refresh. Check your connection or sign in again.')}
  finally{M.inert=false;$('header').inert=false}
}
async function logout(){
  if(!session){location.reload();return}
  const token=session.access_token
  login();M.inert=true
  try{await fetch(base+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:apiKey,Authorization:'Bearer '+token},signal:AbortSignal.timeout(4000)})}
  finally{location.reload()}
}
login()
