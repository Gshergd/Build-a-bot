// The preview supplies Discord and filesystem adapters to the exported runtime.
// No generated text is evaluated, and no Discord or GitHub requests are made.
async function previewBot(){
 // Studio lists only authored command graphs, independent of installed packages.
 const model=structuredClone({...project,flows:{}}),files=generate(model,'')
 const handlers=new Map(),commands=[],channels=new Map(),members=new Map(),roles=new Map()
 const bot=model.name||'Assistant',now=()=>new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})
 let seq=500,active,chosen,busy=false,admin=true,invites=0,view,person,initial=true
 const $p=s=>view.querySelector(s)
 const has=()=>true,perms={has},cache=m=>{m.find=fn=>[...m.values()].find(fn);return m}
 const guild={id:'900',name:'The Workshop',ownerId:'201',channels:{cache:cache(channels)},roles:{cache:cache(roles)},
  members:{cache:members,fetch:async id=>{if(!members.has(id))throw Error('Choose a member in the preview server.');return members.get(id)}},
  invites:{fetch:async()=>[{code:'demo',uses:invites,inviter:person.user}]},get memberCount(){return members.size+1}}
 const history=(ch,payload)=>{
  if(adapter.closed)return
  ch.posts.push({...payload,time:now()})
  if(ch!==active)ch.unread=true
  if(view?.isConnected){sidebar();if(ch===active)messages()}
 }
 const notice=text=>history(active,{notice:text})
 function send(ch,payload,privateReply=false){
  const value=typeof payload==='string'?{content:payload}:payload
  if(value.content?.length>2000||value.embeds?.[0]?.description?.length>4096)throw Error('Message exceeds the Discord length limit.')
  history(ch,{...value,app:true,privateReply})
  const post=ch.posts.at(-1)
  return {react:async emoji=>{post.reaction=emoji;messages()}}
 }
 function channel(name,id=String(++seq),dm=false){
  const ch={name,id,dm,posts:[],guild,permissionsFor:()=>perms,send:async p=>send(ch,p),
   setName:async name=>{ch.name=name;notice('Channel renamed to #'+name);sidebar()},
   setTopic:async topic=>{ch.topic=topic;notice('Updated #'+ch.name+' topic');sidebar()},
   setRateLimitPerUser:async seconds=>{ch.slow=seconds;notice('Slowmode in #'+ch.name+' · '+seconds+' seconds')},
   bulkDelete:async n=>({size:ch.posts.splice(-n).length})}
  channels.set(id,ch);return ch
 }
 function role(name,id=String(++seq)){
  const r={name,id,guild,editable:true,permissions:{has:()=>false}}
  roles.set(id,r);return r
 }
 function member(username,id=String(++seq)){
  const user={id,username,createdAt:new Date('2023-05-01'),displayAvatarURL:()=>'preview-avatar:'+id,send:async p=>send(channels.get('dm'+id)||channel(username,'dm'+id,true),p)}
  const remove=async verb=>{members.delete(id);notice(username+' was '+verb)}
  const held=new Map()
  const m={id,guild,user,joinedAt:new Date(),joinedTimestamp:Date.now(),kick:()=>remove('kicked'),ban:()=>remove('banned'),
   timeout:async ms=>{m.until=Date.now()+ms;notice(username+' timed out for '+ms/1000+' seconds')},
   setNickname:async n=>{m.nickname=n;notice('Nickname updated for '+username)},
   roles:{cache:held,highest:{comparePositionTo:()=>1},add:async r=>{held.set(r.id,r);notice(username+' received @'+r.name)},remove:async r=>{held.delete(r.id);notice(username+' lost @'+r.name)}}}
  members.set(id,m);return m
 }
 active=channel('general','101');channel('welcome','102');channel('bot-testing','103');channel('announcements','104')
 person=member('You','201');member('Nova','202');member('Kai','203');role('Member','301');role('Moderator','302')
 guild.channels.create=async({name})=>{const ch=channel(name);notice('Created #'+name);return ch}
 guild.roles.create=async({name})=>{const r=role(name);notice('Created @'+name);return r}
 class Builder{
  constructor(){this.fields=[]}
  setName(v){this.name=v;return this}
  setDescription(v){this.description=v;return this}
  setRequired(v){this.required=v;return this}
  setMinValue(v){this.min=v;return this}
  setMaxValue(v){this.max=v;return this}
  setMaxLength(v){this.maxLength=v;return this}
  setDMPermission(){return this}
  setDefaultMemberPermissions(){this.restricted=true;return this}
  addChannelTypes(){return this}
 }
 for(const kind of ['Channel','User','Role','Integer','Boolean','String','Number'])Builder.prototype['add'+kind+'Option']=function(fn){
  const field=new Builder();field.kind=kind;fn(field);this.fields.push(field);return this
 }
 class Client{
  constructor(){
   this.user={tag:bot};this.guilds={cache:new Map([[guild.id,guild]])}
   this.application={commands:{set:async list=>commands.push(...list)}}
  }
  on(name,fn){if(!handlers.has(name))handlers.set(name,[]);handlers.get(name).push(fn)}
  once(...args){this.on(...args)}
 }
 const emit=async(name,...args)=>{for(const fn of handlers.get(name)||[])await fn(...args)}
 const adapter={closed:false,log:{log(){},error:e=>notice('Bot error · '+(e.message||e))},load(path){
  if(path==='discord.js')return {Client,SlashCommandBuilder:Builder,PermissionFlagsBits:{},ChannelType:{},GatewayIntentBits:{}}
  if(path==='node:fs')return {existsSync:()=>false,writeFileSync(){},renameSync(){}}
  if(path==='./machine.js')return (client,graphs)=>wireMachines(client,graphs,adapter)
  if(path.startsWith('./packages/'))return catalog.find(d=>path==='./packages/'+d.key+'.js')?.run
  return JSON.parse(files[path.slice(2)])
 }}
 runtime(adapter);await emit('clientReady')
 function choose(){
  modal('Preview a command','<div class="pvPick"><p>Test in a temporary server. Nothing is sent to Discord.</p><input placeholder="Search commands" aria-label="Search commands"><section></section></div>')
  const box=dialog.querySelector('.pvPick'),list=box.querySelector('section')
  if(!commands.length)list.textContent='Create a slash command in Studio first.'
  for(const c of commands){
   const btn=document.createElement('button')
   btn.innerHTML=I('terminal')+'<span><b>/'+esc(c.name)+'</b><small>'+esc(c.description)+'</small></span>'+I('chevron-right')
   btn.onclick=()=>{chosen=c;openGuild()}
   list.append(btn)
  }
  box.querySelector('input').oninput=e=>{for(const b of list.children)b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase())}
  box.querySelector('input').focus()
 }
 function openGuild(){
  dialog.innerHTML='<div class="pvGuild"></div>';view=dialog.firstChild
  view.innerHTML=`
   <div class="pvTop"><strong>PREVIEW</strong><span>Simulated server</span><label><input type="checkbox" id="pvAdmin" checked> Administrator</label><button id="pvReset">Reset</button><button id="pvClose" aria-label="Close preview">✕</button></div>
   <div class="pvRail"><b>TS</b><hr><b>W</b></div>
   <aside><h3>The Workshop <span>⌄</span></h3><div id="pvChannels"></div><footer><i class="pvAv">Y</i><b>You</b>●</footer></aside>
   <header><strong id="pvName"></strong><span id="pvTopic"></span><button id="pvMembersToggle" aria-label="Show members">${I('users')}</button></header>
   <section class="pvChat"><div id="pvLog" role="log"></div>
    <form id="pvForm"><div class="pvComposer"><select id="pvCmd" aria-label="Slash command"></select><div id="pvFields"></div><button id="pvRun" aria-label="Run command">${I('send')}</button></div><small id="pvHint"></small></form>
   </section>
   <div class="pvMembers"><h4>Server events</h4><select id="pvEvent" aria-label="Server event"></select><input id="pvMessage" hidden aria-label="Event message" placeholder="Message content" value="Hello everyone!"><button id="pvTrigger">Trigger event</button><div id="pvPeople"></div></div>`
  $p('#pvClose').onclick=()=>dialog.close()
  $p('#pvReset').onclick=()=>{adapter.closed=true;previewBot()}
  $p('#pvAdmin').onchange=e=>admin=e.target.checked
  $p('#pvMembersToggle').onclick=()=>view.classList.toggle('flipMembers')
  for(const c of commands)$p('#pvCmd').add(new Option('/'+c.name,c.name,false,c===chosen))
  $p('#pvCmd').onchange=e=>{chosen=commands[e.target.selectedIndex];fields()}
  for(const [key,name] of Object.entries(watches))$p('#pvEvent').add(new Option(name,key))
  $p('#pvEvent').onchange=e=>$p('#pvMessage').hidden=!e.target.value.startsWith('message')
  $p('#pvTrigger').onclick=()=>run(eventTest)
  $p('#pvForm').onsubmit=e=>{e.preventDefault();run(invoke)}
  if(initial){initial=false;active.posts.push({notice:'Test /'+chosen.name+' below. Choose a channel on the left to see where your bot posts.'})}
  sidebar();messages();fields()
 }
 const avatar=(name,cls='')=>'<i class="pvAv '+cls+'">'+esc(name.slice(0,1).toUpperCase())+'</i>'
 function sidebar(){
  const list=$p('#pvChannels')
  list.replaceChildren()
  for(const dm of [false,true]){
   const rows=[...channels.values()].filter(c=>c.dm===dm)
   if(!rows.length)continue
   list.insertAdjacentHTML('beforeend','<h4>'+(dm?'Direct messages':'⌄  Text channels')+'</h4>')
   for(const c of rows){
    const b=document.createElement('button')
    b.textContent=(dm?'@  ':'#  ')+c.name;b.title='ID '+c.id
    b.className=c===active?'here':c.unread?'unread':''
    b.onclick=()=>{active=c;c.unread=false;sidebar();messages();$p('#pvForm').hidden=c.dm}
    list.append(b)
   }
  }
  $p('#pvName').textContent=(active.dm?'@ ':'# ')+active.name
  $p('#pvTopic').textContent=active.topic||'Test server'
  $p('#pvPeople').innerHTML='<h4>Online — '+guild.memberCount+'</h4><div>'+avatar(bot,'app')+esc(bot)+' <em>APP</em></div>'+[...members.values()].map(m=>'<div title="ID '+m.id+'">'+avatar(m.user.username)+'<span>'+esc(m.nickname||m.user.username)+'<small>'+esc([...m.roles.cache.values()].map(r=>r.name).join(', '))+'</small></span></div>').join('')
 }
 function format(text){
  return esc(text).replace(/&lt;(#|@&amp;|@)(\d+)&gt;/g,(whole,k,id)=>{
   const name=k==='#'?channels.get(id)?.name:k==='@'?members.get(id)?.user.username:roles.get(id)?.name
   return '<mark>'+k[0]+esc(name||id)+'</mark>'
  }).replace(/&lt;t:(\d+):F&gt;/g,(_,t)=>new Date(+t*1000).toLocaleString()).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')
 }
 function media(url){
  if(!url)return ''
  if(url.startsWith('preview-avatar:')){
   const name=members.get(url.slice(15))?.user.username||'Member'
   return '<span class="pvThumb">'+avatar(name)+'</span>'
  }
  return '<small>Image · '+esc(url)+'</small>'
 }
 function messages(){
  const log=$p('#pvLog')
  log.innerHTML='<div class="pvIntro"><b>'+(active.dm?'@':'#')+'</b><h2>Welcome to '+(active.dm?'@':'#')+esc(active.name)+'!</h2>This is the beginning of your conversation.</div>'+active.posts.map(p=>{
   if(p.notice)return '<div class="pvNotice">'+esc(p.notice)+'</div>'
   const name=p.app?bot:p.sender||'You'
   return '<article>'+avatar(name,p.app?'app':'')+'<div><b>'+esc(name)+'</b>'+(p.app?' <em>APP</em>':'')+' <time>'+esc(p.time)+'</time><div>'+format(p.content||'')+'</div>'+
    (p.embeds||[]).map(e=>'<section class="pvEmbed" style="border-color:#'+(e.color||0).toString(16).padStart(6,'0')+'">'+media(e.thumbnail?.url)+(e.author?'<small>'+esc(e.author.name)+'</small>':'')+'<b>'+format(e.title||'')+'</b>'+format(e.description)+media(e.image?.url)+'<small>'+esc(e.footer?.text||'')+(e.timestamp?(e.footer?.text?' · ':'')+esc(p.time):'')+'</small></section>').join('')+
    (p.privateReply?'<small>Only you can see this</small>':'')+(p.reaction?'<mark>'+esc(p.reaction)+' 1</mark>':'')+'</div></article>'
  }).join('')
  log.scrollTop=log.scrollHeight
 }

 function fields(){
  const box=$p('#pvFields');box.replaceChildren()
  for(const f of chosen.fields){
   const label=document.createElement('label')
   label.textContent=f.name+(f.required?' *':'');label.title=f.description
   const options={Channel:[...channels.values()].filter(c=>!c.dm).map(c=>[c.id,'#'+c.name]),Role:[...roles.values()].map(r=>[r.id,'@'+r.name]),User:[...members.values()].map(m=>[m.id,'@'+m.user.username]),Boolean:[['true','True'],['false','False']]}[f.kind]
   const el=document.createElement(options?'select':'input')
   el.required=!!f.required;el.setAttribute('aria-label',f.name)
   if(options){el.add(new Option('Choose '+f.kind.toLowerCase(),''));for(const [id,name] of options)el.add(new Option(name,id))}
   else{
    el.type=f.kind==='String'?'text':'number';el.placeholder=f.description
    if(f.kind==='Number')el.step='any'
    if(f.min!=null)el.min=f.min
    if(f.max!=null)el.max=f.max
    if(f.maxLength)el.maxLength=f.maxLength
   }
   label.append(el);box.append(label)
  }
  $p('#pvHint').textContent=(chosen.restricted?'Admin · ':'')+chosen.description+' · Enter to run'
 }
 async function run(fn){
  if(busy)return
  busy=true
  const locks=view.querySelectorAll('#pvCmd,#pvTrigger,#pvRun,#pvFields input,#pvFields select')
  locks.forEach(b=>b.disabled=true)
  $p('#pvHint').textContent=bot+' is thinking…'
  try{await fn()}catch(e){notice(e.message)}
  finally{
   busy=false
   if(!adapter.closed){
    locks.forEach(b=>b.disabled=false)
    const vals=[...view.querySelectorAll('#pvFields input,#pvFields select')].map(el=>el.value)
    fields();view.querySelectorAll('#pvFields input,#pvFields select').forEach((el,i)=>el.value=vals[i])
    sidebar();messages()
   }
  }
 }
 async function invoke(){
  const ch=active,args=new Map(),parts=['/'+chosen.name]
  chosen.fields.forEach((f,i)=>{
   const input=$p('#pvFields').children[i].lastElementChild,v=input.value
   if(!v)return
   const value=f.kind==='Boolean'?v==='true':['Integer','Number'].includes(f.kind)?Number(v):v
   args.set(f.name,{value,channel:f.kind==='Channel'?channels.get(v):null,user:f.kind==='User'?members.get(v)?.user:null,role:f.kind==='Role'?roles.get(v):null})
   parts.push(f.name+': '+(input.selectedOptions?.[0]?.text||v))
  })
  const value=k=>args.get(k)?.value??null
  const interaction={guild,guildId:guild.id,channel:ch,user:person.user,member:person,commandName:chosen.name,createdTimestamp:Date.now(),
   isChatInputCommand:()=>true,inCachedGuild:()=>true,memberPermissions:{has:()=>admin},
   options:{get:k=>args.get(k),getString:value,getInteger:value,getChannel:k=>args.get(k)?.channel,getRole:k=>args.get(k)?.role,getUser:k=>args.get(k)?.user},
   async deferReply(o){this.deferred=true;this.hidden=o.flags===64},
   async reply(p){this.replied=true;return send(ch,p,this.hidden||p.flags===64)},
   async editReply(p){return this.reply(p)},async followUp(p){return this.reply(p)}}
  history(ch,{content:parts.join(' ')})
  await emit('interactionCreate',interaction)
 }
 async function eventTest(){
  const key=$p('#pvEvent').value,ch=active
  let m=[...members.values()].at(-1)
  if(key==='guildMemberAdd'){invites++;m=member('Riley '+(members.size-2))}
  if(key==='guildMemberRemove'&&m!==person)members.delete(m.id)
  const obj={guild,channel:ch,user:m.user,member:m,content:$p("#pvMessage").value,id:'301',joinedTimestamp:m.joinedTimestamp}
  const args=key.startsWith('messageReaction')?[{message:obj,emoji:{name:'👍'}},m.user]:
    key.startsWith('guildMember')?[m]:key.startsWith('channel')?[ch]:[obj]
  if(key==='messageCreate')history(ch,{sender:m.user.username,content:obj.content})
  else notice(watches[key]+' · '+m.user.username)
  if(!handlers.has(key))notice('No listener is registered for this event.')
  await emit(key,...args)
 }
 dialog.addEventListener('close',()=>adapter.closed=true,{once:true})
 choose()
}
