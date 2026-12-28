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
let category='All packages',query='',view='Packages',draft
const meta={
welcome:['hand','Greet new members with a personalized message.','#ffd659'],
goodbye:['door-open','Send a farewell when someone leaves.','#a999ff'],
'auto-role':['user-round-check','Give new members a role automatically.','#57e3b3'],
'custom-command':['terminal','Create your own slash commands and replies.','#65baff'],
kick:['user-round-minus','Remove a member from your server.','#ff9772'],
ban:['ban','Block a member from returning to the server.','#ff7382'],
timeout:['timer','Temporarily mute a member for a set duration.','#ffbd54'],
'clear-messages':['eraser','Bulk delete up to 100 recent messages.','#ed97d9'],
poll:['chart-no-axes-column','Start a poll with thumbs-up and down votes.','#ab91ff'],
'server-info':['info','Share server details and member counts.','#6ae4cb'],
avatar:['image',null,'#fea5d6'],ping:['activity',null,'#73bcff'],roll:['dices',null,'#efacff'],flip:['coins',null,'#ffd445'],user:['contact',null,'#7de3b9'],nickname:['pencil',null,'#81a8ff']}
const sorted=[...catalog].sort((a,b)=>Object.keys(meta).indexOf(a.key)-Object.keys(meta).indexOf(b.key))
const active=d=>project.flows[d.key],cmds=()=>catalog.filter(active).flatMap(d=>[active(d),...active(d).more||[]].map(x=>[d,x.cmd]))
function mobile(){}
const page=document.body.dataset.page
let dirty=false,demoIndex=0,replyIndex=0
const startKey=new URLSearchParams(location.search).get('package')
if(catalog.some(d=>d.key===startKey&&active(d)))key=startKey
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
function card(d,on,ic,color,desc){
 return '<section class="card"><div class="line">'+badge(ic,color)+(on?'<span class="tag">✓ Installed</span>':'<small>'+d.group+'</small>')+'</div><h3>'+d.name+'</h3><p>'+esc(desc||d.description||d.action)+'</p><button class="configure" onclick="'+(on?'edit':'install')+'(\''+d.key+'\')">'+(on?'Configure':'Install')+I(on?'arrow-right':'plus')+'</button></section>'
}
function install(k){enable(k,true);toast(catalog.find(d=>d.key===k).name+' installed. Open My bot to configure.')}
function uninstall(){
 if(!confirm('Remove '+def().name+' from this bot? Your saved settings will be kept for reinstall.'))return
 dirty=false;draft=null;enable(key,false)
}
function render(){
 save();if(dirty)$('#saved').textContent='Unsaved changes'
 if(page==='index'){
 $('#features').innerHTML=sorted.slice(0,4).map(d=>'<a href="packages.html?find='+encodeURIComponent(d.name)+'">'+badge(meta[d.key][0],meta[d.key][2])+'<h3>'+d.name+'</h3><p>'+meta[d.key][1]+'</p></a>').join('')
 demo(0);return
 }
 $('#project').innerHTML=I('bot')+'<span>'+esc(project.name)+'</span>'+I('chevron-down')
 $('#export').innerHTML=I('download')+'Export bot'
 if(page==='packages'){
 $('#compact').textContent=$('#grid').classList.contains('dense')?'Card view':'Compact view'
 $('#filters').innerHTML=[...new Set(['All packages','Installed',...catalog.map(d=>d.group)])].map(g=>'<button class="'+(category===g?'chosen':'')+'" onclick="category=this.textContent;render()">'+g+'</button>').join('')
 view='Packages';grid();return
 }
 const list=sorted.filter(active)
 if(!list.some(d=>d.key===key))key=list[0]?.key
 $('#total').textContent=list.length
 $('#installed').innerHTML=list.map(d=>'<button class="'+(d.key===key?'selected':'')+'" onclick="edit(\''+d.key+'\')">'+badge(meta[d.key]?.[0]||d.icon,meta[d.key]?.[2]||d.color)+d.name+'</button>').join('')
 if(!key){$('#panel').innerHTML='<h2>Your bot is empty</h2><p>Install a package to start building.</p><a href="packages.html" class="primary">Browse packages →</a>';$('#tabs').innerHTML=$('#samples').innerHTML=$('#preview').innerHTML='';return}
 if(!dirty){draft=structuredClone(conf());draft.more??=[];draft.color??='#f2eb16';replyIndex=0}
 if(!['Settings','Commands','Source code'].includes(view))view='Settings'
 $('#tabs').innerHTML=['Settings','Commands','Source code'].map(n=>'<button class="'+(view===n?'active':'')+'" onclick="view=this.textContent;render()">'+n+'</button>').join('')
 if(view==='Settings')drawSettings()
 else{$('#panel').innerHTML='<small>Saved configuration</small><div id="grid"></div>';grid();preview()}
}
function changed(){dirty=true;$('#saved').textContent='Unsaved changes'}
if(page==='packages')query=$('#search').value=new URLSearchParams(location.search).get('find')||''
if(page==='studio'){
 $('#panel').addEventListener('input',e=>{if(view==='Settings')changed()})
 $('#panel').addEventListener('click',e=>{if(e.target.closest('.vars button,.extra button,.wide'))changed()},true)
 $('#export').addEventListener('click',e=>{if(dirty){e.stopImmediatePropagation();toast('Save changes in Settings before exporting.')}},true)
 $('#project').addEventListener('click',e=>{if(dirty){e.stopImmediatePropagation();toast('Save changes in Settings before switching projects.')}},true)
}
function room(channel,body,bot,cmd=''){
 return '<div class="discord"><div class="dcBar"><span>#</span> '+esc(channel)+'<span class="grow"></span>'+I('users')+I('search')+'</div><div class="messages"><div class="day">Today</div>'+(cmd?'<div class="invoked">Alex used <mark>/'+esc(cmd)+'</mark></div>':'<div class="join">↪ &nbsp; <strong>Alex</strong> joined the server. <time>Today at 10:24 AM</time></div>')+'<div class="post"><div class="avatar">'+discord+'</div><div><strong>'+esc(bot)+'</strong> <em>✓ APP</em> <time>Today at 10:24 AM</time><div class="body">'+body+'</div></div></div></div><div class="compose">'+I('plus')+' Message #'+esc(channel)+'<span class="grow"></span>'+I('smile')+'</div></div>'
}
function demo(n){
 const demos=[['welcome','<div class="embed"><strong>Welcome to Orbit HQ! 👋</strong><br>Hey <mark>@Alex</mark>, you’re member <strong>#128</strong>.<br>Check out <mark>#rules</mark> and say hi in <mark>#general</mark>!</div>','','Welcome'],['polls','Which game should we play tonight?<div class="reactions">👍 &nbsp;12　 👎 &nbsp;3</div>','poll','Poll'],['general','Hey <mark>@Alex</mark>! Here’s the event schedule for this weekend.','schedule','Custom command']]
 let [channel,body,cmd]=demos[n]
 $('#demo').innerHTML='<div class="rail"><i>'+discord+'</i><i>O</i><i>+</i></div>'+room(channel,body,'Orbit Bot',cmd)
 $('#demos').innerHTML=demos.map((d,i)=>'<button class="'+(n===i?'selected':'')+'" onclick="demo('+i+')">'+d[3]+'</button>').join('')
}
function preview(){
 const a=[draft,...draft.more,...draft.extras]
 if(replyIndex>=a.length)replyIndex=0
 const x=a[replyIndex],d=def()
 const messages={kick:'Done.',ban:'Done.',timeout:'Done.','clear-messages':'Deleted 5 messages.',avatar:'Alex’s profile picture',ping:'Pong! 42 ms',roll:'🎲 You rolled 5',flip:'Heads!',nickname:'Nickname reset.',user:'Account created Mon Jul 01 2024 • Joined Fri Feb 07 2025',poll:'Game night this Friday?<div class="reactions">👍 8　👎 2</div>'}
 let html=sample(x.message||'')||messages[key]||''
 if(x.kind==='role'||key==='auto-role'&&x===draft)html='Role assigned to Alex · <mark>@'+esc(x.target)+'</mark>'
 else if(draft.embed&&x.message)html='<div class="embed" style="border-color:'+esc(draft.color)+'"><strong>'+esc(draft.title||'')+'</strong>'+(draft.title?'<br>':'')+html+'</div>'
 if(draft.private)html+='<br><time>Only you can see this</time>'
 $('#preview').innerHTML=room(x.kind==='dm'?'direct-message':(x.kind==='channel'||x===draft&&d.event&&key!=='auto-role')?x.target:'general',html,project.name,d.event?'':x.cmd)
 $('#samples').innerHTML=(a.length>1?'<select aria-label="Preview action" onchange="replyIndex=+this.value;preview()">'+a.map((o,i)=>'<option value="'+i+'" '+(i===replyIndex?'selected':'')+'>'+esc(o.cmd?'/'+o.cmd:(o.kind+' '+i))+'</option>').join('')+'</select>':'')+'<p>Simulated with sample server data. No Discord messages are sent.</p>'
}

function grid(){
 let html=''
 if(view==='Packages'){
 for(const d of sorted){
 const [ic,desc,color]=meta[d.key]||[d.icon,d.description,d.color],on=!!active(d)
 if(category==='Installed'?!on:category!=='All packages'&&category!==d.group)continue
 if(![d.name,d.group,desc,d.description,active(d)?.cmd||d.defaults.cmd].join(' ').toLowerCase().includes(query.toLowerCase()))continue
 html+=card(d,on,ic,color,desc)
 }
 }else if(view==='Commands'){
 html=cmds().map(([d,cmd])=>'<button class="row" onclick="edit(\''+d.key+'\')"><b>/'+esc(cmd)+'</b><span>'+d.name+'</span><small>'+(d.permission||'Everyone')+'</small>'+I('chevron-right')+'</button>').join('')
 }else{
 const files=generate(project)
 if(!files[file])file='flows.json'
 html='<div class="source"><select onchange="file=this.value;grid()">'+Object.keys(files).map(f=>'<option '+(f===file?'selected':'')+'>'+f+'</option>').join('')+'</select><pre>'+esc(files[file])+'</pre></div>'
 }
 $('#grid').innerHTML=html||'<p class="empty">'+(view==='Commands'?'Enable a package to add commands.':'No matching packages. Try another filter.')+'</p>'
}
function enable(k,on){
 project.off??={}
 if(on){project.flows[k]=project.flows[k]||project.off[k]||structuredClone(catalog.find(d=>d.key===k).defaults);delete project.off[k]}
 else{project.off[k]=project.flows[k];delete project.flows[k]}
 render()
}
function input(title,k,obj='draft',max=100){return '<label>'+title+'<input maxlength="'+max+'" value="'+esc(objValue(obj)[k])+'" oninput="'+obj+'.'+k+'=this.value;preview()"></label>'}
function objValue(s){return s==='draft'?draft:draft[s.split('.')[1].split('[')[0]][parseInt(s.split('[')[1])]}
function check(title,k){return '<label class="line">'+title+'<input type="checkbox" '+(draft[k]?'checked':'')+' onchange="draft.'+k+'=this.checked;drawSettings()"></label>'}
function message(obj='draft'){return '<label>Message<textarea maxlength="1800" oninput="'+obj+'.message=this.value;preview()">'+esc(objValue(obj).message)+'</textarea></label><div class="vars">'+['user','username','server','count'].map(k=>'<button onclick="insert(this)">{'+k+'}</button>').join('')+'</div>'}
function insert(btn){let t=btn.parentElement.previousElementSibling.querySelector('textarea');if(t.value.length+btn.textContent.length>1800)return;t.setRangeText(btn.textContent,t.selectionStart,t.selectionEnd,'end');t.oninput();t.focus()}
function edit(k){if(page!=='studio')return location.assign('studio.html?package='+k);if(dirty&&!confirm('Discard unsaved changes?'))return;dirty=false;key=k;view='Settings';history.replaceState(null,'',location.pathname+'?package='+k);render()}
function drawSettings(){
 const d=def(),p=draft,custom=key==='custom-command'
 let s='<p>'+esc(meta[key]?.[1]||d.description||d.action)+'</p>'+input(d.event?'Setup command':'Slash command','cmd','draft',32)+'<small>/'+esc(p.cmd)+' · '+(d.permission||'Everyone')+'</small>'
 if(d.event)s+=input(key==='auto-role'?'Role name or ID':'Channel name or ID','target')+check('Skip bot accounts','skip')
 if(d.defaults.message){
 s+=message()+check('Send as embed','embed')
 if(p.embed)s+=input('Embed title (optional)','title')+'<label class="line">Accent color<input type="color" value="'+p.color+'" oninput="draft.color=this.value;preview()"></label>'

 }
 if(!d.event&&!['poll','kick','ban','timeout','clear-messages'].includes(key))s+=check('Only the command user sees replies','private')
 if(custom||d.event){
 const a=custom?'more':'extras'
 p[a].forEach((x,i)=>{
 let ref='draft.'+a+'['+i+']'
 s+='<div class="extra"><div class="line"><b>'+(custom?'Command':({role:'Assign role',channel:'Channel message',dm:'Direct message'})[x.kind])+'</b><button aria-label="Remove" onclick="draft.'+a+'.splice('+i+',1);drawSettings()">'+I('trash-2')+'</button></div>'
 if(custom)s+=input('Slash command','cmd',ref,32)
 else if(x.kind!=='dm')s+=input(x.kind==='role'?'Role name or ID':'Channel name or ID','target',ref)
 if(x.kind!=='role')s+=message(ref)
 s+='</div>'
 })
 s+=custom?'<button class="outline wide" onclick="draft.more.push({cmd:\'\',message:\'\'});drawSettings()">+ Add command</button>':'<div class="vars">'+['channel','dm',...(d.event==='guildMemberAdd'?['role']:[])].map((k,i)=>'<button onclick="draft.extras.push({kind:\''+k+'\',message:\'\',target:\'\'});drawSettings()">+ '+['Message','DM','Role'][i]+'</button>').join('')+'</div>'
 }
 $('#panel').innerHTML='<h2>'+d.name+'</h2>'+s+'<p id="warning"></p><div class="line bottom"><button onclick="uninstall()">Uninstall</button><button class="primary" onclick="applySettings()">Save changes</button></div>'
 preview()
}
function applySettings(){
 const before=conf()
 project.flows[key]=draft
 const error=validate()
 if(error){if(before)project.flows[key]=before;else delete project.flows[key];$('#warning').textContent=error;return}
 if(project.off)delete project.off[key]
 dirty=false;render();toast(def().name+' settings saved')
}
function help(){modal('How it works','<p>1. Install packages in the library. Open My bot to edit settings and preview replies. Save changes for each package.</p><p>2. Select Export bot and download a ZIP or commit to your repository. Projects stay in this browser, even when signed in.</p><p>3. Create a dedicated Discord application. Enable Server Members Intent for join and leave events. Invite the bot with the necessary permissions. Use role and channel names without @ or #, or use numeric IDs. Only assign safe roles.</p><p>Extract the ZIP, add your token to .env and run npm install followed by npm start using Node 24. Keep the process running. Read README.md for details.</p>')}



function sample(s){return esc(s).replaceAll('{user}','<mark>@Alex</mark>').replaceAll('{username}','Alex').replaceAll('{server}','Orbit HQ').replaceAll('{count}','128').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')}
$('#project').onclick=()=>modal('Bot projects',db.projects.map((p,i)=>'<button class="wide outline" onclick="switchTo('+i+')">'+I('bot')+esc(p.name)+(i===db.index?I('check'):'')+'</button>').join('')+'<label>Project name<input id="name" maxlength="32" value="'+esc(project.name)+'"></label><button class="outline" onclick="rename()">Rename</button> <button class="primary" onclick="newBot()">'+I('plus')+' New bot</button>')
function rename(){project.name=$('#name').value.trim()||'My Bot';dialog.close();render()}
function newBot(){modal('Create bot','<label>Project name<input id="name" maxlength="32" placeholder="My Bot"></label><p>You can add your optional bot token when exporting a ZIP.</p><button class="primary" onclick="createBot()">Start building</button>')}
function createBot(){switchTo(db.projects.push({name:$('#name').value.trim()||'My Bot',flows:{}})-1);location.assign('packages.html')}
function switchTo(i){dirty=false;draft=null;category='All packages';view='Packages';query='';$('#search').value='';secret='';git=null;project=db.projects[db.index=i];key=Object.keys(project.flows)[0]||'';step=2;code=false;dialog.close();render()}
function validToken(t){if(t&&!/^[\w.-]+$/.test(t)){alert('Invalid token characters');return false}return true}
function validate(){
 let names=new Set()
 if(!Object.keys(project.flows).length)return 'Add a package first.'
 for(const d of catalog){
 const p=project.flows[d.key];if(!p)continue
 if(!/^[a-z0-9_-]{1,32}$/.test(p.cmd)||names.has(p.cmd))return 'Check the slash command for '+d.name+'. Names must be unique and lowercase.'
 names.add(p.cmd)
 for(const x of p.more||[]){
 if(!/^[a-z0-9_-]{1,32}$/.test(x.cmd)||names.has(x.cmd)||!x.message.trim())return 'Use unique lowercase command names and fill in every message.'
 names.add(x.cmd)}
 if(names.size>100)return 'Discord allows at most 100 slash commands.'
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
 if(!/^\d+$/.test("1587025126099124316"))return modal('Discord sign-in','<p>The site owner needs to add a Discord application ID in config.js and register this redirect in the Discord Developer Portal.</p><code>'+esc(location.href.split(/[?#]/)[0])+'</code><p>You can build and export as a guest.</p><button class="primary" onclick="dialog.close()">Continue as guest</button>')
 const state=crypto.randomUUID();sessionStorage.setItem('state',state)
 const verifier=crypto.randomUUID()+crypto.randomUUID()
 sessionStorage.setItem('verifier',verifier)
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
 const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
 sessionStorage.setItem('returnPage',location.pathname+location.search);location.assign('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:"1587025126099124316",scope:'identify',response_type:'code',code_challenge:challenge,code_challenge_method:'S256',state,redirect_uri:location.origin+'/'}))
 }}
async function callback(){
 const params=new URLSearchParams(location.search)
 if(params.has('error')){history.replaceState(null,'',location.pathname);return toast('Sign-in canceled. You can continue as a guest.')}if(!params.has('code'))return
 history.replaceState(null,'',location.pathname)
 if(!params.get('state')||params.get('state')!==sessionStorage.getItem('state'))return toast('Invalid sign-in state')
 sessionStorage.removeItem('state')
 const verifier=sessionStorage.getItem('verifier')
 sessionStorage.removeItem('verifier')
 try{
 const token=await fetch('https://discord.com/api/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:"1587025126099124316",grant_type:'authorization_code',code:params.get('code'),code_verifier:verifier,redirect_uri:location.origin+'/'})})
 if(!token.ok)throw Error()
 const r=await fetch('https://discord.com/api/v10/users/@me',{headers:{Authorization:'Bearer '+(await token.json()).access_token}})
 if(!r.ok)throw Error()
 sessionStorage.setItem('discordUser',(await r.json()).username);identity();const path=sessionStorage.getItem('returnPage');sessionStorage.removeItem('returnPage');if(path&&/^\/(studio|packages)(\.html)?(\?|$)/.test(path))location.replace(path)}catch{toast('Discord sign-in failed')}
}
identity();callback();render()
