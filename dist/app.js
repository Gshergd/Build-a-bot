const $=s=>document.querySelector(s),I=n=>icons[n]||'',esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const discord='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M20 4.8a19 19 0 0 0-4.6-1.5l-.6 1.3a18 18 0 0 0-5.6 0l-.7-1.3A19 19 0 0 0 4 4.8C1 9.3.2 13.6.6 17.7A19 19 0 0 0 6.3 21l1.2-2-1.9-1 .5-.4c3.8 1.8 8 1.8 11.8 0l.5.4-1.9 1 1.2 2a19 19 0 0 0 5.7-3.3C24 13 22.6 8.7 20 4.8M8 15c-2.7 0-2.7-5 0-5s2.7 5 0 5m8 0c-2.7 0-2.7-5 0-5s2.7 5 0 5"/></svg>'
const fresh=name=>({name,flows:{welcome:structuredClone(catalog[0].defaults)}})
let db=JSON.parse(localStorage.getItem('secretary-v1')||'null')||{projects:[fresh('Orbit Bot')],index:0},project=db.projects[db.index],key=Object.keys(project.flows)[0]||'welcome',step=2,scale=1,code=false,file='flows.json',timer,secret='',git=null
const def=()=>catalog.find(d=>d.key===key),conf=()=>project.flows[key],dialog=$('dialog')
const badge=(n,c)=>'<i style="--c:'+c+'">'+I(n)+'</i>'
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3500)}
function save(){try{localStorage.setItem('secretary-v1',JSON.stringify(db));$('#saved').innerHTML=I('cloud-check')+' Saved locally'}catch{$('#saved').textContent='Storage unavailable'}}
function modal(title,html){dialog.innerHTML='<div class="line"><h2>'+title+'</h2><button onclick="dialog.close()" aria-label="Close">'+I('x')+'</button></div>'+html;dialog.showModal()}
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()})
function mobile(tab){document.body.dataset.tab=tab}
function render(){
 save()
 $('#project').innerHTML=I('bot')+esc(project.name)+I('chevron-down')
 $('#export').innerHTML=I('download')+' Export bot'
 $('aside').innerHTML='<div class="line"><h2>Packages</h2><small class="pill">'+Object.keys(project.flows).length+' active</small></div><label class="search">'+I('search')+'<input placeholder="Search packages" oninput="list(this.value)"></label><div id="list"></div><button class="help" onclick="help()">'+I('circle-help')+' Builder guide '+I('arrow-up-right')+'</button>'
 list();board();inspect()
 $('footer').innerHTML=['Packages','Builder','Properties'].map((s,i)=>'<button onclick="mobile('+i+')">'+I(['blocks','workflow','sliders-horizontal'][i])+s+'</button>').join('')
}
function list(query=''){
 let g='',out=''
 for(const d of catalog.filter(d=>d.name.toLowerCase().includes(query.toLowerCase()))){
 if(g!==d.group){g=d.group;out+='<h4>'+g+'</h4>'}
 out+='<button class="pkg '+(d.key===key?'current':'')+'" onclick="choose(\''+d.key+'\')">'+badge(d.icon,d.color)+d.name+'<span class="grow"></span>'+I(project.flows[d.key]?'circle-check':'plus')+'</button>'
 }
 $('#list').innerHTML=out||'<p>No matching packages</p>'
}
function choose(k){key=k;project.flows[k]??=structuredClone(def().defaults);step=2;code=false;file='flows.json';mobile(1);render()}
function selectStep(n){step=n;inspect();board();mobile(2)}
function removeFlow(){delete project.flows[key];key=Object.keys(project.flows)[0]||'';step=2;mobile(1);render()}
function nodes(){
 const p=conf(),d=def()
 return [
 ['Trigger',d.event?'zap':'terminal',d.event?(d.event==='guildMemberAdd'?'Member joins':'Member leaves'):'/'+p.cmd,'#52dcb0',d.event?'Discord server event':'Slash command',0],
 d.event&&['Condition','split',p.skip?'Skip bots':'Include bots','#ffbd62',p.skip?'Only continue for humans':'Continue for all members',1],
 ['Action',p.message?'send':d.icon,d.action,'#a596ff',p.target?(key==='auto-role'?'@':'# ')+p.target:'/'+p.cmd,2],
 ...p.extras.map((x,n)=>['Action',x.kind==='dm'?'mail':x.kind==='role'?'user-round-check':'send',x.kind==='dm'?'Direct message':x.kind==='role'?'Assign role':'Send message','#a596ff',x.kind==='dm'?'New member':x.target,n+3])
 ].filter(Boolean)
}
function board(){
 const p=conf(),d=def()
 $('nav').innerHTML='<div class="switch"><button class="'+(!code?'on':'')+'" onclick="code=false;board()">'+I('workflow')+'Flow</button><button class="'+(code?'on':'')+'" onclick="code=true;board()">'+I('code-xml')+'Code</button></div>'+(p?'<button class="outline" onclick="testFlow()">'+I('play')+' Test flow</button>':'')
 $('#zoom').innerHTML=code||!p?'':'<button title="Zoom out" onclick="zoom(-1)">'+I('minus')+'</button>'+scale*100+'%<button title="Zoom in" onclick="zoom(1)">'+I('plus')+'</button><button title="Reset view" onclick="zoom(0)">'+I('maximize')+'</button>'
 let c=$('#canvas')
 if(code){
 let files=generate(project)
 if(!files[file])file='flows.json'
 c.innerHTML='<div class="source"><select aria-label="File" onchange="file=this.value;board()">'+Object.keys(files).map(f=>'<option '+(f===file?'selected':'')+'>'+f+'</option>').join('')+'</select><pre>'+esc(files[file])+'</pre></div>';return
 }
 if(!p){c.innerHTML='<h2>Choose a package to start</h2>';return}
 c.innerHTML='<div class="flow" style="zoom:'+scale+'">'+nodes().map(([type,icon,title,color,desc,n],j)=>(j?'<div class="wire"></div>':'')+'<button style="--c:'+color+'" class="node '+(step===n?'selected':'')+'" onclick="selectStep('+n+')">'+badge(icon,color)+'<span><b>'+type+'</b><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></span>'+I('chevron-right')+'</button>').join('')+(d.event?'<div class="wire short"></div><button class="add" onclick="addStep()">'+I('plus')+' Add action</button>':'')+'</div>'
}
function zoom(dir){scale=dir?Math.min(1.5,Math.max(.5,Math.round((scale+dir*.1)*10)/10)):1;board()}
function addStep(){modal('Add action',['channel','dm','role'].map((s,i)=>i===2&&def().event!=='guildMemberAdd'?'':'<button class="wide outline" onclick="appendStep(\''+s+'\')">'+I(['send','mail','user-round-check'][i])+['Send channel message','Direct message','Assign role'][i]+'</button>').join(''))}
function appendStep(kind){const p=conf();step=2+p.extras.push({kind,target:kind==='role'?'Member':'general',message:kind==='role'?'':'Hello {user}!'});dialog.close();selectStep(step);save()}
const editing=()=>step>2?conf().extras[step-3]:conf()
function update(k,v){editing()[k]=v;save();board();preview();if(k==='embed'||k==='skip')inspect()}
function field(title,k,p,icon){return '<label>'+title+'<div class="input">'+I(icon)+'<input value="'+esc(p[k])+'" maxlength="'+(k==='cmd'?32:100)+'" oninput="update(\''+k+'\',this.value)"></div></label>'}
function toggle(title,k,p){return '<label class="line">'+title+'<input type="checkbox" '+(p[k]?'checked':'')+' onchange="update(\''+k+'\',this.checked)"></label>'}
function inspect(){
 const d=def(),p=conf(),a=$('article')
 a.innerHTML='<div class="line"><h2>'+I('sliders-horizontal')+' Properties</h2>'+(d?'<button title="Package settings" onclick="settings()">'+I('settings')+'</button>':'')+'</div>'
 if(!p)return
 const x=editing(),[type,icon,title,color]=nodes().find(n=>n[5]===step)
 let html='<div class="summary">'+badge(icon,color)+'<div><h3>'+esc(title)+'</h3><small>'+d.name+' · '+type+'</small></div></div>'
 const role=step===2?key==='auto-role':x.kind==='role'
 if(step===0)html+=field(d.event?'Setup command':'Command name','cmd',p,'terminal')+'<p>'+(d.event?'Server managers can use this command to override the default destination.':'Use lowercase letters, numbers, hyphens or underscores.')+'</p>'
 else if(step===1)html+=toggle('Skip bots','skip',p)+'<p>Ignore events for bot accounts.</p>'
 else{
 if(role||x.kind==='channel'||step===2&&d.event)html+=field(role?'Role name or ID':'Channel','target',x,role?'at-sign':'hash')
 if(!role&&(d.defaults.message||step>2)){
 html+='<label>Message<textarea maxlength="1800" oninput="update(\'message\',this.value)">'+esc(x.message)+'</textarea></label><div class="vars">'+['user','server','count','username'].map(k=>'<button onclick="insertVar(this.textContent)">{'+k+'}</button>').join('')+'</div>'
 if(step===2)html+=toggle('Send as embed','embed',x)
 html+='<div id="preview"></div>'
 }else if(!role)html+='<p>Run /'+esc(p.cmd)+' in Discord. '+({kick:'Choose a member to remove.',ban:'Choose a member to ban.',timeout:'Choose a member and duration in minutes.',poll:'Provide a question for a 👍 or 👎 vote.','clear-messages':'Choose 1–100 recent messages to delete.'}[key]||'')+'</p>'
 if(step>2)html+='<button class="danger" onclick="conf().extras.splice(step-3,1);step=2;render()">Remove action</button>'
 }
 a.innerHTML+=html;preview()
}
function insertVar(v){let t=$('textarea');t.setRangeText(v,t.selectionStart,t.selectionEnd,'end');t.focus();update('message',t.value)}
function sample(s){return esc(s).replaceAll('{user}','<mark>@Alex</mark>').replaceAll('{username}','Alex').replaceAll('{server}','Orbit HQ').replaceAll('{count}','128').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')}
function preview(){if(!$('#preview'))return
 $('#preview').innerHTML='<h4>'+I('eye')+' Live preview</h4><div class="chat"><img src="logo.svg" width="35"><div><strong>'+esc(project.name)+'</strong> <em>APP</em> <small>Today</small><div class="'+(conf().embed?'embed':'')+'">'+sample(editing().message)+'</div></div></div>'}

function settings(){modal(def().name+' settings',field(def().event?'Setup command':'Slash command','cmd',conf(),'terminal')+'<p>Use lowercase letters, digits, _ or -.</p><button class="danger" onclick="removeFlow();dialog.close()">Remove package</button>');dialog.querySelector('input').oninput=e=>{conf().cmd=e.target.value;render()}}
function testFlow(){modal('Test flow','<p>Simulate '+esc(def().name)+' locally as Alex in Orbit HQ.</p>'+(def().event?'<label class="line">Bot account<input type="checkbox" onchange="simulate(this.checked)"></label>':'')+'<div id="result"></div>');simulate(false)}
function simulate(bot){$('#result').innerHTML=nodes().map(([,icon,title,,desc,n])=>{
 if(bot&&conf().skip&&n>1)return ''
 const x=n>2?conf().extras[n-3]:conf()
 return '<p class="result">'+I(icon)+esc(title)+'<br>'+(bot&&conf().skip&&n===1?'Stopped here':esc(desc)+(n>=2&&x.message?'<br>'+sample(x.message):''))+'</p>'
}).join('')}
function help(){modal('Builder guide','<p>Select a package to add it. Select a trigger to name its slash command, a condition to filter events, or an action to edit the result. Use the gear in Properties to remove a package.</p><p>Drafts live in this browser. Export to keep a copy. This site never hosts your bot.</p><p>Create a dedicated app in the <a href="https://discord.com/developers/applications" target="_blank" rel="noopener">Discord Developer Portal</a>. Enable Server Members Intent for member events. Invite your bot with the permissions it needs.</p><p>Extract the ZIP, add your token to .env if needed, then run <code>npm install</code> and <code>npm start</code> with Node 24. Keep the process running. See README.md for details.</p>')}
$('#project').onclick=()=>modal('Bot projects',db.projects.map((p,i)=>'<button class="wide outline" onclick="switchTo('+i+')">'+I('bot')+esc(p.name)+(i===db.index?I('check'):'')+'</button>').join('')+'<label>Project name<input id="name" maxlength="32" value="'+esc(project.name)+'"></label><button class="outline" onclick="rename()">Rename</button> <button class="primary" onclick="newBot()">'+I('plus')+' New bot</button>')
function rename(){project.name=$('#name').value.trim()||'My Bot';dialog.close();render()}
function newBot(){modal('Create bot','<label>Bot token (optional)<input id="token" type="password" autocomplete="off" placeholder="Leave blank to configure later"></label><p>Only used for ZIP downloads in this session. Never committed.</p><label>Project name<input id="name" maxlength="32" placeholder="My Bot"></label><button class="primary" onclick="createBot()">Start building</button>')}
function createBot(){let t=$('#token').value.trim();if(!validToken(t))return;switchTo(db.projects.push({name:$('#name').value.trim()||'My Bot',flows:{}})-1);secret=t;mobile(0)}
function switchTo(i){secret='';git=null;project=db.projects[db.index=i];key=Object.keys(project.flows)[0]||'';step=2;code=false;dialog.close();render()}
function validToken(t){if(t&&!/^[\w.-]+$/.test(t)){alert('Invalid token characters');return false}return true}
function validate(){
 let names=new Set()
 if(!Object.keys(project.flows).length)return 'Add a package first.'
 for(const d of catalog){
 const p=project.flows[d.key];if(!p)continue
 if(!/^[a-z0-9_-]{1,32}$/.test(p.cmd)||names.has(p.cmd))return 'Check the slash command for '+d.name+'. Names must be unique and lowercase.'
 names.add(p.cmd)
 if(d.event&&!p.target.trim()||d.defaults.message&&!p.message.trim()||p.extras.some(x=>x.kind!=='dm'&&!x.target.trim()||x.kind!=='role'&&!x.message.trim()))return 'Fill in all fields in '+d.name+'.'
 }}
$('#export').onclick=()=>{const err=validate();if(err)return toast(err);if(git)return gitForm()
 modal('Export bot','<label>Bot token (optional)<input autocomplete="off" type="password" id="token" placeholder="Add later in .env"></label><p>If provided, the ZIP contains your private .env file. Keep it private. Git exports always exclude this file.</p><button class="primary wide" onclick="zip()">'+I('download')+'Download ZIP</button><button class="outline wide" onclick="gitForm()">'+I('git-branch')+'Connect Git repository</button><button class="wide" onclick="help()">How to run your bot</button>')
 $('#token').value=secret}
function zip(){
 let t=$('#token').value.trim();if(!validToken(t))return
 const bytes=fflate.zipSync(Object.fromEntries(Object.entries(generate(project,t)).map(([k,v])=>[k,fflate.strToU8(v)])))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));a.download=(project.name.replace(/[^\w-]/g,'-')||'bot')+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);dialog.close();secret='';toast('ZIP exported · See README.md for setup')
}
function gitForm(){
 modal('Save to Git','<select id="provider"><option>GitHub</option><option>GitLab</option></select><label>Repository<input id="repo" placeholder="owner/repository"></label><label>Branch<input id="branch" value="main"></label><label>Access token<input id="pat" type="password" autocomplete="off"></label><p>Use a dedicated initialized repository on GitHub.com (Contents read/write) or GitLab.com (project API access). Credentials stay in memory until switching bots or reloading. Commit replaces matching files under secretary-bot/ on this branch. Other files remain.</p><button class="primary wide" id="commit" onclick="commit()">Commit bot files</button><button class="wide" onclick="git=null;document.querySelector(\'#export\').click()">Disconnect and return to ZIP</button><p id="status"></p>')
 if(git)for(let k in git)$('#'+k).value=git[k]
}
async function commit(){
 const {provider,repo,branch,pat}=Object.fromEntries(['provider','repo','branch','pat'].map(k=>[k,$('#'+k).value.trim()]))
 const status=$('#status'),btn=$('#commit')
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||repo.split('/').some(s=>/^\.+$/.test(s))||!pat||!/^\w[\w./-]*$/.test(branch)||branch.includes('..'))return status.textContent='Check repository, branch and access token.'
 const gh=provider==='GitHub', enc=encodeURIComponent, root=gh?'https://api.github.com/repos/'+repo:'https://gitlab.com/api/v4/projects/'+enc(repo)+'/repository'
 async function api(path,data,method=data?'POST':'GET',optional=false){
 const r=await fetch(root+path,{method,redirect:'error',headers:{Authorization:'Bearer '+pat,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined})
 if(optional&&r.status===404)return false
 if(!r.ok)throw Error('Git request failed ('+r.status+'). Check permissions and branch.')
 return r.json()
 }
 btn.disabled=true;status.textContent='Committing…'
 try{
 const message='Update Secretary bot',entries=Object.entries(generate(project)).map(([k,v])=>['secretary-bot/'+k,v])
 if(gh){
 const head=await api('/commits/'+enc(branch))
 const tree=await api('/git/trees',{base_tree:head.commit.tree.sha,tree:entries.map(([path,content])=>({path,content,type:'blob',mode:'100644'}))})
 const result=await api('/git/commits',{message,tree:tree.sha,parents:[head.sha]})
 await api('/git/refs/heads/'+branch.split('/').map(enc).join('/'),{sha:result.sha,force:false},'PATCH')
 }else{
 const actions=await Promise.all(entries.map(async ([file_path,content])=>{
 const prev=await api('/files/'+enc(file_path)+'?ref='+enc(branch),null,'GET',true)
 return {file_path,content,action:prev?'update':'create',last_commit_id:prev.last_commit_id||undefined}
 }))
 await api('/commits',{branch,commit_message:message,actions})
 }
 if(status.isConnected){git={provider,repo,branch,pat};dialog.close()}toast('Committed to '+repo)
 }catch(e){status.textContent=e.message}finally{btn.disabled=false}
}
const login=$('#login')
function identity(){
 const user=sessionStorage.getItem('discordUser')
 login.title=user?'Sign out':'Sign in with Discord'
 login.innerHTML=discord+esc(user||'Sign in with Discord')
 login.onclick=async()=>{
 if(user){sessionStorage.removeItem('discordUser');identity();return}
 if(!/^\d+$/.test(DISCORD_CLIENT_ID))return modal('Discord sign-in','<p>The site owner needs to add a Discord application ID in config.js and register this redirect in the Discord Developer Portal.</p><code>'+esc(location.href.split(/[?#]/)[0])+'</code><p>You can build and export as a guest.</p><button class="primary" onclick="dialog.close()">Continue as guest</button>')
 const state=crypto.randomUUID();sessionStorage.setItem('state',state)
 const verifier=crypto.randomUUID()+crypto.randomUUID()
 sessionStorage.setItem('verifier',verifier)
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
 const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
 location.assign('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:DISCORD_CLIENT_ID,scope:'identify',response_type:'code',code_challenge:challenge,code_challenge_method:'S256',state,redirect_uri:location.href.split(/[?#]/)[0]}))
 }}
async function callback(){
 const params=new URLSearchParams(location.search)
 if(!params.has('code'))return
 history.replaceState(null,'',location.pathname)
 if(!params.get('state')||params.get('state')!==sessionStorage.getItem('state'))return toast('Invalid sign-in state')
 sessionStorage.removeItem('state')
 const verifier=sessionStorage.getItem('verifier')
 sessionStorage.removeItem('verifier')
 try{
 const token=await fetch('https://discord.com/api/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:DISCORD_CLIENT_ID,grant_type:'authorization_code',code:params.get('code'),code_verifier:verifier,redirect_uri:location.href})})
 if(!token.ok)throw Error()
 const r=await fetch('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+(await token.json()).access_token}})
 if(!r.ok)throw Error()
 sessionStorage.setItem('discordUser',(await r.json()).username);identity()}catch{toast('Discord sign-in failed')}
}
identity();callback();render()
