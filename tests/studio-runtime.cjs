// Run with node --test tests/*.cjs. No network, filesystem writes or bot tokens.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {EventEmitter}=require('node:events')
const source=fs.readFileSync(require.resolve('../dist/generator.js'),'utf8')
const {generate,contentIssue}=vm.runInNewContext(source+'\n;({generate,contentIssue})')
const track=(name,...actions)=>({name,states:[{id:'start',name:'Start',ports:[],actions}]})
const graph=(name,actions,...tracks)=>({name,description:name,tracks:[track('Main',...actions),...tracks]})
const gate=lookout=>({type:'Get lookout',lookout})
const say=message=>({type:'Say',message})
class Builder{
  constructor(){this.options=[]}
  setName(name){this.name=name;return this}
  setDescription(description){this.description=description;return this}
  setDMPermission(){return this}
  setRequired(){return this}
  addSubcommand(fn){this.options.push(fn(new Builder()));return this}
  addStringOption(fn){return this.addSubcommand(fn)}
  addChannelOption(fn){return this.addSubcommand(fn)}
}
function setup(graphs,storage={}){
  const files=generate({name:'Example',machines:graphs,flows:{}})
  const wire=vm.runInNewContext(files['machine.js'],{module:{},console})
  const client=new EventEmitter(),posts=[],errors=[],warnings=[]
  const guild={id:'12',memberCount:5,channels:{cache:new Map()}}
  const channel={id:'21',name:'general',send:async body=>{
    posts.push(body)
    return {id:String(posts.length)}
  }}
  guild.channels.cache.set(channel.id,channel)
  client.guilds={cache:new Map([[guild.id,guild]])}
  client.user={id:'42'}
  const disk={
    existsSync:()=>!!storage.json,readFileSync:()=>storage.json??"{}",
    writeFileSync:storage.writeFileSync||((_,json)=>storage.json=json),renameSync(){}
  }
  const adapter={load:k=>k==='node:fs'?disk:{SlashCommandBuilder:Builder},log:{error:e=>errors.push(e),warn:w=>warnings.push(w)}}
  const commands=wire(client,JSON.parse(files['machines.json']),adapter)
  async function emit(event,data){
    for(const fn of client.listeners(event))await fn(data)
    assert.deepEqual(errors,[])
  }
  const invoke=(path,fields={},user='7',post,customId)=>emit('interactionCreate',{
    guild,channel,user:{id:user},message:{id:post},customId,
    commandName:path.split(' ')[0],inCachedGuild:()=>true,
    options:{getSubcommand:()=>path.split(' ')[1],get:k=>fields[k]},
    isChatInputCommand:()=>!post,isButton:()=>!!post,
    async deferReply(){this.deferred=true},
    async reply(body){this.replied=true;return channel.send(body)},
    async followUp(body){return this.reply(body)},async editReply(body){return this.reply(body)}
  })
  return {invoke,emit,posts,guild,channel,commands,adapter,errors,warnings}
}
test('subcommands register together with independent fields and server values',async()=>{
  const field=(field,kind)=>({type:'Get field',field,kind,variable:field+'Value',scope:'Global',required:true,channelType:'Any'})
  const env=setup([graph('group setup',[field('channel','Channel'),field('text','String')]),graph('group test',[say('{user}, {textValue}')])])
  assert.equal(env.commands.length,1)
  assert.equal(env.commands[0].options[0].options.length,2)
  assert.equal(env.commands[0].options[1].options.length,0)
  await env.invoke('group setup',{channel:{value:'21',channel:true},text:{value:'hello'}})
  await env.invoke('group test',{},'8')
  assert.equal(env.posts.at(-1).content,'<@8>, hello')
})
test('panels retain independent owners and per-user records across restarts',async()=>{
  const storage={}
  const graphs=[graph('shop',[{type:'Send components V2',reply:true,message:'Items',color:'#fff000',buttons:'A | a\nB | b\nC | c\nD | d\nE | e',handler:'Click',ownerOnly:true,denied:'Rejected'}],
    track('Click',gate('Panel interaction'),{type:'Update record',collection:'Items',mode:'Add',recordKey:'{userId}:{customId}',value:'1',variable:'qty'},say('{customId} {qty}')))]
  const env=setup(graphs,storage)
  await env.invoke('shop')
  await env.invoke('shop',{},'8')
  for(const id of 'abcde'){
    await env.invoke('',{},'7','1',id)
    assert.equal(env.posts.at(-1).content,id+' 1')
  }
  await env.invoke('',{},'8','1','a')
  assert.equal(env.posts.at(-1).content,'Rejected')
  assert.equal(env.posts.at(-1).flags,64)
  const restored=setup(graphs,storage)
  await restored.invoke('',{},'7','1','a')
  assert.equal(restored.posts.at(-1).content,'a 2')
  await restored.invoke('',{},'8','2','a')
  assert.equal(restored.posts.at(-1).content,'a 1')
})
test('direct mentions ignore replies, bots and unrelated messages',async()=>{
  const env=setup([{...graph('events',[],track('Ping',gate('Direct bot mention'),{type:'Random choice',items:'A|B|C|D|E',variable:'result'},{type:'Send message',message:'{result}',channel:'{channel}'})),eventsOnly:true}])
  assert.equal(env.commands.length,0)
  const msg={author:{id:'7'},channel:env.channel,guild:env.guild,content:'<@42>'}
  for(const extra of [{type:19},{reference:{}},{author:{bot:true}},{content:'<@99>'},{},{content:'Hi <@!42>'}])await env.emit('messageCreate',{...msg,...extra})
  assert.equal(env.posts.length,2)
  assert.ok(env.posts.every(p=>/^[ABCDE]$/.test(p.content)))
})
test('task captures survive restart and update the requested target',async()=>{
  const graphs=[graph('schedule',[{type:'Schedule task',taskKey:'one',seconds:'60',capture:'channel',handler:'Refresh'}],
    track('Refresh',gate('Scheduled task'),{type:'Server statistic',metric:'members_and_bots',variable:'stat'},{type:'Rename channel',channel:'{channel}',name:'Total: {stat}'}))]
  const storage={}
  await setup(graphs,storage).invoke('schedule')
  const env=setup(graphs,storage)
  env.channel.setName=name=>env.channel.name=name
  await env.adapter.tick(Date.now()+61000)
  assert.deepEqual(env.errors,[])
  assert.equal(env.channel.name,'Total: 5')
})
test('content limits include expanded placeholders, embed totals and component IDs',()=>{
  assert.equal(contentIssue(say('x'.repeat(2000))),undefined)
  assert.ok(contentIssue(say('{var}'),()=> 'x'.repeat(2001)))
  assert.ok(contentIssue({type:'Send embed',message:'a'.repeat(4096),footer:'b'.repeat(2000)}))
  assert.ok(contentIssue({type:'Send components V2',buttons:'A | dup\nB | dup'}))
})


test('server statistics cover members, bans, presence, and roles',async()=>{
  const metrics={
    members_and_bots:4,members_only:2,bots_only:2,banned_members:2,
    pending_members:1,members_with_certain_roles:2,roles_in_the_server:2,
    members_without_roles:2,online_with_certain_roles:1,offline_with_certain_roles:1,
    'online_members_(incl_bots)':2,'offline_members_(incl_bots)':2
  }
  const actions=Object.keys(metrics).flatMap(metric=>[{type:'Server statistic',metric,roleFilter:'<@&11>',variable:'result'},say('{result}')])
  const env=setup([graph('metrics',actions)])
  const member=(bot,pending,status,role)=>({user:{bot},pending,presence:{status},roles:{cache:new Map(role?[['11',{}]]:[])}})
  env.guild.memberCount=4
  env.guild.members={cache:new Map([[1,member(false,true,'offline',true)],[2,member(false,false,'online',true)],[3,member(true,false,'offline',false)]])}
  env.guild.roles={cache:new Map([[1,{}],[2,{}]])}
  env.guild.bans={fetch:async()=>new Map([[1,{}],[2,{}]])}
  await env.invoke('metrics')
  assert.deepEqual(env.posts.map(p=>Number(p.content)),Object.values(metrics))
})
test('interactive embed collects numbered answers',async()=>{
  const menu={type:'Send embed',title:'Choose',message:'Select a field',buttons:'Edit | edit | Primary',color:'#123456',handler:'Input',reply:true,lifetime:'300'}
  const prompt={type:'Ask for input',message:'Choose 1 or 2',items:'first\nsecond',variable:'response',max:'80',remove:true}
  const g=graph('settings',[menu],track('Input',gate('Panel interaction'),prompt,say('{response}')))
  const env=setup([g])
  await env.invoke('settings')
  assert.equal(env.posts[0].components[0].components[0].custom_id,'edit')
  let deleted=false
  env.adapter.ask=async()=>({content:'2',delete:async()=>{deleted=true}})
  await env.invoke('',{},'7','1','edit')
  assert.ok(deleted)
  assert.equal(env.posts.at(-1).content,'second')
})



test('editor checks Discord name, option, description, choice and aggregate limits',()=>{
  const noop={addEventListener(){}}
  const graphs=[graph('alpha setup',[])]
  const editor=['fsm','catalog-ui'].map(f=>fs.readFileSync(require.resolve('../dist/'+f+'.js'),'utf8')).join('\n')
  const {commandIssue,pathIssue}=vm.runInNewContext(editor+'\n;({commandIssue,pathIssue})',{window:noop,document:noop,project:{machines:graphs}})
  assert.ok(pathIssue('alpha'))
  assert.ok(pathIssue('Uppercase'))
  assert.equal(pathIssue('mañana'),undefined)
  assert.equal(pathIssue('a'.repeat(32)),undefined)
  assert.ok(pathIssue('a'.repeat(33)))
  assert.ok(pathIssue('extra',Array.from({length:100},(_,i)=>({name:'c'+i}))))
  assert.ok(pathIssue('root extra',Array.from({length:25},(_,i)=>({name:'root a'+i}))))
  const c=graphs[0],fields=c.tracks[0].states[0].actions
  c.description='x'.repeat(101)
  assert.ok(commandIssue(c))
  c.description=c.description.slice(1)
  while(fields.length<25)fields.push({type:'Get field',field:'field'+fields.length,kind:'String',description:'ok'})
  assert.equal(commandIssue(c),undefined)
  fields.push({...fields[0],field:'extra'})
  assert.ok(commandIssue(c))
  fields.at(-1).disabled=true
  fields[0].choices=Array.from({length:25},(_,i)=>String(i).padEnd(100,'a')).join('\n')
  assert.equal(commandIssue(c),undefined)
  fields[1].choices=fields[0].choices
  assert.match(commandIssue(c),/8,000/)
  fields[1].choices='x\nx'
  assert.ok(commandIssue(c))
})



test('welcome settings stay in memory on a read-only host and never require a database',async()=>{
  const field={type:'Get field',kind:'String',field:'text',variable:'Greeting',required:true,scope:'Global'}
  const graphs=[graph('welcome setup',[field]),graph('welcome test',[say('{user}, {Greeting}')])]
  const files=generate({name:'Example',flows:{},machines:graphs})
  assert.deepEqual(Object.keys(JSON.parse(files['package.json']).dependencies),['discord.js'])
  assert.doesNotMatch(Object.values(files).join('\n'),/mongodb|MONGO_URL|TASK_DATABASE/i)
  assert.match(files['README.md'],/BOT_STORAGE=memory/)
  const storage={writeFileSync(){throw Object.assign(Error('Read only'),{code:'EROFS'})}}
  const env=setup(graphs,storage)
  await env.invoke('welcome setup',{text:{value:'hello'}})
  await env.invoke('welcome setup',{text:{value:'welcome back'}})
  await env.invoke('welcome test',{},'8')
  assert.equal(env.posts.at(-1).content,'<@8>, welcome back')
  assert.equal(env.warnings.length,1)
  assert.match(env.warnings[0],/EROFS/)
  assert.equal(storage.json,undefined)
})
test('memory-only mode bypasses files and a broken snapshot is never overwritten',()=>{
  for(const memory of [true,false]){
    const env=memory?{BOT_STORAGE:'memory'}:{}
    const {botState}=vm.runInNewContext(source+'\n;({botState})',{process:{env}})
    let reads=0,warnings=0
    const state=botState({readFileSync(){reads++;return '{'},writeFileSync(){assert.fail('unexpected write')}},{warn(){warnings++}},'globals.json')
    state.data.example=7
    state.persist()
    assert.equal(state.data.example,7)
    assert.equal(reads,Number(!memory))
    assert.equal(warnings,Number(!memory))
  }
})
test('welcome settings recover across a restart when file snapshots are writable',async()=>{
  const field={type:'Get field',kind:'Channel',field:'channel',variable:'Destination',channelType:'Any',required:true,scope:'Global'}
  const graphs=[graph('welcome setup',[field]),graph('welcome test',[say('{Destination}')])]
  const disk={}
  await setup(graphs,disk).invoke('welcome setup',{channel:{value:'21',channel:true}})
  const restored=setup(graphs,disk)
  await restored.invoke('welcome test')
  assert.equal(restored.posts.at(-1).content,'<#21>')
})
