const $=s=>document.querySelector(s),I=n=>icons[n]||'',esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const discord='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M20 4.8a19 19 0 0 0-4.6-1.5l-.6 1.3a18 18 0 0 0-5.6 0l-.7-1.3A19 19 0 0 0 4 4.8C1 9.3.2 13.6.6 17.7A19 19 0 0 0 6.3 21l1.2-2-1.9-1 .5-.4c3.8 1.8 8 1.8 11.8 0l.5.4-1.9 1 1.2 2a19 19 0 0 0 5.7-3.3C24 13 22.6 8.7 20 4.8M8 15c-2.7 0-2.7-5 0-5s2.7 5 0 5m8 0c-2.7 0-2.7-5 0-5s2.7 5 0 5"/></svg>'
const fresh=name=>({name,flows:{}})
let db={projects:[fresh('Orbit Bot')],index:0},project=db.projects[db.index],key=Object.keys(project.flows)[0]||'welcome',step=2,scale=1,code=false,file='flows.json',timer,secret='',git=null
const def=()=>catalog.find(d=>d.key===key),conf=()=>project.flows[key],dialog=$('dialog')
const badge=(n,c)=>'<i style="--c:'+c+'">'+I(n)+'</i>'
// Native close releases focus immediately. Only delay removing the painted content.
function afterExit(el,cleanup){
 const fades=el.getAnimations().filter(a=>a.transitionProperty==='opacity')
 Promise.allSettled(fades.map(a=>a.finished)).then(cleanup)
}
function toast(t){
 const el=$('#toast')
 clearTimeout(timer)
 el.classList.remove('leaving')
 el.textContent=t
 timer=setTimeout(()=>{
  el.classList.add('leaving')
  afterExit(el,()=>{if(el.classList.contains('leaving'))el.textContent=''})
 },3500)
}

function modal(title,html){dialog.innerHTML='<div class="line"><h2>'+title+'</h2><button onclick="dialog.close()" aria-label="Close">'+I('x')+'</button></div>'+html;dialog.showModal()}
dialog.addEventListener('close',()=>afterExit(dialog,()=>{if(!dialog.open)dialog.replaceChildren()}))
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
if(page==='studio'){
 document.body.classList.toggle('legacyView',location.search.includes('legacy=1'))
 $('#tokensTool').innerHTML=I('braces')+'<span>Placeholders</span>'
 $('#previewBot').innerHTML=I('play')+'<span>Preview</span>'
 $('#workspaceMenu').addEventListener('click',()=>$('#workspaceMenu').hidePopover())
}
const includePackages=page==='packages'||new URLSearchParams(location.search).get('legacy')==='1'
const exportFiles=(bot,token='')=>generate(bot,token,includePackages)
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
 save();if(dirty)indicator()
 if(page==='index'){
 $('#features').innerHTML=sorted.slice(0,4).map(d=>'<a href="packages.html?find='+encodeURIComponent(d.name)+'">'+badge(meta[d.key][0],meta[d.key][2])+'<h3>'+d.name+'</h3><p>'+meta[d.key][1]+'</p></a>').join('')
 demo(0);return
 }
 $('#project').innerHTML=I('bot')+'<span>'+esc(project.name)+'</span>'+I('chevron-down')
 $('#export').innerHTML=I('download')+'<span>Export bot</span>'
 if(page==='packages'){
 $('#compact').textContent=$('#grid').classList.contains('dense')?'Card view':'Compact view'
 $('#filters').innerHTML=[...new Set(['All packages','Installed',...catalog.map(d=>d.group)])].map(g=>'<button class="'+(category===g?'chosen':'')+'" onclick="category=this.textContent;render()">'+g+'</button>').join('')
 view='Packages';grid();return
 }
 if(page==='studio'&&!location.search.includes('legacy=1')){document.querySelector('.desk').hidden=true;document.querySelector('.fsm').hidden=false;workspace();return}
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
function changed(){dirty=true;indicator()}
if(page==='packages')query=$('#search').value=new URLSearchParams(location.search).get('find')||''
if(page==='studio'&&$('#panel')){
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
 const files=exportFiles(project)
 if(!files[file])file='machines.json'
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
function edit(k){if(page!=='studio')return location.assign('studio.html?legacy=1&package='+k);if(dirty&&!confirm('Discard unsaved changes?'))return;dirty=false;key=k;view='Settings';history.replaceState(null,'',location.pathname+'?package='+k);render()}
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
 dirty=false;render();toast(def().name+' updated')
}
function help(){modal('How it works','<p>1. Create a command in Studio. Add fields to Home, actions to State 2 and a subfunction for a named lookout.</p><p>2. Select Export bot and download a ZIP or commit to your repository. Your projects are saved to your Discord account.</p><p>3. Create a dedicated Discord application. Enable Server Members Intent for join and leave events. Invite the bot with the necessary permissions. Use role and channel names without @ or #, or use numeric IDs. Only assign safe roles.</p><p>Extract the ZIP, add your token to .env and run npm install followed by npm start using Node 24. Keep the process running. Read README.md for details.</p>')}



function sample(s){return esc(s).replaceAll('{user}','<mark>@Alex</mark>').replaceAll('{username}','Alex').replaceAll('{server}','Orbit HQ').replaceAll('{count}','128').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')}
$('#project').onclick=()=>modal('Bot projects',db.projects.map((p,i)=>'<button class="wide outline" onclick="switchTo('+i+')">'+I('bot')+esc(p.name)+(i===db.index?I('check'):'')+'</button>').join('')+'<label>Project name<input id="name" maxlength="32" value="'+esc(project.name)+'"></label><button class="outline" onclick="rename()">Rename</button> <button class="primary" onclick="newBot()">'+I('plus')+' New bot</button>')
function rename(){project.name=$('#name').value.trim()||'My Bot';dialog.close();render()}
function newBot(){modal('Create bot','<label>Project name<input id="name" maxlength="32" placeholder="My Bot"></label><p>You can add your optional bot token when exporting a ZIP.</p><button class="primary" onclick="createBot()">Start building</button>')}
async function createBot(){switchTo(db.projects.push({name:$('#name').value.trim()||'My Bot',flows:{}})-1);await saving;if(!failed)location.assign('studio.html')}
function switchTo(i){dirty=false;draft=null;category='All packages';view='Packages';query='';$('#search').value='';secret='';git=null;project=db.projects[db.index=i];key=Object.keys(project.flows)[0]||'';step=2;code=false;dialog.close();render()}
function validToken(t){if(t&&!/^[\w.-]+$/.test(t)){alert('Invalid token characters');return false}return true}
function validate(){
 let names=new Set()
 if((!includePackages||!Object.keys(project.flows).length)&&!project.machines?.length)return 'Create a command first.'
 for(const c of project.machines||[]){
 if(!/^[a-z0-9_-]{1,32}$/.test(c.name)||names.has(c.name)||c.description.length>100)return 'Check command name or description: '+c.name
 names.add(c.name)
 if(!c.admin&&!c.permissions?.includes('ManageGuild')&&c.tracks[0].commandScope==='Global')return 'Enable Admin only for global command outputs.'
 const fields=new Set()
 for(const t of c.tracks)for(const s of t.states)for(const a of s.actions){
 if(a.disabled)continue
 const problem=actionProblem(c,a,t===c.tracks[0])
 if(problem)return '/'+c.name+' · '+problem
 if(a.type==='Get field'){
 if(!/^[a-z0-9_-]{1,32}$/.test(a.field)||fields.has(a.field)||a.description.length>100||fields.size>=25)return 'Check field names and descriptions on /'+c.name
 fields.add(a.field)}
 if('variable' in a&&(!a.variable.trim()||a.variable.length>100))return 'A variable needs a name.'
 if('lookout' in a&&(!a.lookout.trim()||!watchNames().includes(a.lookout)))return 'Choose a named lookout in /'+c.name
 if('message'in a&&!a.message.trim()&&a.type!=='Get lookout')return 'A message is empty in '+s.name
 }}
 if(names.size>100)return 'Discord supports up to 100 slash commands.'
 if(!includePackages)return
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
$('#export').onclick=()=>{const err=validate();if(err)return toast(err);if(git)return advancedGit()
 modal('Export bot','<label>Bot token (optional)<input autocomplete="off" type="password" id="token" placeholder="Add later in .env"></label><p>If provided, the ZIP contains your private .env file. Keep it private. Git exports always exclude this file.</p><button class="primary wide" onclick="zip()">'+I('download')+'Download ZIP</button><button class="outline wide" onclick="gitForm()">'+I('git-branch')+'Connect Git repository</button><button class="wide" onclick="help()">How to run your bot</button>')
 $('#token').value=secret}
function zip(){
 let t=$('#token').value.trim();if(!validToken(t))return
 const bytes=fflate.zipSync(Object.fromEntries(Object.entries(exportFiles(project,t)).map(([k,v])=>[k,fflate.strToU8(v)])))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));a.download=(project.name.replace(/[^\w-]/g,'-')||'bot')+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);dialog.close();secret='';toast('ZIP exported · See README.md for setup')
}
function advancedGit(){
 modal('Save to Git','<select id="provider"><option>GitHub</option><option>GitLab</option></select><label>Repository<input id="repo" placeholder="owner/repository"></label><label>Branch<input id="branch" value="main"></label><label>Access token<input id="pat" type="password" autocomplete="off"></label><p>Use a dedicated initialized repository on GitHub.com (Contents read/write) or GitLab.com (project API access). Credentials stay in memory until switching bots or reloading. This writes to the repository root and replaces matching files including README.md and package.json. Other files remain.</p><button class="primary wide" id="commit" onclick="commit()">Commit bot files</button><button class="wide" onclick="git=null;delete project.remote;save();document.querySelector(\'#export\').click()">Disconnect and return to ZIP</button><p id="status"></p>')
 
 const saved=git||project.remote
 if(saved)for(const k of ['provider','repo','branch','pat'])$('#'+k).value=saved[k]||''
 $('#commit').insertAdjacentHTML('beforebegin','<button class="outline wide" onclick="gitList()">Browse GitHub repositories</button><button class="outline wide" onclick="remember()">Remember repository</button>')
 
}
async function commit(){
 const error=validate();if(error)return $('#status').textContent=error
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
 const message='V. '+project.name.trim(),entries=Object.entries(exportFiles(project))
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
 if(status.isConnected){git={provider,repo,branch,pat};project.remote={provider,repo,branch};save();dialog.close()}toast('Committed to '+repo)
 }catch(e){status.textContent=e.message}finally{btn.disabled=false}
}
const login=$('#login'),params=new URLSearchParams(location.search)
let signed=false,revision=0,last='',pending=false,failed='',saving
function indicator(){
 const s=$('#saved')
 if(page==='studio'){
  const label=failed?'Retry save':dirty?'Unsaved':pending?'Saving…':'Saved'
  s.dataset.status=failed?'error':dirty?'dirty':pending?'busy':'saved'
  s.title=failed|| (dirty?'Save changes in Settings':pending?'Saving changes…':'All changes saved to your account')
  s.setAttribute('aria-label',s.title)
  s.innerHTML=I(failed?'rotate-ccw':dirty?'pencil':pending?'rotate-ccw':'cloud-check')+'<span>'+label+'</span>'
  s.disabled=!failed
  s.onclick=failed?()=>{failed='';save()}:null
  return
 }
 s.textContent=failed|| (dirty?'Unsaved changes':pending?'Saving…':'✓ Cloud saved')
 s.onclick=failed?()=>{failed='';save()}:null
}
function save(){
 if(!signed||page==='index')return
 if(pending||JSON.stringify(db)===last){indicator();return}
 pending=true;failed='';indicator()
 saving=(async()=>{
 try{
 while(last!==JSON.stringify(db)){
 const current=JSON.stringify(db)
 const res=await fetch('/api/projects',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,db:JSON.parse(current)})})
 if(!res.ok)throw Error(res.status===409?'Newer changes exist. Reload before editing.':res.status===401?'Session expired. Sign in again.':'Save failed. Click to retry.')
 revision=(await res.json()).revision;last=current
 }
 }catch(e){failed=e.message;toast(failed)}
 finally{pending=false;indicator()}
 })()
}
window.addEventListener('beforeunload',e=>{if(pending||failed){e.preventDefault();e.returnValue=''}})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
document.addEventListener('click',async e=>{
 const a=e.target.closest('a[href]')
 if(!a||!pending)return
 e.preventDefault();await saving;if(!failed)location.assign(a.href)
})
function gitList(){
 const pat=$('#pat').value.trim(),out=$('#status')
 if($('#provider').value!=='GitHub'||!pat){out.textContent='Select GitHub and enter a fine-grained access token first.';return}
 out.textContent='Loading repositories…'
 fetch('https://api.github.com/user/repos?per_page=100&sort=pushed',{headers:{Authorization:'Bearer '+pat},redirect:'error'}).then(async r=>{
 if(!r.ok)throw Error()
 const repos=(await r.json()).filter(x=>x.permissions?.push)
 if(!repos.length){out.textContent='No writable repositories found.';return}
 out.innerHTML='<select id="repos"><option value="">Choose a repository</option>'+repos.map((r,i)=>'<option value="'+i+'">'+esc(r.full_name)+'</option>').join('')+'</select>'
 out.querySelector('select').onchange=e=>{const r=repos[e.target.value];if(r){$('#repo').value=r.full_name;$('#branch').value=r.default_branch}}
 }).catch(()=>out.textContent='Unable to load repositories. Check your token permissions.')
}
function remember(){
 const provider=$('#provider').value,repo=$('#repo').value.trim(),branch=$('#branch').value.trim()
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!branch)return $('#status').textContent='Enter the repository and branch.'
 project.remote={provider,repo,branch};git=null;save();dialog.close();toast('Repository selected. Enter a token when committing.')
}
function signPrompt(){
 modal('Sign in to build','<p>Use Discord to access your bots and save their settings across devices.</p><button class="wide primary" onclick="location.assign(\'/api/login?next='+ (params.get('next')==='studio'?'studio':'packages')+'\')">'+discord+'Sign in with Discord</button>')
}
async function start(){
 login.innerHTML=discord+' Sign in with Discord'
 login.onclick=()=>location.assign('/api/login?next=studio')
 if(page==='index'){
 render()
 const note=params.get('notice')
 if(note==='signin')signPrompt()
 else if(note)toast(note==='storage'?'Project storage is unavailable.':'Discord sign-in failed. Please try again.')
 }
 try{
 const response=await fetch('/api/projects',{cache:'no-store'})
 if(response.status===401){if(page!=='index')location.replace('/?notice=signin');return}
 if(!response.ok)throw Error()
 const result=await response.json()
 signed=true;login.innerHTML=discord+esc(result.user)
 login.onclick=()=>modal('Your account','<p>Signed in as '+esc(result.user)+'</p><button class="outline wide" onclick="logout()">Sign out</button>')
 if(page==='index')return
 revision=result.revision
 if(result.db){db=result.db;last=JSON.stringify(db)}
 project=db.projects[db.index];key=catalog.some(d=>d.key===startKey&&active(d))?startKey:Object.keys(project.flows)[0]
 render()
 document.querySelector('main').hidden=false
 const link=document.createElement('button');link.className='outline gitlink';link.title='GitHub';link.setAttribute('aria-label','GitHub');link.innerHTML=(page==='studio'?I('git-branch'):'')+'<span>GitHub</span>';link.onclick=gitForm;($('#previewBot')||$('#export')).before(link)
 if(params.has('github')){
  history.replaceState(null,'',location.pathname)
  gitForm(params.get('github'))
  return
 }
 if(!result.db&&localStorage.getItem('secretary-v1'))modal('Local projects found','<p>Import the previous drafts from this browser into your Discord account? Only do this if they are yours.</p><button class="primary" onclick="importDrafts()">Import drafts</button>')
 }catch{if(page!=='index')modal('Unable to load projects','<button onclick="location.reload()">Retry</button>')}
}
function importDrafts(){
 const local=JSON.parse(localStorage.getItem('secretary-v1'))
 if(!local?.projects?.length)return
 db.projects.push(...local.projects);switchTo(1)
}
async function logout(){
 await saving
 if(failed||dirty)return toast('Save your changes first.')
 const r=await fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
 if(r.ok||r.status===401)location.replace('/')
}
start()

async function githubApi(route,body){
 const res=await fetch('/api/github/'+route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Please sign in again.')
 if(route!=='repos'&&data.connected===false)throw Error('Reconnect GitHub to continue.')
 return data
}
async function gitForm(retry=false){
 modal('GitHub','<div id="ghPanel">Loading repositories…</div><p id="ghNotice" role="status"></p><button class="ghAdvanced" onclick="advancedGit()">'+I('settings-2')+' Advanced connection options '+I('chevron-right')+'</button>')
 const panel=$('#ghPanel'),notice=$('#ghNotice')
 try{
  const data=await githubApi('repos')
  if(!panel.isConnected)return
  if(!data.configured){panel.textContent='GitHub sign-in needs one-time setup by the site owner. ZIP export and manual connections are available.';return}
  if(!data.connected){
   panel.innerHTML='<div class="ghConnect">'+I('git-branch')+'<h3>Connect your repository</h3><p>Choose which repositories Studio can access on GitHub. You decide when to commit.</p></div><button class="primary wide">Connect GitHub '+I('arrow-up-right')+'</button>'
   const issues={
    denied:'GitHub access was declined.',
    expired:'This sign-in attempt was used, expired or started in another Discord session. Start a new connection here.',
    missing_state:'GitHub returned without the sign-in state. Use the callback URL for authorization, not as the app setup URL.',
    missing_code:'No authorization code was returned. Check the GitHub App callback URL.',
    incorrect_client_credentials:'GitHub rejected the client ID or secret. Check GH_CLIENT_ID and GH_CLIENT_SECRET from the same GitHub App in Cloudflare Production.',
    redirect_uri_mismatch:'Set the GitHub App callback URL to https://buildabot.thesecretary.xyz/api/github/callback',
    bad_verification_code:'GitHub rejected the code or verifier. Start a new connection in this tab.',
    bad_verification_code_verifier:'GitHub could not verify this login. Start a fresh connection.',
    unverified_user_email:'Verify your GitHub account email before connecting.',
    exchange:'GitHub did not issue an access token. Check the GitHub App credentials and callback URL.',
    service:'The token exchange or session save failed. Check Cloudflare Worker logs and the DB binding.',
    connected:'Your GitHub session is no longer available. Reconnect to refresh it.'
   }
   if(typeof retry==='string')notice.textContent=Object.hasOwn(issues,retry)?issues[retry]:'GitHub connection failed. Start a new connection.'

   panel.querySelector('button').onclick=async()=>{
    save();await saving
    if(failed||dirty)return notice.textContent='Save your edits before leaving Studio.'
    location.assign('/api/github/connect')
   }
   return
  }
  const {repos,install,user}=data
  panel.innerHTML='<div class="ghAccount"><i>'+I('git-branch')+'</i><span><b>@'+esc(user)+'</b><small>Connected</small></span><button id="ghOff">Disconnect</button></div><div class="ghManage"><a target="_blank" rel="noopener noreferrer" href="'+esc(install)+'">Manage access '+I('arrow-up-right')+'</a><button title="Reload repositories" onclick="gitForm()">'+I('rotate-ccw')+' Refresh</button></div>'
  $('#ghOff').onclick=async()=>{
   try{await githubApi('disconnect',{});git=null;await gitForm()}catch(e){notice.textContent=e.message}
  }
  if(!repos.length){notice.textContent='Install the app on a repository with an initial commit, then click Refresh.';return}
  panel.insertAdjacentHTML('beforeend','<div class="ghDestination"><label>Repository<select id="ghRepo">'+repos.map(r=>'<option>'+esc(r.name)+'</option>').join('')+'</select></label><label>Branch<select id="ghBranch"></select></label></div><div class="ghSummary">'+I('git-branch')+'<span>Commit message<b>V. '+esc(project.name)+'</b></span></div><p class="ghWarning">'+I('info')+'<span>Matching files at the repository root will be replaced, including README.md and package.json. Your .env stays private.</span></p><div class="ghActions"><button id="ghSave" class="outline">Remember selection</button><button id="ghPush" class="primary">'+I('arrow-up-right')+' Commit bot files</button></div>')
  const repo=$('#ghRepo'),branch=$('#ghBranch'),push=$('#ghPush'),remember=$('#ghSave')
  if(repos.some(r=>r.name===project.remote?.repo))repo.value=project.remote.repo
  const selection=()=>({provider:'GitHub',repo:repo.value,branch:branch.value})
  repo.onchange=async()=>{
   const current=repo.value
   push.disabled=remember.disabled=true;branch.replaceChildren();notice.textContent='Loading branches…'
   try{
    const {branches}=await githubApi('branches?repo='+encodeURIComponent(current))
    if(repo.value!==current)return
    const preferred=project.remote?.repo===current?project.remote.branch:repos[repo.selectedIndex].branch
    for(const name of branches)branch.add(new Option(name,name,false,name===preferred))
    push.disabled=remember.disabled=!branches.length
    notice.textContent=branches.length?'':'Add a README on GitHub to initialize this repository, then refresh.'
   }catch(e){notice.textContent=e.message}
  }
  remember.onclick=()=>{project.remote=selection();save();dialog.close();toast('Repository selected')}
  push.onclick=async()=>{
   const error=validate()
   if(error)return notice.textContent=error
   const remote=selection(),bot=project
   push.disabled=remember.disabled=repo.disabled=branch.disabled=true;notice.textContent='Committing…'
   try{
    const files=exportFiles(bot)
    delete files['.env']
    const {sha}=await githubApi('commit',{...remote,files,botName:bot.name})
    if(!sha)throw Error('Commit could not be verified.')
    bot.remote=remote;save()
    notice.innerHTML='<a target="_blank" rel="noopener noreferrer" href="https://github.com/'+esc(remote.repo)+'/commit/'+esc(sha)+'">View commit '+esc(sha.slice(0,7))+' ↗</a>'
   }catch(e){notice.textContent=e.message}
   finally{push.disabled=remember.disabled=repo.disabled=branch.disabled=false}
  }
  await repo.onchange()
 }catch(e){panel.textContent='GitHub unavailable. Please retry.';notice.textContent=e.message}
}
