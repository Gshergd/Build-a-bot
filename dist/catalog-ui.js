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
 Components:['user','username','userId','customId','selection','messageId','channel','channelId'],
 Server:['user','inviteCode','inviter','emoji','oldName','newName','objectId'],Events:['user','objectId','oldName','newName','channel']
}
const eventCategory=name=>Object.keys(eventGroups).find(g=>Object.hasOwn(eventGroups[g],name))
function eventKeys(name){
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
const newActions={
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
Object.assign(actions['Send embed'],{reply:false,fields:''})
Object.assign(actions['Send message'],{reply:false})
const actionCategories={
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
 if(!ti&&k!=='messageId')rows.unshift(['＋ Add '+k+' field',()=>alter(()=>{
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
  const name=allActions().find(x=>x.type==='Set lookout'&&x.lookout===a.lookout)?.event
  return ['lookout',...eventKeys(name)]
 }
 return Object.keys(a).filter(k=>{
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
function actionProblem(c,a,main){
 if(a.type==='Set lookout'&&!eventCategory(a.event))return 'Choose a Discord event for Set lookout.'
 const requirements={
  'Create channel':'ManageChannels','Create voice channel':'ManageChannels','Rename channel':'ManageChannels','Set topic':'ManageChannels','Slowmode':'ManageChannels',
  'Add role':'ManageRoles','Remove role':'ManageRoles','Create role':'ManageRoles','Set role color':'ManageRoles','Rename role':'ManageRoles',
  'Timeout':'ModerateMembers','Remove timeout':'ModerateMembers','Set nickname':'ManageNicknames','Reset nickname':'ManageNicknames',
  'Server mute':'MuteMembers','Server deafen':'DeafenMembers','Disconnect member':'MoveMembers','Move member':'MoveMembers',
  'Delete message':'ManageMessages','Pin message':'ManageMessages','Unpin message':'ManageMessages','Edit message':'ManageMessages',
  'Set lookout':'ManageGuild','Disable lookout':'ManageGuild','Get lookout':'ManageGuild','Direct message':'ManageGuild'
 }
 const needs=new Set([requirements[a.type]])
 if(!main||a.scope==='Global'||Object.values(a.outputs||{}).includes('Global'))needs.add('ManageGuild')
 if(!a.reply&&['Send embed','Send message','Send components V2','Typing indicator','React to message','Create thread'].includes(a.type)&&a.channel!=='{channel}')needs.add('ManageMessages')
 if(!c.admin)for(const p of needs)if(p&&!c.permissions?.includes(p))return a.type+' requires '+readable(p)+' or Admin only.'
 if(a.reply&&!main)return 'Channel replies need a command. Select a destination channel instead.'
 if(a.type!=='Get lookout')for(const k of targetKeys)if(k in a&&!a[k]&&!(k==='channel'&&a.reply))return 'Choose '+k+' for '+a.type+'.'
 const rows=k=>String(a[k]||'').split('\n').map(s=>s.trim()).filter(Boolean)
 if(a.type==='Get field'&&a.kind==='String'&&(rows('choices').length>25||rows('choices').some(v=>v.length>100)))return 'Use up to 25 choices of 100 characters each.'
 if(a.type==='Send embed'&&(rows('fields').length>25||rows('fields').some(v=>!v.split('|')[1]?.trim())))return 'Check the embed field lines.'
 if(a.type==='Send components V2'){
  const ids=rows('buttons').map(v=>v.split('|')[1]?.trim())
  if(a.menuId)ids.push(a.menuId)
  if(rows('buttons').length>5||ids.some(v=>!v||v.length>100)||new Set(ids).size!==ids.length)return 'Use up to five buttons with distinct component IDs.'
  if(!!a.menuId!==!!rows('options').length||rows('options').length>25)return 'Provide a menu ID and 1–25 options together.'
 }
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
 if(machines().some(c=>c.name==='slap'))return toast('Slap example already exists')
 alter(()=>{
  const t=track('Command'),reply=state('Reply',305,65,[action('Say',{message:'{Target} got slapped by {user}!'})])
  t.states[0].actions=[action('Get field',{kind:'User',field:'target',description:'Choose a member',variable:'Target',scope:'Local'})]
  t.states.push(reply);t.states[0].ports=[{key:'on command given',target:reply.id}]
  ci=machines().push({name:'slap',description:'Give a member a playful slap',admin:false,private:false,tracks:[t]})-1
  ti=si=0;inspectorPage='actions'
 })
}
