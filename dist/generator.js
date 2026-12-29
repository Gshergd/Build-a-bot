function wireMachines(client,graphs,adapter){
 const load=adapter?.load||require,log=adapter?.log||console
 const {SlashCommandBuilder,PermissionFlagsBits:F,ChannelType}=load('discord.js'),fs=load('node:fs')
 const disk=fs.existsSync('globals.json')?JSON.parse(fs.readFileSync('globals.json','utf8')):{}
 const persist=()=>{fs.writeFileSync('globals.tmp',JSON.stringify(disk));fs.renameSync('globals.tmp','globals.json')}
 const invites=new Map()
 const globals=graphs.flatMap(c=>c.tracks.flatMap(t=>(t.variables||[]).filter(d=>d.scope==='Global')))
 const enabled=graphs.flatMap(c=>c.tracks.flatMap(t=>t.states.flatMap(s=>s.actions))).filter(a=>!a.disabled&&a.type==='Set lookout')
 async function inviteSnapshot(g){
  try{
   const snapshot=await g.invites.fetch(),old=invites.get(g.id)
   invites.set(g.id,new Map(snapshot.map(x=>[x.code,x.uses])))
   if(!old)return
   const changes=[...snapshot.values()].filter(x=>old.has(x.code)&&x.uses>old.get(x.code))
   if(changes.length===1&&changes[0].uses-old.get(changes[0].code)===1)return changes[0].inviter
  }catch{}
 }
 if(enabled.some(a=>a.event==='guildMemberAdd'))client.once('clientReady',()=>client.guilds.cache.forEach(g=>inviteSnapshot(g)))
 const commands=graphs.map(c=>{
 const cmd=new SlashCommandBuilder().setName(c.name).setDescription(c.description||c.name).setDMPermission(false)
 const required=c.admin?['Administrator']:c.permissions||[]
 if(required.length)cmd.setDefaultMemberPermissions(required.reduce((bits,k)=>bits|F[k],0n))
 const fields=c.tracks[0].states[0].actions.filter(a=>!a.disabled&&a.type==='Get field')
 for(const a of fields.sort((a,b)=>Number(b.required)-Number(a.required))){
 cmd['add'+a.kind+'Option'](o=>{
 o.setName(a.field).setDescription(a.description||a.variable).setRequired(a.required)
 if(a.kind==='Channel'){
  const kinds={Text:['GuildText','GuildAnnouncement'],Voice:['GuildVoice'],Category:['GuildCategory'],Stage:['GuildStageVoice'],Forum:['GuildForum'],Announcement:['GuildAnnouncement']}
  if(a.channelType!=='Any')o.addChannelTypes(...(kinds[a.channelType]||kinds.Text).map(k=>ChannelType[k]))
 }
 if(a.kind==='String'&&a.choices?.trim())o.addChoices(...a.choices.split('\n').map(v=>v.trim()).filter(Boolean).map(value=>({name:value,value})))
 return o})
 }
 return cmd
 })
 const mention=u=>u?.id?'<@'+u.id+'>':'unknown'
 async function execute(c,t,g,user,channel,i,event={}){
 const data=disk[g.id]??={vars:{},watch:{}},vars=Object.assign(Object.create(null),data.vars,{user:mention(user),username:user?.username||'unknown',userId:user?.id||'',avatar:user?.displayAvatarURL()||'',channel:channel?'<#'+channel.id+'>':'',server:g.name,count:g.memberCount,timestamp:'<t:'+Math.floor(Date.now()/1000)+':F>',...event})
 const fmt=v=>String(v??'').replace(/\{([^{}]+)\}/g,(m,k)=>String(vars[k]??m))
 const lines=v=>(v||'').split('\n').filter(x=>x.trim()).map(x=>x.split('|').map(s=>s.trim()))
 const id=v=>fmt(v).replace(/[<#@!&>]/g,'')
 const store=(a,v)=>{vars[a.variable]=v;if(a.scope==='Global'){data.vars[a.variable]=v;persist()}}
 if(i)store({variable:t.commandVariable||'on command given',scope:t.commandScope},true)
 let state=t.states[0],steps=0
 while(state){
 if(++steps>100)throw Error('Transition limit exceeded')
 let passed=true
 for(const a of state.actions){
 if(adapter?.closed)return
 if(a.disabled)continue
 const target=()=>{const ch=g.channels.cache.get(id(a.channel));if(!ch)throw Error('Channel unavailable: '+a.channel);return ch},member=()=>g.members.fetch(id(a.user)),text=fmt(a.message)
 const payload={content:text,allowedMentions:{parse:[],users:user?[user.id]:[]}}
 const message=()=>target().messages.fetch(id(a.messageId))
 const deliver=async body=>{
  const reply=i&&(a.reply||a.type==='Say')
  if(reply&&i.replied&&c.private)body.flags=(body.flags||0)|64
  const sent=await (reply?(i.replied?i.followUp(body):i.editReply(body)):target().send(body))
  if(sent?.id)vars.lastMessageId=sent.id
 }
 switch(a.type){
 case 'Send components V2':{
  const children=[{type:10,content:(a.title?'## '+fmt(a.title)+'\n':'')+text}]
  const buttons=lines(a.buttons).map(([label,custom_id,style])=>({type:2,label:fmt(label),custom_id,style:({Primary:1,Secondary:2,Success:3,Danger:4})[style]||1}))
  if(a.divider&&(buttons.length||a.menuId))children.push({type:14,divider:true,spacing:1})
  if(buttons.length)children.push({type:1,components:buttons})
  if(a.menuId)children.push({type:1,components:[{type:3,custom_id:a.menuId,options:lines(a.options).map(([label,value])=>({label:fmt(label),value:value||label}))}]})
  await deliver({flags:32768,components:[{type:17,accent_color:parseInt(a.color.slice(1),16),components:children}],allowedMentions:payload.allowedMentions})
  break}
 case 'Edit message':await (await message()).edit(payload);break
 case 'Delete message':await (await message()).delete();break
 case 'Pin message':await (await message()).pin();break
 case 'Unpin message':await (await message()).unpin();break
 case 'React to message':await (await message()).react(fmt(a.reaction));break
 case 'Create thread':await (await message()).startThread({name:fmt(a.name)});break
 case 'Typing indicator':await target().sendTyping();break
 case 'Create voice channel':store(a,'<#'+(await g.channels.create({name:fmt(a.name),type:ChannelType.GuildVoice})).id+'>');break
 case 'Move member':await (await member()).voice.setChannel(target());break
 case 'Disconnect member':await (await member()).voice.disconnect();break
 case 'Server mute':await (await member()).voice.setMute(a.enabled);break
 case 'Server deafen':await (await member()).voice.setDeaf(a.enabled);break
 case 'Rename role':await g.roles.cache.get(id(a.role)).setName(fmt(a.name));break
 case 'Set role color':await g.roles.cache.get(id(a.role)).setColor(a.color);break
 case 'Remove timeout':await (await member()).timeout(null);break
 case 'Reset nickname':await (await member()).setNickname(null);break
 case 'Has permission':if(!(await member()).permissions.has(F[a.permission]))passed=false;break
 case 'In voice':if(!(await member()).voice.channelId)passed=false;break
 case 'Is set':if(!fmt(a.value).trim()||/\{[^{}]+\}/.test(fmt(a.value)))passed=false;break
 case 'Calculate':{
  const l=Number(fmt(a.left)),r=Number(fmt(a.right))
  const result={Add:l+r,Subtract:l-r,Multiply:l*r,Divide:l/r,Remainder:l%r}[a.operation]
  if(!Number.isFinite(result))throw Error('Invalid calculation')
  store(a,result);break}
 case 'Format text':{
  const v=fmt(a.value)
  store(a,{Uppercase:v.toUpperCase(),Lowercase:v.toLowerCase(),Trim:v.trim(),Length:v.length}[a.format]);break}
 case 'Random choice':{
  const choices=fmt(a.items).split('|').map(x=>x.trim())
  store(a,choices[Math.floor(Math.random()*choices.length)]);break}
 case 'Stop':return

 case 'Get field':{
 const opt=i.options.get(a.field)
 store(a,opt?opt.channel?'<#'+opt.value+'>':opt.user?mention(opt.user):opt.role?'<@&'+opt.value+'>':opt.value:fmt(a.fallback));break}
 case 'Set variable':{
 const def=(a.scope==='Global'?globals:t.variables||[]).find(d=>d.name===a.variable&&d.scope===a.scope)
 let v=fmt(a.value)
 if(def?.kind==='Number'){
  if(!v.trim()||!Number.isFinite(Number(v)))throw Error('Expected a number for '+a.variable)
  v=Number(v)
 }else if(def?.kind==='Boolean'){
  if(!/^(true|false)$/i.test(v))throw Error('Expected true or false for '+a.variable)
  v=v.toLowerCase()==='true'
 }else if(['User','Role','Channel'].includes(def?.kind)){
  const ref=id(a.value)
  if(!/^[0-9]+$/.test(ref))throw Error('Expected a Discord ID for '+a.variable)
  v=({User:'<@',Role:'<@&',Channel:'<#'})[def.kind]+ref+'>'
 }
 store(a,v);break}
 case 'Increment':store(a,Number(vars[a.variable]||0)+Number(fmt(a.value)));break
 case 'Random number':store(a,Math.floor(Math.random()*Number(a.max))+1);break
 case 'Set lookout':data.watch[a.lookout]=a.event;data.filters??={};data.filters[a.lookout]=fmt(a.filterId);persist();break
 case 'Disable lookout':delete data.watch[a.lookout];persist();break
 case 'Get lookout':{const source={...vars};for(const k of Object.keys(a).filter(k=>!['type','lookout','outputs','disabled','collapsed'].includes(k)))if(a[k])store({variable:a[k],scope:a.outputs?.[k]},source[k]??'unknown');break}
 case 'Say':case 'Send message':await deliver(payload);break
 case 'Send embed':{
 const e={description:text,color:parseInt(a.color.slice(1),16)}
 if(a.title)e.title=fmt(a.title)
 if(a.footer)e.footer={text:fmt(a.footer)}
 if(a.image)e.image={url:fmt(a.image)}
 if(a.thumbnail)e.thumbnail={url:fmt(a.thumbnail)}
 if(a.author)e.author={name:fmt(a.author)}
 if(a.url)e.url=fmt(a.url)
 if(a.timestamp)e.timestamp=new Date().toISOString()
 if(a.fields?.trim())e.fields=lines(a.fields).map(([name,value,style])=>({name:fmt(name),value:fmt(value),inline:style==='inline'}))
 await deliver({embeds:[e],allowedMentions:{parse:[]}});break}
 case 'Direct message':await (await member()).send(payload);break
 case 'Rename channel':await target().setName(fmt(a.name));break
 case 'Set topic':await target().setTopic(text);break
 case 'Slowmode':await target().setRateLimitPerUser(Number(a.seconds));break
 case 'Create channel':store(a,'<#'+(await g.channels.create({name:fmt(a.name),type:ChannelType.GuildText})).id+'>');break
 case 'Create role':store(a,'<@&'+(await g.roles.create({name:fmt(a.name),permissions:[]})).id+'>');break
 case 'Add role':case 'Remove role':{
 const role=g.roles.cache.get(id(a.role))
 if(!role?.editable||role.permissions.has(F.Administrator))throw Error('Invalid role')
 await (await member()).roles[a.type==='Add role'?'add':'remove'](role);break}
 case 'Set nickname':await (await member()).setNickname(fmt(a.name));break
 case 'Timeout':await (await member()).timeout(Number(a.seconds)*1000);break
 case 'Wait':await new Promise(r=>setTimeout(r,Math.min(300,Number(a.seconds))*1000));break
 case 'Compare':{
 const l=fmt(a.left),r=fmt(a.right)
 if(!({'equals':l===r,'differs':l!==r,'contains':l.includes(r),'greater':+l>+r,'less':+l<+r}[a.operator]))passed=false
 break}
 case 'Has role':if(!(await member()).roles.cache.has(id(a.role)))passed=false;break
 }
 }
 const next=state.ports?.find(p=>{
 if(!p.target)return false
 if(p.key==='finished')return true
 if(p.key==='true'||p.key==='false')return passed===(p.key==='true')
 if(i&&p.key===(t.commandVariable||'on command given'))return !!i&&state===t.states[0]
 return !!vars[p.key]&&vars[p.key]!=='false'
 })?.target
 state=t.states.find(s=>s.id===next)
 }
 }
 client.on('interactionCreate',async i=>{
 if(!i.isChatInputCommand()||!i.inCachedGuild())return
 const c=graphs.find(c=>c.name===i.commandName);if(!c)return
 try{
 if(!c.admin&&c.permissions?.some(name=>!i.memberPermissions.has(F[name])))return i.reply({content:'Missing required permissions: '+c.permissions.join(', '),flags:64})
 if(c.admin&&!i.memberPermissions.has(F.Administrator))return i.reply({content:'Administrator required.',flags:64})
 await i.deferReply(c.private?{flags:64}:{})
 await execute(c,c.tracks[0],i.guild,i.user,i.channel,i)
 if(!i.replied)await i.editReply('Done.')
 }catch(e){log.error(e.message);if(i.deferred&&!i.replied)await i.editReply('Check variables and bot permissions.').catch(()=>{})}
 })
 const voiceTests={
  voiceJoin:(a,b)=>!a.channelId&&b.channelId,voiceLeave:(a,b)=>a.channelId&&!b.channelId,
  voiceMove:(a,b)=>a.channelId&&b.channelId&&a.channelId!==b.channelId
 }
 for(const [flag,start,end] of [['mute','voiceMute','voiceUnmute'],['deaf','voiceDeafen','voiceUndeafen'],['streaming','voiceStreamStart','voiceStreamEnd'],['selfVideo','voiceVideoStart','voiceVideoEnd']]){
  voiceTests[start]=(a,b)=>!a[flag]&&b[flag]
  voiceTests[end]=(a,b)=>a[flag]&&!b[flag]
 }
 const memberTests={memberNickname:(a,b)=>a.nickname!==b.nickname,memberRoleAdd:(a,b)=>b.roles.cache.find(r=>!a.roles.cache.has(r.id)),memberRoleRemove:(a,b)=>a.roles.cache.find(r=>!b.roles.cache.has(r.id))}
 for(const name of new Set(enabled.map(a=>a.event))){
  const voice=!!voiceTests[name]||name==='voiceStateUpdate',component=name==='buttonClick'||name==='menuSelect'
  const voiceChannel=name.startsWith('voiceChannel')
  const gateway=voiceChannel?name.replace('voiceChannel','channel'):voice?'voiceStateUpdate':memberTests[name]?'guildMemberUpdate':component?'interactionCreate':name
  client.on(gateway,async(...args)=>{
   try{
    const [old,after]=args
    if(component&&!(name==='buttonClick'?old.isButton?.():old.isStringSelectMenu?.()))return
    if(voiceTests[name]&&!voiceTests[name](old,after))return
    const changed=memberTests[name]?.(old,after)
    if(memberTests[name]&&!changed)return
    const update=gateway.endsWith('Update')&&!['channelPinsUpdate','threadMembersUpdate'].includes(gateway)
    const obj=update?after:old
    if(voiceChannel&&!obj.isVoiceBased?.())return
    const reaction=name==='messageReactionAdd'||name==='messageReactionRemove'||name==='messageReactionRemoveEmoji'
    const msg=reaction?obj.message:component?obj.message:name==='messageDeleteBulk'?old.first?.():name.startsWith('message')?obj:null
    const thread=name==='threadMembersUpdate'?args[2]:name.startsWith('thread')?obj:null
    const g=name==='guildUpdate'?obj:msg?.guild||thread?.guild||obj.guild||after?.guild
    if(!g)return
    const u=reaction?after:obj.user||obj.author||obj.member?.user||obj.inviter||(name.startsWith('guildScheduledEventUser')?after:null)
    if(u?.bot)return
    const ch=voice?(obj.channel||old.channel):thread||msg?.channel||(gateway.startsWith('channel')?obj:obj.channel)||after?.channel
    const r=name.startsWith('role')?obj:changed?.id?changed:null
    const channelRef=c=>c?'<#'+c.id+'>':''
    const invite=name==='guildMemberAdd'?await inviteSnapshot(g):obj.inviter
    const event={event:name,objectId:obj.id||'',inviter:mention(invite),inviteCode:obj.code||'',message:msg?.content||'',messageId:msg?.id||'',messageUrl:msg?.url||'',author:mention(msg?.author),oldMessage:update?old.content||'':'',deletedCount:name==='messageDeleteBulk'?old.size:0,
     channelId:ch?.id||'',channelName:ch?.name||'',parentChannel:channelRef(ch?.parent),oldTopic:old.topic||'',topic:ch?.topic||'',oldName:update?old.name||old.displayName||'':'',newName:obj.name||obj.displayName||'',role:r?'<@&'+r.id+'>':'',roleId:r?.id||'',roleName:r?.name||'',color:r?.hexColor||'',emoji:obj.emoji?.name||(name.startsWith('emoji')?obj.name:''),
     customId:obj.customId||'',selection:Array.isArray(obj.values)?obj.values.join(', '):'',oldChannel:channelRef(old.channel),newChannel:channelRef(obj.channel),muted:!!obj.mute,deafened:!!obj.deaf,streaming:!!obj.streaming,camera:!!obj.selfVideo}
    if(name==='guildMemberAdd'&&obj.joinedTimestamp)event.timestamp='<t:'+Math.floor(obj.joinedTimestamp/1000)+':F>'
    let acknowledged=false
    for(const c of graphs)for(const t of c.tracks.slice(1)){
     const gate=t.states[0].actions[0]
     if(!gate||gate.disabled||gate.type!=='Get lookout'||disk[g.id]?.watch[gate.lookout]!==name)continue
     if(component){
      const filter=disk[g.id]?.filters?.[gate.lookout]
      if(filter&&filter!==obj.customId)continue
      if(!acknowledged){await obj.deferUpdate();acknowledged=true}
     }
     await execute(c,t,g,u,ch,null,event).catch(e=>log.error(e.message))
    }
   }catch(e){log.error(e.message)}
  })
 }
 return commands
}

function packageCommands(client,flows,load,log){
  const {SlashCommandBuilder,PermissionFlagsBits:F,ChannelType}=load("discord.js"),fs=load("node:fs")
  const state=fs.existsSync('settings.json')?JSON.parse(fs.readFileSync('settings.json','utf8')):{}
  function commands(p){
    const c=new SlashCommandBuilder().setName(p.cmd).setDescription(p.event?'Set up '+p.name:p.action).setDMPermission(false)
    if(p.permission)c.setDefaultMemberPermissions(F[p.permission])
    const required=(name,desc)=>o=>o.setName(name).setDescription(desc).setRequired(true)
    if(p.event){
      if(p.key==='auto-role')c.addRoleOption(required('role','Role for new members'))
      else c.addChannelOption(o=>required('channel','Destination')(o).addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement))
    }else if(['kick','ban','timeout'].includes(p.key)){
      c.addUserOption(required('member','Target member'))
      if(p.key==='timeout')c.addIntegerOption(o=>required('minutes','Timeout duration')(o).setMinValue(1).setMaxValue(40320))
      c.addStringOption(o=>o.setName('reason').setDescription('Reason'))
    }else if(p.key==='clear-messages')c.addIntegerOption(o=>required('amount','Messages to delete')(o).setMinValue(1).setMaxValue(100))
    else if(p.key==='poll')c.addStringOption(o=>required('question','Question')(o).setMaxLength(1900))
    return c
  }
  async function execute(p,guild,member,i){
    const user=member?.user||i?.user
    const format=s=>s.replace(/\{(username|user|server|count)\}/g,(_,k)=>({user:'<@'+user.id+'>',username:user.username,server:guild.name,count:guild.memberCount})[k]).slice(0,2000)
    const payload=s=>({...p.embed?{embeds:[{description:format(s),title:p.title||undefined,color:parseInt((p.color||'#f2eb16').slice(1),16)}]}:{content:format(s)},allowedMentions:{users:[user.id]}})
    const find=(cache,t)=>cache.get(t)||cache.find(x=>x.name===t)
    const send=(target,s)=>find(guild.channels.cache,target).send(payload(s))
    const role=async t=>{
      const r=find(guild.roles.cache,t)
      if(!r?.editable||r.permissions.has(F.Administrator))throw Error('Invalid role')
      await member.roles.add(r)
    }
    const run=load('./packages/'+p.key+'.js')
    await run({i,member,p,payload,send,role,reason:i?.options.getString('reason')||'Moderator action'})
    for(const step of p.extras){
      if(step.kind==='role')await role(step.target)
      else if(step.kind==='dm')await user.send(payload(step.message))
      else await send(step.target,step.message)
    }
  }
  for(const p of flows)if(p.event)client.on(p.event,m=>{
    if(p.skip&&m.user.bot)return
    return execute({...p,target:state[m.guild.id+':'+p.key]||p.target},m.guild,m).catch(log.error)
  })
  client.on('interactionCreate',async i=>{
    if(!i.isChatInputCommand()||!i.inCachedGuild())return
    const p=flows.find(x=>x.cmd===i.commandName)
    if(!p)return
    try{
      if(p.permission&&!i.memberPermissions.has(F[p.permission]))return i.reply({content:'Permission required.',flags:64})
      await i.deferReply(p.private||p.event||['kick','ban','timeout','clear-messages'].includes(p.key)?{flags:64}:{})
      if(p.event){
        const r=i.options.getRole('role'),ch=i.options.getChannel('channel')
        if(r&&(!r.editable||r.permissions.has(F.Administrator)||i.guild.ownerId!==i.user.id&&i.member.roles.highest.comparePositionTo(r)<=0))return i.editReply('Choose a lower, non-admin role.')
        if(ch&&!ch.permissionsFor(i.member).has([F.ViewChannel,F.SendMessages]))return i.editReply('Choose a channel where you can post.')
        state[i.guildId+':'+p.key]=(r||ch).id
        fs.writeFileSync('settings.json',JSON.stringify(state))
        return i.editReply('Saved '+p.name+' destination.')
      }
      let m=i.member
      const u=i.options.getUser('member')
      if(u){
        m=await i.guild.members.fetch(u.id)
        if(m.id===i.user.id||m.id===i.guild.ownerId||i.user.id!==i.guild.ownerId&&i.member.roles.highest.comparePositionTo(m)<=0)return i.editReply('Cannot moderate this member.')
      }
      await execute(p,i.guild,m,i)
    }catch(e){log.error(e);if(i.deferred&&!i.replied)await i.editReply('Action failed. Check permissions and settings.').catch(log.error)}
  })
  return flows.map(commands)
}
function runtime(adapter,installPackages){
  const load=adapter?.load||require,log=adapter?.log||console
  const {Client,GatewayIntentBits:G}=load('discord.js')
  const flows=installPackages?load('./flows.json'):[]
  const graphs=load('./machines.json')
  const events=graphs.flatMap(c=>c.tracks.flatMap(t=>t.states.flatMap(s=>s.actions.filter(a=>!a.disabled&&a.type==='Set lookout').map(a=>a.event))))
  const extra=[]
  if(events.some(e=>e.startsWith('guildMember')||e.startsWith('member')))extra.push(G.GuildMembers)
  if(events.some(e=>e.startsWith('message')))extra.push(G.GuildMessages,G.MessageContent,G.GuildMessageReactions)
  if(events.some(e=>e.startsWith('voice')&&!e.startsWith('voiceChannel')))extra.push(G.GuildVoiceStates)
  if(events.some(e=>e.startsWith('guildBan')))extra.push(G.GuildModeration)
  if(events.some(e=>e.startsWith('invite')||e==='guildMemberAdd'))extra.push(G.GuildInvites)
  if(events.some(e=>/^(emoji|sticker)/.test(e)))extra.push(G.GuildExpressions)
  if(events.some(e=>e.startsWith('guildScheduledEvent')))extra.push(G.GuildScheduledEvents)
  const client=new Client({intents:[G.Guilds,...extra,...(flows.some(p=>p.event)?[G.GuildMembers]:[])]})
  const custom=load("./machine.js")(client,graphs)
  if(installPackages)custom.push(...installPackages(client,flows,load,log))
  let registered=false
  client.once('clientReady',async()=>{
    await client.application.commands.set(custom)
    registered=true
    log.log('Ready as '+client.user.tag)
  })
  if(adapter)return client
  if(!process.env.DISCORD_TOKEN)throw Error('Add DISCORD_TOKEN to .env')
  // Hosts such as Render supply PORT. A standalone worker needs no HTTP listener.
  const port=process.env.PORT?.trim()||(process.env.RENDER_SERVICE_TYPE==='web'?'10000':'')
  if(port){
    if(!/^[0-9]+$/.test(port)||Number(port)<1||Number(port)>65535)throw Error('PORT must be between 1 and 65535')
    const server=load('node:http').createServer((req,res)=>{
      res.setHeader('Cache-Control','no-store')
      if(req.method!=='GET'&&req.method!=='HEAD'){
        res.writeHead(405,{Allow:'GET, HEAD'});res.end();return
      }
      const path=req.url.split('?')[0]
      if(!['/','/health','/healthz'].includes(path)){
        res.writeHead(404);res.end();return
      }
      const ready=registered&&client.isReady()
      res.writeHead(ready?200:503,{'Content-Type':'application/json'})
      res.end(JSON.stringify({ready}))
    })
    server.listen(Number(port),'0.0.0.0',()=>log.log('Health endpoint listening on 0.0.0.0:'+port))
  }
  client.login(process.env.DISCORD_TOKEN)
}
function generate(project,token='',includePackages=false){
  const flows=[],files={}
  if(includePackages)for(const d of catalog){
    const conf=project.flows[d.key]
    if(!conf)continue
    const {key,event,name,action,permission}=d
    const {more=[],...settings}=conf;for(const item of [{},...more])flows.push({...settings,...item,key,event,name,action,permission})
    files['packages/'+key+'.js']='module.exports = '+d.run.toString().replace(/^async run/,'async function run')+'\n'
  }
  const json=v=>JSON.stringify(v,null,2)+'\n'
  return {'machines.json':json(project.machines||[]),'machine.js':'module.exports = '+wireMachines.toString(),'index.js':'('+runtime.toString()+')('+(flows.length?'undefined, '+packageCommands.toString():'')+')\n',...(flows.length?{'flows.json':json(flows),...files}:{}),
    'package.json':json({name:'secretary-bot',private:true,scripts:{start:'node --env-file-if-exists=.env index.js'},engines:{node:'>=22.14'},dependencies:{'discord.js':'^14.22.1'}}),
    '.gitignore':'.env\nnode_modules/\nsettings.json\nglobals.json\nglobals.tmp\n','.env.example':'DISCORD_TOKEN=\n',
    ...token?{'.env':'DISCORD_TOKEN='+token+'\n'}:{},
    'README.md':botReadme(project,flows)}
}

function botReadme(project,flows){
 const graphs=project.machines||[]
 const clean=value=>String(value??'').replace(/[\r\n\t]+/g,' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([\\|`*_[\]~])/g,'\\$1')
 const rows=[],events=new Set()
 for(const command of graphs){
  const home=command.tracks[0].states[0]
  const fields=home.actions.filter(a=>!a.disabled&&a.type==='Get field').sort((a,b)=>Number(b.required)-Number(a.required))
  const args=fields.map(a=>a.required?'<'+a.field+'>':'['+a.field+']').join(' ')
  const usage='/'+command.name+(args?' '+args:'')
  const access=command.admin?'Administrator':command.permissions?.length?command.permissions.map(p=>clean(p.replace(/([a-z])([A-Z])/g,'$1 $2'))).join(', '):'Everyone'
  const details=fields.map(a=>'`'+a.field+'` · '+clean(a.kind)+(a.kind==='Channel'&&a.channelType&&a.channelType!=='Any'?' ('+clean(a.channelType)+')':'')+(a.description?' — '+clean(a.description):'')).join('<br>')
  rows.push('| `'+usage+'` | '+[clean(command.description),details].filter(Boolean).join('<br>')+' | '+access+' | '+(command.private?'Ephemeral':'Public')+' |')
  for(const t of command.tracks)for(const s of t.states)for(const a of s.actions)if(!a.disabled&&a.type==='Set lookout')events.add(a.event)
 }
 for(const f of flows){
  const args=f.event?(f.key==='auto-role'?' <role>':' <channel>'):f.key==='timeout'?' <member> <minutes> [reason]':['kick','ban'].includes(f.key)?' <member> [reason]':f.key==='clear-messages'?' <amount>':f.key==='poll'?' <question>':''
  rows.push('| `/'+f.cmd+args+'` | '+clean(f.action||f.name)+' | '+clean(f.permission||'Everyone')+' | '+(f.private||f.event||['kick','ban','timeout','clear-messages'].includes(f.key)?'Ephemeral':'Public')+' |')
 }
 const intents=[]
 if(flows.some(f=>f.event)||[...events].some(e=>/^(guildMember|member)/.test(e)))intents.push('Server Members Intent')
 if([...events].some(e=>e.startsWith('message')))intents.push('Message Content Intent')
 const lines=[
  '# '+clean(project.name),'',
  'A Discord bot with '+rows.length+' slash command'+(rows.length===1?'':'s')+'. It connects to the Discord Gateway and runs as a continuous background process.','',
  '## Deployment settings','',
  '| Setting | Value |','| --- | --- |',
  '| Language | JavaScript (CommonJS) |',
  '| Runtime | Node.js 24 LTS recommended, minimum 22.14 |',
  '| Library | discord.js v14 |',
  '| Working directory | Repository root (`.`) |',
  '| Entry point | `index.js` |',
  '| Build / install command | `npm install --omit=dev` |',
  '| Start command | `npm start` |',
  '| Environment secret | `DISCORD_TOKEN` |','',
  '## Slash commands','',
  ...(rows.length?['| Command | Description and inputs | Required permissions | Reply |','| --- | --- | --- | --- |',...rows,'',
  'Angle brackets mark required inputs. Square brackets mark optional inputs. Select values in Discord’s slash-command picker. Members need all permissions listed for a command. Reply visibility applies to interaction responses. Separate channel posts remain visible to the channel.']:['No slash commands configured.']),'',
  '## Connect Discord','',
  '1. Create a dedicated bot application in the [Discord Developer Portal](https://discord.com/developers/applications). Startup replaces this application’s global command list.',
  intents.length?'2. In **Bot → Privileged Gateway Intents**, enable '+intents.map(x=>'**'+x+'**').join(' and ')+'.':'2. The configured events require no privileged gateway intents.',
  '3. Install the bot on your server with the `bot` and `applications.commands` scopes. Grant the permissions needed for the configured actions. For role changes, place the bot’s role above the roles it manages.',
  '4. Set `DISCORD_TOKEN` as a secret on your host. For local use, copy `.env.example` to `.env` and enter the token there. Never commit the token or share a ZIP containing it.','',
  '## Run locally','',
  'From the folder containing `package.json`, run:','','```sh','npm install --omit=dev','npm start','```','',
  'Keep the process running. When the log shows `Ready as`, open Discord and type `/` to find the commands.','',
  '## Deploy on Render','',
  '1. Connect the bot repository and choose a Web Service with the Node runtime or a paid Background Worker. Leave the root directory blank when package.json is at the repository root.',
  '2. Set the build command to `npm install --omit=dev`, start command to `npm start`, and add `DISCORD_TOKEN` as a secret.',
  '3. For a [Web Service](https://render.com/docs/web-services#port-binding), leave `PORT` at its platform default and set Health Check Path to `/health`. A Background Worker needs no health check.',
  '4. Deploy and look for `Ready as` in the logs. On a web service, GET or HEAD requests to `/`, `/health` and `/healthz` return 200 after Discord connects and commands register, or 503 while unavailable.','',
  'A [free Render web service](https://render.com/docs/free#spinning-down-on-idle) can sleep after 15 minutes without inbound traffic. Discord commands do not wake a sleeping bot. Choose always-on compute for continuous availability.','',
  '## Hosting options','',
  'Choose a host that keeps a Node.js process online. On web services the bot listens on `0.0.0.0` using the host-provided `PORT`. On workers and local machines without `PORT`, the bot runs without an HTTP server. Run a single instance and enable automatic restarts.','',
  '| Host | Cost model | Setup |','| --- | --- | --- |',
  '| [Oracle Cloud Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) | Free within eligible limits | Use an eligible Linux VM and a process manager. Capacity varies and idle instances may be reclaimed. |',
  '| [Google Cloud Compute Engine](https://docs.cloud.google.com/free/docs/free-cloud-features) | Free-tier VM allowance | Choose an eligible e2-micro region. Review disk, network and public IP charges before provisioning. |',
  '| [Render Background Worker](https://render.com/docs/background-workers) | [Paid compute](https://render.com/pricing) | Connect your repo, choose Background Worker, then use the build and start commands above. |',
  '| [Railway](https://docs.railway.com/pricing) | Paid Hobby plan with usage billing | Deploy the GitHub repo as a persistent service. Set the secret and start command, and keep sleeping disabled. |','',
  'Check current limits and pricing before deploying. On a VM, install Node.js and use a supervisor such as systemd to restart the bot after reboot.','',
  '## Persistent data','',
  'Keep `globals.json`'+(flows.length?' and `settings.json`':'')+' on persistent storage in the working directory. Back up these files before redeploying. Ephemeral disks can erase saved configuration. Keep runtime data out of Git.'
 ]
 if(events.has('guildMemberAdd'))lines.push('','Invite attribution needs Manage Server and can be unavailable when multiple people join together.')
 return lines.join('\n')+'\n'
}
