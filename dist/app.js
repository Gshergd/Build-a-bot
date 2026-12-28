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
function render(){
 save()
 $('#project').innerHTML='<span>'+esc(project.name)+'</span>'+I('chevron-down')
 $('#export').innerHTML=I('download')+'Export bot'
 $('#stats').innerHTML=I('blocks')+Object.keys(project.flows).length+(Object.keys(project.flows).length===1?' package':' packages')+' enabled <span>·</span> '+I('terminal')+cmds().length+(cmds().length===1?' command':' commands')
 $('#tabs').innerHTML=['Packages','Commands','Source code'].map((n,i)=>'<button class="'+(view===n?'active':'')+'" onclick="view=this.textContent;render()">'+I(['blocks','terminal','code-xml'][i])+n+'</button>').join('')
 $('#tools').hidden=view!=='Packages'
 $('#compact').textContent=$('#grid').classList.contains('dense')?'Card view':'Compact view'
 $('#filters').innerHTML=[...new Set(['All packages','Enabled',...catalog.map(d=>d.group)])].map(g=>'<button class="'+(category===g?'chosen':'')+'" onclick="category=this.textContent;render()">'+esc(g)+'</button>').join('')
 grid()
}
function grid(){
 let html=''
 if(view==='Packages'){
 for(const d of sorted){
 const [ic,desc,color]=meta[d.key]||[d.icon,d.description,d.color],on=!!active(d)
 if(category==='Enabled'?!on:category!=='All packages'&&category!==d.group)continue
 if(![d.name,d.group,desc,d.description,active(d)?.cmd||d.defaults.cmd].join(' ').toLowerCase().includes(query.toLowerCase()))continue
 html+='<section class="card"><div class="line">'+badge(ic,color)+'<input aria-label="Enable '+esc(d.name)+'" type="checkbox" '+(on?'checked':'')+' onchange="enable(\''+d.key+'\',this.checked)"></div><h3>'+esc(d.name)+'</h3><p>'+esc(desc||d.description||d.action)+'</p><button class="configure" onclick="edit(\''+d.key+'\')">Configure '+I('arrow-right')+'</button></section>'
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
function edit(k){key=k;draft=structuredClone(conf()||project.off?.[k]||def().defaults);draft.more??=[];draft.color??='#f2eb16';drawSettings();dialog.scrollTop=0}
function drawSettings(){
 const d=def(),p=draft,custom=key==='custom-command'
 let s='<p>'+esc(meta[key]?.[1]||d.description||d.action)+'</p>'+input(d.event?'Setup command':'Slash command','cmd','draft',32)+'<small>/'+esc(p.cmd)+' · '+(d.permission||'Everyone')+'</small>'
 if(d.event)s+=input(key==='auto-role'?'Role name or ID':'Channel name or ID','target')+check('Skip bot accounts','skip')
 if(d.defaults.message){
 s+=message()+check('Send as embed','embed')
 if(p.embed)s+=input('Embed title (optional)','title')+'<label class="line">Accent color<input type="color" value="'+p.color+'" oninput="draft.color=this.value;preview()"></label>'
 s+='<div id="preview"></div>'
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
 modal(d.name,s+'<p id="warning"></p><div class="line bottom"><button onclick="dialog.close()">Cancel</button><button class="primary" onclick="applySettings()">'+(conf()?'Save changes':'Save & enable')+'</button></div>')
 preview()
}
function preview(){
 if(!$('#preview'))return
 $('#preview').innerHTML='<small>Discord preview</small><div class="chat"><b>'+esc(project.name)+'</b> <em>APP</em><div '+(draft.embed?'style="border-left:3px solid '+draft.color+';padding:10px;background:#161618"':'')+'>'+(draft.embed&&draft.title?'<strong>'+esc(draft.title)+'</strong><br>':'')+sample(draft.message)+'</div></div>'
}
function applySettings(){
 const before=conf()
 project.flows[key]=draft
 const error=validate()
 if(error){if(before)project.flows[key]=before;else delete project.flows[key];$('#warning').textContent=error;return}
 if(project.off)delete project.off[key]
 dialog.close();render();toast(def().name+' settings saved')
}
function help(){modal('Builder guide','<p>Toggle packages on or off. Configure changes their settings and saves them in this browser. Disabled packages remember your settings and stay out of exports.</p><p>Choose Commands to check names and permissions. Export the bot as a ZIP or commit to your own repository.</p><p>Create a dedicated Discord application. Enable Server Members Intent for join and leave events. Invite the bot with the necessary permissions. Use role and channel names without @ or #, or use numeric IDs. Only assign safe roles.</p><p>Extract the ZIP, add your token to .env and run npm install followed by npm start using Node 24. Keep the process running. Read README.md for details.</p>')}



function sample(s){return esc(s).replaceAll('{user}','<mark>@Alex</mark>').replaceAll('{username}','Alex').replaceAll('{server}','Orbit HQ').replaceAll('{count}','128').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')}
$('#project').onclick=()=>modal('Bot projects',db.projects.map((p,i)=>'<button class="wide outline" onclick="switchTo('+i+')">'+I('bot')+esc(p.name)+(i===db.index?I('check'):'')+'</button>').join('')+'<label>Project name<input id="name" maxlength="32" value="'+esc(project.name)+'"></label><button class="outline" onclick="rename()">Rename</button> <button class="primary" onclick="newBot()">'+I('plus')+' New bot</button>')
function rename(){project.name=$('#name').value.trim()||'My Bot';dialog.close();render()}
function newBot(){modal('Create bot','<label>Bot token (optional)<input id="token" type="password" autocomplete="off" placeholder="Leave blank to configure later"></label><p>Only used for ZIP downloads in this session. Never committed.</p><label>Project name<input id="name" maxlength="32" placeholder="My Bot"></label><button class="primary" onclick="createBot()">Start building</button>')}
function createBot(){let t=$('#token').value.trim();if(!validToken(t))return;switchTo(db.projects.push({name:$('#name').value.trim()||'My Bot',flows:{}})-1);secret=t;mobile(0)}
function switchTo(i){category='All packages';view='Packages';query='';$('#search').value='';secret='';git=null;project=db.projects[db.index=i];key=Object.keys(project.flows)[0]||'';step=2;code=false;dialog.close();render()}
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
