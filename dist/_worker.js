const app='1587025126099124316',origin='https://buildabot.thesecretary.xyz'
const random=()=>crypto.randomUUID()+crypto.randomUUID()
const hash=async v=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const cookie=(name,value,age)=>'__Host-'+name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
function redirect(location,...cookies){
 const headers=new Headers({Location:location,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'})
 for(const c of cookies)headers.append('Set-Cookie',c)
 return new Response(null,{status:302,headers})
}
async function main(req,env){
 const url=new URL(req.url),path=url.pathname,q=url.searchParams
 const api=path.startsWith('/api/'),callback=path==='/'&&(q.has('code')||q.has('error'))
 const workspace=/^\/(studio|packages)(\.html)?\/?$/i.test(path)
 const asset=async()=>{const r=await env.ASSETS.fetch(req);const out=new Response(r.body,r);out.headers.set('Cache-Control','private, no-store');return out}
 if(!api&&!callback&&!workspace)return env.ASSETS.fetch(req)
 if(url.origin!==origin)return redirect(origin+'/')
 if(req.method!=='GET'&&(req.headers.get('Origin')!==origin||req.headers.get('Content-Type')!=='application/json'))return json({},403)
 const get=n=>(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-'+n+'='))?.split('=')[1]
 const db=env.DB
 if(!db)return api?json({error:'Storage unavailable'},503):redirect('/?notice=storage')
 const sql=(query,...params)=>db.prepare(query).bind(...params)
 if(path==='/api/login'){
  await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS sessions(sid TEXT PRIMARY KEY,uid TEXT NOT NULL,name TEXT NOT NULL,expiry INTEGER NOT NULL)'),db.prepare('CREATE TABLE IF NOT EXISTS projects(uid TEXT PRIMARY KEY,data TEXT NOT NULL,revision INTEGER NOT NULL)')])
  const state=random(),verifier=random(),next=q.get('next')==='packages'?'packages':'studio'
  return redirect('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:app,scope:'identify',response_type:'code',redirect_uri:origin+'/',state,code_challenge:await hash(verifier),code_challenge_method:'S256'}),cookie('login',[state,verifier,next].join('.'),600))
 }
 if(callback){
  const [state,verifier,next]=(get('login')||'').split('.')
  if(!state||state!==q.get('state')||!q.get('code'))return redirect('/?notice=login')
  const form=new URLSearchParams({client_id:app,grant_type:'authorization_code',code:q.get('code'),code_verifier:verifier,redirect_uri:origin+'/'})
  if(env.DISCORD_CLIENT_SECRET)form.set('client_secret',env.DISCORD_CLIENT_SECRET)
  const token=await fetch('https://discord.com/api/oauth2/token',{method:'POST',body:form})
  if(!token.ok)return redirect('/?notice=exchange')
  const user=await fetch('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+(await token.json()).access_token}})
  if(!user.ok)return redirect('/?notice=login')
  const {id,username}=await user.json()
  if(!id||!username)return redirect('/?notice=login')
  const sid=random()
  await db.batch([sql('DELETE FROM sessions WHERE expiry <= ?',Date.now()),sql('INSERT INTO sessions VALUES (?,?,?,?)',await hash(sid),id,username,Date.now()+604800000)])
  return redirect(next==='studio'?'/studio':'/packages',cookie('sid',sid,604800),cookie('login','',0))
 }
 const sid=get('sid'),session=sid&&await sql('SELECT uid,name FROM sessions WHERE sid=? AND expiry>?',await hash(sid),Date.now()).first()
 if(!session)return workspace?redirect('/?notice=signin&next='+(path.includes('studio')?'studio':'packages')):json({},401)
 if(workspace)return asset()
 if(path.startsWith('/api/github/')||path==='/api/logout'){
  await db.prepare('CREATE TABLE IF NOT EXISTS github_sessions(sid TEXT PRIMARY KEY, token TEXT NOT NULL, expiry INTEGER NOT NULL)').run()
  const id=await hash(sid)
  if(path!=='/api/logout')return github(req,env,url,sql,id,get)
  if(req.method==='POST')await sql('DELETE FROM github_sessions WHERE sid=?',id).run()
 }
 if(path==='/api/logout'&&req.method==='POST'){
  await sql('DELETE FROM sessions WHERE sid=?',await hash(sid)).run()
  const response=json({});response.headers.append('Set-Cookie',cookie('sid','',0));return response
 }
 if(path!=='/api/projects')return json({},404)
 if(req.method==='GET'){
  const row=await sql('SELECT data,revision FROM projects WHERE uid=?',session.uid).first()
  return json({user:session.name,revision:row?.revision||0,db:row?JSON.parse(row.data):null})
 }
 if(req.method!=='PUT')return json({},405)
 if(Number(req.headers.get('Content-Length'))>750000)return json({},413)
 const {db:data,revision}=await req.json(),body=JSON.stringify(data)
 if(!data||!Array.isArray(data.projects)||!Number.isInteger(data.index)||!data.projects[data.index]||!Number.isSafeInteger(revision)||revision<0||body.length>750000||/"(token|pat|secret|password|__proto__|constructor)"\s*:/i.test(body))return json({},400)
 const result=revision===0?await sql('INSERT OR IGNORE INTO projects VALUES (?,?,1)',session.uid,body).run():await sql('UPDATE projects SET data=?,revision=revision+1 WHERE uid=? AND revision=?',body,session.uid,revision).run()
 return result.meta.changes?json({revision:revision+1}):json({},409)
}
export default {async fetch(req,env){try{return await main(req,env)}catch{return json({error:'Service unavailable'},503)}}}

async function github(req,env,url,sql,id,get){
 const [client_id,client_secret,slug]=[env.GH_CLIENT_ID,env.GH_CLIENT_SECRET,env.GH_APP_SLUG].map(v=>(v||'').trim())
 const route=url.pathname.slice('/api/github/'.length),q=url.searchParams
 const configured=!!(client_id&&client_secret&&slug&&/^[a-z0-9-]+$/i.test(slug))
 const redirect_uri=origin+'/api/github/callback'
 const result=status=>redirect('/studio?github='+status)
 if(!configured)return json({configured:false})
 const install='https://github.com/apps/'+slug+'/installations/new'
 if(route==='connect'||route==='callback'){
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS github_flows(state TEXT PRIMARY KEY,sid TEXT NOT NULL,verifier TEXT NOT NULL,expiry INTEGER NOT NULL)').run()
  if(route==='connect'){
   const verifier=random(),state=random()
   await sql('DELETE FROM github_flows WHERE expiry<=?',Date.now()).run()
   await sql('INSERT INTO github_flows VALUES (?,?,?,?)',state,id,verifier,Date.now()+600000).run()
   return redirect('https://github.com/login/oauth/authorize?'+new URLSearchParams({
    client_id,redirect_uri,state,code_challenge:await hash(verifier),code_challenge_method:'S256'
   }))
  }
  const state=q.get('state')
  if(!state)return result('missing_state')
  const flow=await sql('SELECT verifier FROM github_flows WHERE state=? AND sid=? AND expiry>?',state,id,Date.now()).first()
  if(!flow)return result('expired')
  const used=await sql('DELETE FROM github_flows WHERE state=? AND sid=?',state,id).run()
  if(!used.meta.changes)return result('expired')
  if(q.get('error')==='access_denied')return result('denied')
  if(!q.get('code'))return result('missing_code')
  try{
   const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',redirect:'error',
    headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded','User-Agent':'Secretary-Studio'},
    body:new URLSearchParams({client_id,client_secret,redirect_uri,code:q.get('code'),code_verifier:flow.verifier}).toString()})
   const data=await r.json()
   if(!r.ok||!data.access_token){
    const errors=['incorrect_client_credentials','redirect_uri_mismatch','bad_verification_code','unverified_user_email','bad_verification_code_verifier']
    return result(errors.includes(data.error)?data.error:'exchange')
   }
   await sql('DELETE FROM github_sessions WHERE expiry<=?',Date.now()).run()
   await sql('INSERT OR REPLACE INTO github_sessions VALUES (?,?,?)',id,data.access_token,Date.now()+1000*Math.min(data.expires_in||28800,28800)).run()
   return result('connected')
  }catch{return result('service')}
 }
 if(route==='disconnect'&&req.method==='POST'){
  await sql('DELETE FROM github_sessions WHERE sid=?',id).run()
  return json({ok:true})
 }
 const auth=await sql('SELECT token FROM github_sessions WHERE sid=? AND expiry>?',id,Date.now()).first()
 if(!auth)return json({configured:true,connected:false})
 async function api(path,body,method=body?'POST':'GET'){
  const r=await fetch('https://api.github.com'+path,{method,redirect:'error',headers:{
   Authorization:'Bearer '+auth.token,'User-Agent':'Secretary-Studio',Accept:'application/vnd.github+json','Content-Type':'application/json'
  },body:body?JSON.stringify(body):undefined})
  if(!r.ok)throw Object.assign(Error(),{status:r.status})
  return r.json()
 }
 try{
  if(route==='repos'){
   const user=await api('/user'),repos=[]
   const {installations}=await api('/user/installations?per_page=100')
   for(const app of installations){
    for(let page=1;page<=10;page++){
     const {repositories}=await api('/user/installations/'+app.id+'/repositories?per_page=100&page='+page)
     for(const r of repositories)if(!r.archived&&r.permissions?.push!==false)repos.push({name:r.full_name,branch:r.default_branch})
     if(repositories.length<100)break
    }
   }
   return json({configured:true,connected:true,user:user.login,repos,install})
  }
  const data=req.method==='POST'?await req.json():{},repo=data.repo||q.get('repo')
  if(!/^[\w-]+\/[\w.-]+$/.test(repo)||/\/\.+$/.test(repo))return json({},400)
  const root='/repos/'+repo
  if(route==='branches')return json({branches:(await api(root+'/branches?per_page=100')).map(b=>b.name)})
  if(route!=='commit'||req.method!=='POST')return json({},405)
  const {branch,files,botName}=data
  if(typeof botName!=='string'||!botName.trim()||/[\x00-\x1f\x7f]/.test(botName))return json({error:'Check the bot name and refresh Studio.'},400)
  if(typeof branch!=='string'||!branch||branch.includes('..')||!files||!Object.keys(files).length)return json({},400)
  const tree=[]
  for(const [name,content] of Object.entries(files)){
   const rootFiles=['index.js','machine.js','machines.json','flows.json','package.json','.gitignore','.env.example','README.md']
   if(!(rootFiles.includes(name)||/^packages\/[a-z0-9_-]+\.js$/i.test(name))||typeof content!=='string')return json({error:'Invalid export file'},400)
   tree.push({path:name,mode:'100644',type:'blob',content})
  }
  const head=await api(root+'/commits/'+encodeURIComponent(branch))
  const snapshot=await api(root+'/git/trees',{base_tree:head.commit.tree.sha,tree})
  const commit=await api(root+'/git/commits',{message:'V. '+botName.trim(),tree:snapshot.sha,parents:[head.sha]})
  await api(root+'/git/refs/heads/'+branch.split('/').map(encodeURIComponent).join('/'),{sha:commit.sha,force:false},'PATCH')
  return json({sha:commit.sha})
 }catch(e){
  if(e.status===401){await sql('DELETE FROM github_sessions WHERE sid=?',id).run();return json({configured:true,connected:false})}
  return json({error:'GitHub could not complete this request. Check repository access, branch protection and the initial commit.'},502)
 }
}
