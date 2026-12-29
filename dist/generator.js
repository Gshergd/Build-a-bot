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
 if(c.admin)cmd.setDefaultMemberPermissions(F.Administrator)
 const fields=c.tracks[0].states[0].actions.filter(a=>!a.disabled&&a.type==='Get field')
 for(const a of fields.sort((a,b)=>Number(b.required)-Number(a.required))){
 cmd['add'+a.kind+'Option'](o=>{
 o.setName(a.field).setDescription(a.description||a.variable).setRequired(a.required)
 if(a.kind==='Channel')o.addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)
 return o})
 }
 return cmd
 })
 const mention=u=>u?'<@'+u.id+'>':'unknown'
 async function execute(c,t,g,user,channel,i,event={}){
 const data=disk[g.id]??={vars:{},watch:{}},vars=Object.assign(Object.create(null),data.vars,{user:mention(user),username:user?.username||'unknown',userId:user?.id||'',avatar:user?.displayAvatarURL()||'',channel:channel?'<#'+channel.id+'>':'',server:g.name,count:g.memberCount,timestamp:'<t:'+Math.floor(Date.now()/1000)+':F>',...event})
 const fmt=v=>String(v??'').replace(/\{([^{}]+)\}/g,(m,k)=>String(vars[k]??m))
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
 const target=()=>g.channels.cache.get(id(a.channel)),member=()=>g.members.fetch(id(a.user)),text=fmt(a.message)
 const payload={content:text,allowedMentions:{parse:[],users:user?[user.id]:[]}}
 switch(a.type){
 case 'Get field':{
 const opt=i.options.get(a.field)
 store(a,opt?opt.channel?'<#'+opt.value+'>':opt.user?mention(opt.user):opt.role?'<@&'+opt.value+'>':opt.value:'');break}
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
 case 'Set lookout':data.watch[a.lookout]=a.event;persist();break
 case 'Disable lookout':delete data.watch[a.lookout];persist();break
 case 'Get lookout':{const source={...vars};for(const k of ['user','username','timestamp','inviter','channel','message','role','emoji','userId'])if(a[k])store({variable:a[k],scope:a.outputs?.[k]},source[k]??'unknown');break}
 case 'Say':if(i)await (i.replied?i.followUp(payload):i.editReply(payload));else await channel.send(payload);break
 case 'Send message':await target().send(payload);break
 case 'Send embed':{
 const e={description:text,color:parseInt(a.color.slice(1),16)}
 if(a.title)e.title=fmt(a.title)
 if(a.footer)e.footer={text:fmt(a.footer)}
 if(a.image)e.image={url:fmt(a.image)}
 if(a.thumbnail)e.thumbnail={url:fmt(a.thumbnail)}
 if(a.author)e.author={name:fmt(a.author)}
 if(a.url)e.url=fmt(a.url)
 if(a.timestamp)e.timestamp=new Date().toISOString()
 await target().send({embeds:[e],allowedMentions:{parse:[]}});break}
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
 if(c.admin&&!i.memberPermissions.has(F.Administrator))return i.reply({content:'Administrator required.',flags:64})
 await i.deferReply(c.private?{flags:64}:{})
 await execute(c,c.tracks[0],i.guild,i.user,i.channel,i)
 if(!i.replied)await i.editReply('Done.')
 }catch(e){log.error(e.message);if(i.deferred&&!i.replied)await i.editReply('Check variables and bot permissions.').catch(()=>{})}
 })
 for(const name of new Set(enabled.map(a=>a.event)))client.on(name,async(...args)=>{
 try{
 const x=args[0],obj=name.startsWith('messageReaction')?x.message:x
 const g=obj.guild;if(!g)return
 const u=name.startsWith('messageReaction')?args[1]:obj.author||obj.user||obj.member?.user
 if(u?.bot)return
 const inviter=name==='guildMemberAdd'?await inviteSnapshot(g):null
 const event={message:obj.content||'',role:name.startsWith('role')?'<@&'+obj.id+'>':'',emoji:x.emoji?.name||'',inviter:mention(inviter),event:name}
 if(name==='guildMemberAdd'&&obj.joinedTimestamp)event.timestamp='<t:'+Math.floor(obj.joinedTimestamp/1000)+':F>'
 const channel=name.startsWith('channel')?obj:obj.channel
 for(const c of graphs)for(const t of c.tracks.slice(1)){
 const gate=t.states[0].actions[0]
 if(!gate?.disabled&&gate?.type==='Get lookout'&&disk[g.id]?.watch[gate.lookout]===name)await execute(c,t,g,u,channel,null,event).catch(e=>log.error(e.message))
 }
 }catch(e){log.error(e.message)}
 })
 return commands
}

function runtime(adapter){
  const load=adapter?.load||require,log=adapter?.log||console
  const {Client,GatewayIntentBits:G,PermissionFlagsBits:F,ChannelType,SlashCommandBuilder}=load('discord.js')
  const fs=load('node:fs')
  const flows=load('./flows.json')
  const graphs=load('./machines.json')
  const events=graphs.flatMap(c=>c.tracks.flatMap(t=>t.states.flatMap(s=>s.actions.filter(a=>a.type==='Set lookout').map(a=>a.event))))
  const extra=[]
  if(events.some(e=>e.startsWith('guildMember')))extra.push(G.GuildMembers)
  if(events.some(e=>e.startsWith('message')))extra.push(G.GuildMessages,G.MessageContent,G.GuildMessageReactions)
  if(events.includes('voiceStateUpdate'))extra.push(G.GuildVoiceStates)
  if(events.some(e=>e.startsWith('guildBan')))extra.push(G.GuildModeration)
  if(events.some(e=>e.startsWith('invite')||e==='guildMemberAdd'))extra.push(G.GuildInvites)
  const client=new Client({intents:[G.Guilds,...extra,...(flows.some(p=>p.event)?[G.GuildMembers]:[])]})
  const custom=load("./machine.js")(client,graphs)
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
  client.once('clientReady',async()=>{
    await client.application.commands.set([...custom,...flows.map(commands)])
    log.log('Ready as '+client.user.tag)
  })
  if(adapter)return client
  if(!process.env.DISCORD_TOKEN)throw Error('Add DISCORD_TOKEN to .env')
  client.login(process.env.DISCORD_TOKEN)
}
function generate(project,token=''){
  const flows=[],files={}
  for(const d of catalog){
    const conf=project.flows[d.key]
    if(!conf)continue
    const {key,event,name,action,permission}=d
    const {more=[],...settings}=conf;for(const item of [{},...more])flows.push({...settings,...item,key,event,name,action,permission})
    files['packages/'+key+'.js']='module.exports = '+d.run.toString().replace(/^async run/,'async function run')+'\n'
  }
  const json=v=>JSON.stringify(v,null,2)+'\n'
  return {'machines.json':json(project.machines||[]),'machine.js':'module.exports = '+wireMachines.toString(),'index.js':'('+runtime.toString()+')()\n','flows.json':json(flows),...files,
    'package.json':json({name:'secretary-bot',private:true,scripts:{start:'node --env-file-if-exists=.env index.js'},engines:{node:'>=22.14'},dependencies:{'discord.js':'^14.22.1'}}),
    '.gitignore':'.env\nnode_modules/\nsettings.json\nglobals.json\nglobals.tmp\n','.env.example':'DISCORD_TOKEN=\n',
    ...token?{'.env':'DISCORD_TOKEN='+token+'\n'}:{},
    'README.md':'# '+project.name+'\n\nPreserve globals.json between runs. For member lookouts turn on Server Members Intent. For message lookouts turn on Message Content Intent. Invite attribution needs Manage Server and is approximate. Unknown inviters may occur. Deleted messages and reactions depend on cache. Use a dedicated Discord application. Startup replaces its global slash commands. Invite with bot and applications.commands scopes. Enable Server Members Intent for member events. Give only permissions needed for your actions (send messages, embed links, add reactions, manage roles or specific moderation permissions). Put the bot role above roles it manages. Only auto-assign safe roles.\n\nInstall Node 24 LTS. If .env is absent, copy .env.example to .env and set DISCORD_TOKEN. Run npm install then npm start in this directory. Keep this process running on your own machine or host. Preserve settings.json for server-specific destinations. Never share .env.\n\n'+flows.map(p=>'- /'+p.cmd+' — '+p.name+(p.event?' setup (overrides the default channel or role)':'')).join('\n')}
}
