// Catalog extensions are shared by the action browser, inspector and guild preview.
const eventGroups={
 Members:{guildMemberAdd:'Member joins',guildMemberRemove:'Member leaves',guildMemberUpdate:'Member updated',memberNickname:'Nickname changed',memberRoleAdd:'Role assigned',memberRoleRemove:'Role removed',guildBanAdd:'Member banned',guildBanRemove:'Member unbanned'},
 Channels:{channelCreate:'Channel created',channelUpdate:'Channel edited',channelDelete:'Channel deleted',channelPinsUpdate:'Pins updated'},
 Voice:{voiceChannelCreate:'Voice channel created',voiceChannelUpdate:'Voice channel edited',voiceChannelDelete:'Voice channel deleted',voiceJoin:'Voice joined',voiceLeave:'Voice left',voiceMove:'Voice channel switched',voiceMute:'Muted',voiceUnmute:'Unmuted',voiceDeafen:'Deafened',voiceUndeafen:'Undeafened',voiceStreamStart:'Stream started',voiceStreamEnd:'Stream ended',voiceVideoStart:'Camera enabled',voiceVideoEnd:'Camera disabled',voiceStateUpdate:'Any voice change'},
 Messages:{messageCreate:'Message sent',messageUpdate:'Message edited',messageDelete:'Message deleted',messageDeleteBulk:'Messages bulk deleted',messageReactionAdd:'Reaction added',messageReactionRemove:'Reaction removed',messageReactionRemoveAll:'Reactions cleared',messageReactionRemoveEmoji:'Emoji reactions cleared'},
 Roles:{roleCreate:'Role created',roleUpdate:'Role edited',roleDelete:'Role deleted'},
 Threads:{threadCreate:'Thread created',threadUpdate:'Thread edited',threadDelete:'Thread deleted',threadMembersUpdate:'Thread members changed'},
 Components:{buttonClick:'Button clicked',menuSelect:'Menu selection'},
 Server:{guildUpdate:'Server edited',inviteCreate:'Invite created',inviteDelete:'Invite deleted',emojiCreate:'Emoji created',emojiUpdate:'Emoji edited',emojiDelete:'Emoji deleted',stickerCreate:'Sticker created',stickerUpdate:'Sticker edited',stickerDelete:'Sticker deleted'},
 Events:{guildScheduledEventCreate:'Scheduled event created',guildScheduledEventUpdate:'Scheduled event edited',guildScheduledEventDelete:'Scheduled event deleted',guildScheduledEventUserAdd:'Event subscriber added',guildScheduledEventUserRemove:'Event subscriber removed',stageInstanceCreate:'Stage started',stageInstanceUpdate:'Stage edited',stageInstanceDelete:'Stage ended'}
}
Object.assign(watches,...Object.values(eventGroups))
const accessFlags=['ManageGuild','ManageChannels','ManageRoles','ManageMessages','ManageThreads','ManageEvents','ModerateMembers','KickMembers','BanMembers','ManageNicknames','MoveMembers','MuteMembers','DeafenMembers','ManageWebhooks','ManageGuildExpressions','ViewAuditLog','ViewChannel','ReadMessageHistory','SendMessages','SendMessagesInThreads','CreatePublicThreads','CreatePrivateThreads','EmbedLinks','AttachFiles','AddReactions','MentionEveryone','UseExternalEmojis','UseApplicationCommands','CreateInstantInvite','Connect','Speak','Stream','UseVAD','ChangeNickname']
const readable=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2')
const eventData={
 Members:['user','username','userId','avatar','inviter','role','roleId','oldName','newName'],
 Channels:['channel','channelId','channelName','oldName','newName','oldTopic','topic'],
 Voice:['oldName','newName','user','username','userId','channel','channelId','channelName','oldChannel','newChannel','muted','deafened','streaming','camera'],
 Messages:['user','username','userId','message','oldMessage','messageId','messageUrl','channel','channelId','emoji','author','deletedCount'],
 Roles:['role','roleId','roleName','oldName','newName','color'],
 Threads:['channel','channelId','channelName','oldName','newName','parentChannel'],
 Components:['panelOwnerId','user','username','userId','customId','selection','messageId','channel','channelId'],
 Server:['user','inviteCode','inviter','emoji','oldName','newName','objectId'],Events:['user','objectId','oldName','newName','channel']
}
const eventCategory=name=>Object.keys(eventGroups).find(g=>Object.hasOwn(eventGroups[g],name))
function eventKeys(name){
 if(name==='scheduled')return ['event','server','taskKey','timestamp']
 if(!name)return []
 const keys=eventData[eventCategory(name)]||[]
 return [...new Set(['event','server','timestamp','count',...keys.filter(k=>{
  if(k==='oldMessage')return name==='messageUpdate'
  if(k==='deletedCount')return name==='messageDeleteBulk'
  if(k==='selection')return name==='menuSelect'
  if(k==='oldName'||k==='oldTopic')return name.endsWith('Update')||name==='memberNickname'
  if(k==='inviter')return name==='guildMemberAdd'||name.startsWith('invite')
  if(k==='emoji')return /Reaction|emoji/.test(name)
  if(name.startsWith('voiceChannel'))return ['oldName','newName','channel','channelId','channelName'].includes(k)
  return true
 })])]
}
for(const name of new Set(['event',...Object.values(eventData).flat()]))if(!builtins.includes(name))builtins.push(name)
const ref={...to,messageId:'{messageId}'},output={scope:'Local',variable:'Result'}
const metricKeys=['members_and_bots','members_only','bots_only','banned_members','pending_members','members_with_certain_roles','roles_in_the_server','members_without_roles','online_with_certain_roles','offline_with_certain_roles','online_members_(incl_bots)','offline_members_(incl_bots)']
const newActions={
 'Update record':[{collection:'',recordKey:'{userId}',mode:'Add',value:'1',...output},'Read, write or increment a persistent server record. Use placeholders in the key to separate users or items.'],
 'Ask for input':[{answerType:'Text',message:'Enter a value.',items:'',max:'80',remove:true,...output},'Prompt the interaction user for a message in this channel. Optional lines map numbered answers to values. Times out after 60 seconds.'],
 'Server statistic':[{metric:'members_and_bots',roleFilter:'',...output},'Count members, roles or bans. Use a metric name or a placeholder. Role filters take a role mention or ID.'],
 'Schedule task':[{handler:'',taskKey:'',seconds:'60',capture:''},'Repeat a Scheduled task subfunction. Capture a comma-separated list of variable names for this key. Minimum 60 seconds.'],
 'Run tasks':[{handler:''},'Run a scheduled subfunction now for each saved key in this server.'],
 'Cancel task':[{handler:'',taskKey:'{taskKey}'},'Stop a repeating task by handler and key.'],
 'Delete channel':[{channel:''},'Delete a selected channel. Requires Manage Channels.'],


 'Send components V2':[{...to,reply:false,color:'#5865f2',title:'Choose an option',message:'Hello {user}!',divider:true,buttons:'Continue | continue | Primary',menuId:'',options:''},'Build a Discord container with text, buttons and a select menu.'],
 'Edit message':[{...ref,message:'Updated'},'Change text on a message authored by the bot.'],
 'Delete message':[ref,'Delete a message by its saved ID.'],
 'Pin message':[ref,'Pin a message in its channel.'],
 'Unpin message':[ref,'Remove a channel pin.'],
 'React to message':[{...ref,reaction:'👍'},'Add a reaction to an existing message.'],
 'Create thread':[{...ref,name:'Discussion'},'Start a public thread from a message.'],
 'Typing indicator':[to,'Display a short typing indicator.'],
 'Create voice channel':[{name:'Lounge',...output},'Create a voice channel and store its mention.'],
 'Move member':[{...who,...to},'Move a connected member to a voice channel.'],
 'Disconnect member':[who,'Disconnect a member from voice.'],
 'Server mute':[{...who,enabled:true},'Mute or unmute a member on the server.'],
 'Server deafen':[{...who,enabled:true},'Deafen or undeafen a member on the server.'],
 'Rename role':[{role:'',name:'Member'},'Rename an editable server role.'],
 'Set role color':[{role:'',color:'#5865f2'},'Change a role’s display color.'],
 'Remove timeout':[who,'End a member timeout.'],
 'Reset nickname':[who,'Restore the member’s regular name.'],
 'Has permission':[{...who,permission:'ManageMessages'},'Branch on a Discord permission.'],
 'In voice':[who,'Check whether the member is connected to voice.'],
 'Is set':[{value:'{Value}'},'Test that a placeholder resolved to a nonempty value.'],
 'Calculate':[{left:'1',operation:'Add',right:'1',...output},'Calculate a numeric result and save it.'],
 'Format text':[{value:'{username}',format:'Uppercase',...output},'Transform text and save the result.'],
 'Random choice':[{items:'Yes | No',...output},'Pick a random item from a pipe-separated list.'],
 'Stop': [{},'End this execution immediately.']
}
for(const [type,[data,hint]] of Object.entries(newActions)){actions[type]=data;actionHints[type]=hint}
Object.assign(actions['Get field'],{channelType:'Any',choices:'',fallback:''})
Object.assign(actions['Set lookout'],{filterId:''})
Object.assign(actions['Send embed'],{footerIcon:'',reply:false,fields:''})
Object.assign(actions['Send message'],{reply:false})
const directGates={'Incoming message':'messageCreate','Direct bot mention':'messageCreate','Panel interaction':'buttonClick','Scheduled task':'scheduled'}
const gateEvent=gate=>Object.hasOwn(directGates,gate?.lookout)?directGates[gate.lookout]:allActions().find(x=>x.type==='Set lookout'&&x.lookout===gate?.lookout)?.event
const panelFields={handler:'',ownerOnly:false,denied:'This panel belongs to someone else.',lifetime:'0'}
Object.assign(actions['Send components V2'],panelFields)
Object.assign(actions['Send embed'],{buttons:'',...panelFields})
Object.assign(fieldNames,{handler:'Subfunction',ownerOnly:'Only opener',denied:'Denied reply',lifetime:'Expiry (sec)',recordKey:'Record key',taskKey:'Task key',roleFilter:'Role filter',capture:'Save variables'})
const actionCategories={
 'Data and automation':['Update record','Server statistic','Schedule task','Cancel task','Run tasks','Ask for input','Delete channel'],
 'Inputs and lookouts':['Get field','Set lookout','Get lookout','Disable lookout'],
 'Messages and components':['Say','Send message','Send embed','Send components V2','Direct message','Edit message','Delete message','Pin message','Unpin message','React to message','Typing indicator'],
 'Channels and voice':['Create channel','Rename channel','Set topic','Slowmode','Create thread','Create voice channel','Move member','Disconnect member','Server mute','Server deafen'],
 'Roles and members':['Add role','Remove role','Create role','Rename role','Set role color','Set nickname','Reset nickname','Timeout','Remove timeout'],
 'Variables and logic':['Set variable','Increment','Calculate','Format text','Random number','Random choice','Compare','Has role','Has permission','In voice','Is set','Wait','Stop']
}
const targetKeys=new Set(['user','role','channel','messageId'])
Object.assign(fieldNames,{filterId:'Component ID',channelType:'Channel type',reply:'Reply instead',choices:'Choices',fallback:'Default',messageId:'Message ID',menuId:'Menu ID',fields:'Embed fields',enabled:'Enabled'})
function permissionPanel(c){
 if(c.admin)return ''
 return '<details class="act permissionList"><summary>Required permissions · '+(c.permissions?.length||'Everyone')+'</summary><small>All selected permissions are required.</small>'+accessFlags.map(name=>'<label><input type="checkbox" '+(c.permissions?.includes(name)?'checked':'')+' onchange="togglePermission(this)" value="'+name+'">'+readable(name)+'</label>').join('')+'</details>'
}
function togglePermission(el){
 const c=command(),set=new Set(c.permissions||[])
 checkpoint();if(el.checked)set.add(el.value);else set.delete(el.value)
 c.permissions=[...set];save();el.closest('details').querySelector('summary').textContent='Required permissions · '+(set.size||'Everyone')
}
function eventPicker(e,index){
 const b=e.currentTarget.getBoundingClientRect()
 openStudioMenu(b.left,b.bottom,Object.entries(eventGroups).map(([title,list])=>[title,Object.entries(list).map(([id,name])=>[name,()=>changeFSM(index,{value:id,tagName:'SELECT'}),false,'activity'])]))
}
function targetPicker(e,index){
 const [a,k]=bindings[index],b=e.currentTarget.getBoundingClientRect()
 const bind=name=>{a[k]='{'+name+'}';expandedAction=a}
 const fields=command().tracks[0].states[0].actions.filter(f=>f.type==='Get field'&&!f.disabled&&(f.scope==='Global'||!ti))
 const rows=fields.filter(f=>f.variable&&(k==='messageId'?f.kind==='String':f.kind.toLowerCase()===k)).map(f=>[f.field+' → '+f.variable,()=>alter(()=>bind(f.variable))])
 if(!ti&&k!=='messageId')rows.unshift(['＋ Add '+k+' field',()=>activeFields(command()).length>=25?toast(fieldCap):alter(()=>{
  let field=k,n=2
  while(fields.some(f=>f.field===field))field=k+n++
  const variable='Selected '+field
  command().tracks[0].states[0].actions.unshift(action('Get field',{field,kind:k[0].toUpperCase()+k.slice(1),variable,scope:'Local',channelType:a.type==='Move member'?'Voice':'Any'}))
  bind(variable)
 })])
 openStudioMenu(b.left,b.bottom,[...rows,...variableMenus(bind),['None',()=>alter(()=>a[k]='')],['Enter ID or expression',()=>{
  modal('Target','<form id="targetForm"><input required id="targetValue" placeholder="Discord ID or {variable}" value="'+esc(a[k])+'"><button class="primary wide">Apply</button></form>')
  $('#targetForm').onsubmit=v=>{v.preventDefault();const value=$('#targetValue').value.trim();dialog.close();alter(()=>{a[k]=value;expandedAction=a})}
 }]])
}
function actionFields(a){
 if(a.type==='Get lookout'){
  const name=gateEvent(a)
  return ['lookout',...eventKeys(name)]
 }
 return [...new Set([...Object.keys(a),...Object.keys(actions[a.type]||{})])].filter(k=>{
  if(['ownerOnly','lifetime'].includes(k))return !!a.handler
  if(k==='denied')return !!a.handler&&a.ownerOnly
  if(['type','disabled','scope','outputs','collapsed'].includes(k))return false
  if(k==='channelType')return a.kind==='Channel'
  if(k==='choices')return a.kind==='String'
  if(k==='fallback')return !a.required
  if(k==='filterId')return eventCategory(a.event)==='Components'
  if(k==='channel'&&a.reply)return false
  return true
 })
}
function renderActionList(names){
 return Object.entries(actionCategories).map(([heading,types])=>{
  const visible=types.filter(n=>names.includes(n))
  return visible.length?'<section><h4>'+heading+'</h4>'+visible.map(n=>'<button class="wide outline" title="'+esc(actionHints[n])+'" onclick="addNamed(this.dataset.actionName)" data-action-name="'+n+'">'+n+'</button>').join('')+'</section>':''
 }).join('')
}
function actionProblem(c,a,main,t){
 const trigger=t?.states[0].actions[0]?.lookout
 const panel=!main&&trigger==='Panel interaction'
 const scheduled=!main&&trigger==='Scheduled task'
 if(a.handler||['Schedule task','Cancel task','Run tasks'].includes(a.type)){
  const gate=['Schedule task','Cancel task','Run tasks'].includes(a.type)?'Scheduled task':'Panel interaction'
  if(!a.handler||c.tracks.slice(1).filter(t=>t.name===a.handler&&t.states[0].actions[0]?.lookout===gate&&!t.states[0].actions[0]?.disabled).length!==1)return 'Select one subfunction with the '+gate+' lookout.'
 }
 if(a.type==='Server statistic'&&!metricKeys.includes(a.metric)&&!/^\{[^{}]+\}$/.test(a.metric))return 'Choose a server statistic.'
 if(a.type==='Schedule task'&&(!/^\d+$/.test(a.seconds)||+a.seconds<60||!a.taskKey.trim()))return 'Provide a task key and at least 60 seconds.'
 if(a.type==='Check expiry')return 'Remove this retired check and reconnect its branches.'
 if(a.type==='Update record'&&(!a.collection.trim()||!a.recordKey.trim()))return 'Supply a collection and record key.'
 if(a.type==='Ask for input'&&(!/^\d+$/.test(a.max)||+a.max<1||+a.max>2000))return 'Set the answer limit between 1 and 2,000.'
 if(a.type==='Ask for input'&&!main&&!panel)return 'Prompts require an interaction.'
 if(a.handler&&a.ownerOnly&&a.denied?.length>2000)return 'Denied replies allow 2,000 characters.'
 if(a.handler&&a.lifetime!==undefined&&!/^\d+$/.test(a.lifetime))return 'Use whole seconds for panel expiry, or 0 for no expiry.'
 if(a.type==='Set lookout'&&Object.hasOwn(directGates,a.lookout))return 'Choose a different lookout name. This one is reserved.'
 if(a.type==='Set lookout'&&!eventCategory(a.event))return 'Choose a Discord event for Set lookout.'
 const requirements={
  'Run tasks':'ManageChannels','Delete channel':'ManageChannels','Schedule task':'ManageChannels','Cancel task':'ManageChannels','Create channel':'ManageChannels','Create voice channel':'ManageChannels','Rename channel':'ManageChannels','Set topic':'ManageChannels','Slowmode':'ManageChannels',
  'Add role':'ManageRoles','Remove role':'ManageRoles','Create role':'ManageRoles','Set role color':'ManageRoles','Rename role':'ManageRoles',
  'Timeout':'ModerateMembers','Remove timeout':'ModerateMembers','Set nickname':'ManageNicknames','Reset nickname':'ManageNicknames',
  'Server mute':'MuteMembers','Server deafen':'DeafenMembers','Disconnect member':'MoveMembers','Move member':'MoveMembers',
  'Delete message':'ManageMessages','Pin message':'ManageMessages','Unpin message':'ManageMessages','Edit message':'ManageMessages',
  'Set lookout':'ManageGuild','Disable lookout':'ManageGuild','Get lookout':Object.hasOwn(directGates,trigger)?null:'ManageGuild','Direct message':'ManageGuild'
 }
 const needs=new Set([requirements[a.type]])
 if(!main&&!panel&&!scheduled&&trigger!=='Incoming message'&&trigger!=='Direct bot mention'||a.scope==='Global'||Object.values(a.outputs||{}).includes('Global'))needs.add('ManageGuild')
 if(!a.reply&&['Send embed','Send message','Send components V2','Typing indicator','React to message','Create thread'].includes(a.type)&&a.channel!=='{channel}')needs.add('ManageMessages')
 if(!c.admin)for(const p of needs)if(p&&!c.permissions?.includes(p))return a.type+' requires '+readable(p)+' or Admin only.'
 if(a.reply&&!main&&!panel)return 'Channel replies need a command. Select a destination channel instead.'
 if(a.type!=='Get lookout')for(const k of targetKeys)if(k in a&&!a[k]&&!(k==='channel'&&a.reply))return 'Choose '+k+' for '+a.type+'.'
 return contentIssue(a)

}

function blankAction(type){
 const a=action(type)
 for(const k of Object.keys(a)){
  if(k==='variable'||k==='lookout'||targetKeys.has(k)||type==='Get lookout'&&k!=='type'||['left','value'].includes(k)&&String(a[k]).startsWith('{'))a[k]=''
 }
 if('scope' in a)a.scope='Local'
 if(type==='Get field'){a.kind='String';a.field='input';a.description=''}
 if(type==='Set lookout')a.event=''
 return a
}
function rememberFold(el){
 if(!el.isConnected||!selected())return
 const target=el.hasAttribute('data-action')?selected().actions[+el.dataset.action]:command()
 if(!target||!!target.collapsed===!el.open)return
 target.collapsed=!el.open;save()
}
function fieldToken(a){
 if(!a.variable)return '<small class="fieldNote">Choose a variable to use this input in messages.</small>'
 return '<button type="button" class="copyField" onclick="copyField(this)" title="Copy placeholder"><code>{'+esc(a.variable)+'}</code>'+I('copy')+'</button>'
}
async function copyField(btn){
 const token=btn.querySelector('code').textContent
 try{await navigator.clipboard.writeText(token);toast('Copied '+token)}
 catch{window.getSelection().selectAllChildren(btn.querySelector('code'));toast('Press Ctrl/Cmd+C')}
}
function slapExample(){
 if(pathIssue('slap'))return toast(pathIssue('slap'))
 if(machines().some(c=>c.name==='slap'))return toast('Slap example already exists')
 alter(()=>{
  const t=track('Command'),reply=state('Reply',305,65,[action('Say',{message:'{Target} got slapped by {user}!'})])
  t.states[0].actions=[action('Get field',{kind:'User',field:'target',description:'Choose a member',variable:'Target',scope:'Local'})]
  t.states.push(reply);t.states[0].ports=[{key:'on command given',target:reply.id}]
  ci=machines().push({name:'slap',description:'Give a member a playful slap',admin:false,private:false,tracks:[t]})-1
  ti=si=0;inspectorPage='actions'
 })
}

const fieldCap='Discord allows 25 enabled fields per command.'
const commandCap='Discord allows 100 slash commands.'
const activeFields=c=>c.tracks[0].states[0].actions.filter(a=>a.type==='Get field'&&!a.disabled)
const validName=s=>!!s&&/^[-_\u02bc\p{L}\p{N}\p{sc=Deva}\p{sc=Thai}]{1,32}$/u.test(s)&&s===s.toLowerCase()
function pathIssue(name,list=machines(),self){
 const [root,child,...extra]=name.split(' ')
 if(!validName(root)||extra.length||child!==undefined&&!validName(child))return 'Use a lowercase name or parent subcommand, 1-32 characters per part.'
 const siblings=list.filter(x=>x!==self&&x.name.split(' ')[0]===root)
 if(siblings.some(x=>x.name===name))return 'That command already exists.'
 if(siblings.some(x=>!child||!x.name.includes(' ')))return 'A slash command cannot also be a subcommand parent.'
 if(siblings.length>=25)return 'A parent allows 25 subcommands.'
 if(new Set([...list.filter(x=>x!==self).map(x=>x.name.split(' ')[0]),root]).size>100)return commandCap
}
function commandIssue(c){
 if((c.allowDM||c.userInstall)&&(c.admin||c.permissions?.length))return 'Remove server permission requirements before enabling private contexts.'
 const path=pathIssue(c.name,machines(),c)
 if(path)return path
 const root=c.name.split(' ')[0],family=machines().filter(x=>x.name.split(' ')[0]===root)
 if(family.some(x=>!!x.allowDM!==!!c.allowDM||!!x.userInstall!==!!c.userInstall))return 'Use matching installation and DM settings for all subcommands.'
 let size=c.name.includes(' ')?2*root.length:0
 for(const item of family){
  const error=checkFields(item)
  if(typeof error==='string')return error
  size+=error
 }
 if(size>8000)return 'Command, fields and choices use '+size+' of 8,000 characters.'
}
function checkFields(c){
 const fields=activeFields(c)

 if(fields.length>25)return fieldCap
 let size=0
 for(const o of [c,...fields]){
  const name=o===c?c.name.split(' ').at(-1):o.field,label=o===c?'Command':'Field '+name
  if(!validName(name))return label+' needs 1-32 lowercase letters, numbers, underscores or hyphens.'
  if(o!==c&&fields.some(x=>x!==o&&x.field===name))return label+' name is already used.'
  const desc=o.description||(o===c?c.name:o.variable)||''
  if(!desc.trim()||desc.length>100)return label+' needs a description of 1-100 characters or a valid default.'
  size+=name.length+desc.length
  if(o.kind==='String'){
   if(o.choices?.trim().startsWith('{')){
    try{studioFormats().catalog(o)}catch(e){return e.message}
    continue
   }
   const choices=(o.choices||'').split('\n').map(v=>v.trim()).filter(Boolean)
   if(choices.length>25||choices.some(v=>v.length>100)||new Set(choices).size!==choices.length)return label+' allows 25 distinct choices of up to 100 characters each.'
   size+=choices.reduce((n,v)=>n+2*v.length,0)
  }
 }
 return size
}
function inputLimit(o,k){
 if(o===command())return {name:65,description:100}[k]
 if(o.type==='Get field')return {field:32,description:100}[k]
 if(o.type==='Send embed')return {title:256,message:4096,footer:2048,author:256}[k]
 if(o.type==='Send components V2'&&k==='menuId')return 100
 if(k==='message'&&['Say','Send message','Direct message','Edit message','Ask for input'].includes(o.type))return 2000
 if(k==='name'&&o.type)return o.type==='Set nickname'?32:100
}
function editIssue(o,k,v){
 if(o===command()&&k==='name')return pathIssue(v,machines(),o)
 if(o.type==='Get field'&&k==='field'){
  if(!validName(v))return 'Use 1-32 lowercase letters, numbers, underscores or hyphens.'
  if((k==='name'?machines():activeFields(command())).some(x=>x!==o&&x[k]===v))return 'That name is already in use.'
 }
 if(k==='description'&&v&&!v.trim())return 'Type a description or leave it empty for the default.'
}
function countText(o,k,v,max){
 if(o===command()&&k==='name')return v.split(' ').map(part=>[...part].length+' / 32').join(' + ')
 return v.length+' / '+max
}
function showLimit(i,el){
 const [o,k]=bindings[i],issue=editIssue(o,k,el.value)
 el.nextElementSibling.textContent=issue||countText(o,k,el.value,el.maxLength)
 el.setAttribute('aria-invalid',String(!!issue))
 return issue
}
