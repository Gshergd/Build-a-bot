const watches={guildMemberAdd:'Member joins',guildMemberRemove:'Member leaves',guildMemberUpdate:'Member updated',messageCreate:'Message sent',messageDelete:'Message deleted',messageReactionAdd:'Reaction added',messageReactionRemove:'Reaction removed',channelCreate:'Channel created',channelDelete:'Channel deleted',roleCreate:'Role created',roleDelete:'Role deleted',voiceStateUpdate:'Voice state changed',guildBanAdd:'Member banned',guildBanRemove:'Member unbanned',inviteCreate:'Invite created',inviteDelete:'Invite deleted',threadCreate:'Thread created',threadDelete:'Thread deleted'}
const variable={variable:'Value',scope:'Local'},to={channel:'{channel}'},who={user:'{user}'},role={...who,role:''}
const actions={
 'Get field':{kind:'Channel',field:'channel',description:'',variable:'Welcome channel',scope:'Global',required:true},
 'Set lookout':{lookout:'someone joins',event:'guildMemberAdd'},'Get lookout':{lookout:'',user:'user',username:'username',timestamp:'timestamp',inviter:'inviter',userId:'userId',channel:'channel',message:'message',role:'role',emoji:'emoji'},'Disable lookout':{lookout:''},
 'Say':{message:'Hello {user}!'},'Send message':{...to,message:'Hello {user}!'},'Send embed':{...to,title:'Welcome to {server}!',message:'Hello {user}!',color:'#f2eb16',author:'',footer:'',thumbnail:'',image:'',url:'',timestamp:false},'Direct message':{...who,message:'Hello {user}!'},
 'Set variable':{...variable,value:''},'Increment':{...variable,value:'1'},'Random number':{...variable,max:'6'},
 'Compare':{left:'{Value}',operator:'equals',right:''},'Has role':role,'Wait':{seconds:'1'},
 'Add role':role,'Remove role':role,'Create role':{name:'Member',...variable},'Create channel':{name:'welcome',...variable},'Rename channel':{...to,name:'welcome'},'Set topic':{...to,message:'Welcome!'},'Slowmode':{...to,seconds:'10'},'Set nickname':{...who,name:'Member'},'Timeout':{...who,seconds:'60'}}
const action=(type,props)=>({type,...actions[type],...props}),uid=()=>crypto.randomUUID()
function state(name,x,y,items=[]){return {id:uid(),name,x,y,actions:items,ports:[]}}
function track(name,sub=false){
 const a=state(sub?'Event':'Home',45,65,sub?[action('Get lookout',{lookout:watchNames()[0]||''})]:[])

 return {name,states:[a],...(sub?{}:{commandVariable:'on command given'})}
}
let ci=0,ti=0,si=0,scaleFSM=1,owner,historyFSM=[]
const machines=()=>project.machines??=[],command=()=>machines()[ci],branch=()=>command()?.tracks[ti],selected=()=>branch()?.states[si],allActions=()=>machines().flatMap(c=>c.tracks.flatMap(t=>t.states.flatMap(s=>s.actions))),watchNames=()=>[...new Set(allActions().filter(a=>a.type==='Set lookout').map(a=>a.lookout))]
function checkpoint(){historyFSM.push(JSON.stringify(machines()));if(historyFSM.length>50)historyFSM.shift()}
function alter(fn){checkpoint();fn();workspace();save()}
function undoFSM(){if(historyFSM.length){project.machines=JSON.parse(historyFSM.pop());ci=ti=si=0;workspace();save()}}
function createGraph(sub=false){
 modal(sub?'New subfunction':'Create command','<label>'+(sub?'Function name':'Slash command')+'<input id="graphname" placeholder="'+(sub?'Welcome new members':'/welcome_setup')+'"></label><p>'+(sub?'Choose a named lookout in the event state.':'A Home state and a linked State 2 will be created.')+'</p><button class="primary wide" onclick="makeGraph('+sub+')">Create</button>')
}
function makeGraph(sub){
 const name=$('#graphname').value.trim().replace(/^\//,'')
 if(!name||!sub&&(!/^[a-z0-9_-]{1,32}$/.test(name)||machines().some(x=>x.name===name)))return $('#graphname').setCustomValidity('Choose a unique lowercase slash command.'),$('#graphname').reportValidity()
 dialog.close();alter(()=>{if(sub)ti=command().tracks.push(track(name,true))-1
 else{ci=machines().push({name,admin:true,private:false,description:'',tracks:[track('Command')]})-1;ti=0}si=0})
}
function welcomeExample(){
 if(machines().some(c=>c.name==='welcome_setup'))return toast('Welcome setup already exists')
 alter(()=>{
 const a=track('Command'),b=track('Greet member',true)
 for(const t of [a,b])t.states.push(state('State 2',265,65))
 a.states[0].actions=[action('Get field')]
 a.states[1].actions=[action('Say',{message:'Welcome setup completed in {Welcome channel}!'}),action('Set lookout')]
 b.states[0].actions[0].lookout='someone joins'
 b.states[1].actions=[action('Send embed',{channel:'{Welcome channel}',message:'Welcome {user}! You are member #{count}.',thumbnail:'{avatar}',timestamp:true})]
 ci=machines().push({name:'welcome_setup',description:'Choose the welcome channel',admin:true,private:false,tracks:[a,b]})-1;ti=si=0
 })
}
function chooseGraph(c,t,s=0){ci=c;ti=t;si=s;workspace()}
function workspace(){
 cancelWire()
 if(owner!==project){owner=project;ci=ti=si=0;historyFSM=[]}
 $('#project').innerHTML=I('bot')+esc(project.name)+I('chevron-down')
 $('#export').innerHTML=I('download')+' Export bot'
 const list=machines(),c=command(),t=branch(),s=selected()
 $('#tree').innerHTML='<h4>COMMANDS　'+list.length+'</h4><button class="primary wide" onclick="createGraph()">＋ Create</button>'+list.map((m,i)=>'<button class="wide '+(ci===i&&!ti?'selected':'')+'" onclick="chooseGraph('+i+',0)">/ '+esc(m.name)+'</button>'+m.tracks.slice(1).map((x,j)=>'<button class="child '+(ci===i&&ti===j+1?'selected':'')+'" onclick="chooseGraph('+i+','+(j+1)+')">↳ '+esc(x.name)+'</button>').join('')).join('')+(c?'<button class="wide outline" onclick="createGraph(true)">＋ Subfunction</button>':'')+'<hr><button onclick="welcomeExample()">✧ Welcome example</button><button onclick="fsmHelp()">Builder guide</button>'
 $('#bar').innerHTML='<b>'+esc(c?'/'+c.name+'　I　'+t.name:'Canvas')+'</b><span class="grow"></span><button onclick="undoFSM()">Undo</button><button onclick="zoomFSM(-1)">−</button>'+Math.round(scaleFSM*100)+'%<button onclick="zoomFSM(1)">+</button>'+(c?'<button class="outline" onclick="addNode()">＋ State</button>':'')
 $('#board').innerHTML=c?'<svg id="links"></svg>'+t.states.map(nodeHTML).join(''):'<div class="blank"><h2>Start with a command<span>.</span></h2><p>Create a slash command or explore the welcome example.</p><button class="primary" onclick="createGraph()">＋ Create command</button></div>'
 $('#board').style.zoom=scaleFSM
 $('#details').innerHTML=s?inspector(s):'<h4>INSPECTOR</h4><p>Select a state to edit its actions, variables and transitions.</p>'
 document.querySelectorAll('.node').forEach(n=>n.onpointerdown=e=>dragState(e,n))
 if(c){drawLinks();refreshPreview()}
}
function zoomFSM(n){scaleFSM=Math.max(.5,Math.min(1.6,scaleFSM+n*.1));workspace()}

let wiring=null
function nodeHTML(v,i){
 v.ports??=[]
 return '<div data-node="'+i+'" class="node '+(si===i?'chosen':'')+'" style="left:'+v.x+'px;top:'+v.y+'px">'+(!i?'<span class="startTag">START</span>':'')+'<strong title="'+v.actions.length+' actions">'+esc(v.name)+'</strong>'+v.ports.map((p,k)=>'<button class="port" title="Choose destination" onclick="wire('+i+','+k+')">'+esc(p.key)+' <b>●</b></button>').join('')+'</div>'
}
function wire(i,k){
 wiring=branch().states[i].ports[k]
 $('#board').classList.add('wiring')
 toast('Click a destination state or press Escape')
}
function cancelWire(){wiring=null;$('#board').classList.remove('wiring')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelWire()})
function setStart(){
 alter(()=>{
 const list=branch().states
 const [gate]=list[0].actions.splice(0,1)
 const [first]=list.splice(si,1)
 first.actions.unshift(gate);list.unshift(first);si=0
 })
}
function portEditor(s){
 const t=branch()
 return (ti&&si?'<button class="outline wide" onclick="setStart()">Make start · move lookout here</button>':'')+
 '<h4>TRANSITIONS</h4>'+s.ports.map((p,k)=>'<div class="route">'+inputFSM(p,'target',p.key,[['','Unlinked'],...t.states.filter(v=>v!==s).map(v=>[v.id,v.name])])+'<button aria-label="Remove transition" onclick="alter(()=>selected().ports.splice('+k+',1))">×</button></div>').join('')+
 (s.ports.length?'':'<small>Right-click a state to add variables.</small>')
}
function drawLinks(){
 const svg=$('#links');if(!svg)return
 const list=branch().states
 svg.innerHTML='<defs><marker id="tip" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path fill="#ece641" d="M0 0L8 4L0 8Z"/></marker></defs>'+list.map((s,i)=>s.ports.map((p,k)=>{
 const b=list.find(v=>v.id===p.target);if(!b)return ''
 const d=b.x>=s.x?1:-1,x=s.x+(d>0?142:0),end=b.x+(d>0?0:142),y=s.y+35+k*21,z=b.y+12,h=d*Math.max(38,Math.abs(x-end)*.45)
 return '<path d="M'+x+' '+y+' C'+(x+h)+' '+y+','+(end-h)+' '+z+','+end+' '+z+'" stroke="#ece641" stroke-width="1.6" fill="none" marker-end="url(#tip)"/>'
 }).join('')).join('')
}
function dragState(e,n){
 if(e.button!==0)return
 if(wiring){const p=wiring,dest=branch().states[+n.dataset.node];cancelWire();if(!dest.ports.includes(p))alter(()=>p.target=dest.id);return}
 if(e.target.closest('.port'))return
 n.setPointerCapture(e.pointerId)
 const i=+n.dataset.node,s=branch().states[i],x=s.x,y=s.y
 let moved=false
 n.onpointermove=v=>{if(!moved){checkpoint();moved=true}
 s.x=Math.max(4,Math.round(x+(v.clientX-e.clientX)/scaleFSM));s.y=Math.max(4,Math.round(y+(v.clientY-e.clientY)/scaleFSM));n.style.left=s.x+'px';n.style.top=s.y+'px';drawLinks()}
 n.onpointerup=n.onpointercancel=()=>{n.onpointermove=null;selectOnly(i);if(moved)save()}
}
function addNode(){insertState([selected().x+195,selected().y])}
function removeNode(){if(!confirm('Remove this '+(si?'state':ti?'subfunction':'command and its subfunctions')+'?'))return
 alter(()=>{if(si){const [old]=branch().states.splice(si,1);for(const s of branch().states)for(const p of s.ports)if(p.target===old.id)p.target='';si=0}
 else if(ti){command().tracks.splice(ti,1);ti=0}else{machines().splice(ci,1);ci=0}})}
function selectOnly(i){
 si=i
 document.querySelectorAll('#board .node').forEach((el,k)=>el.classList.toggle('chosen',k===i))
 $('#details').innerHTML=inspector(selected());refreshPreview()
}
function inputFSM(obj,k,label,options){
 const v=obj[k],index=bindings.push([obj,k])-1
 const attr=' onchange="changeFSM('+index+',this)"'
 return '<label>'+esc(label||k)+(options?'<select'+attr+'>'+options.map(([id,l])=>'<option value="'+esc(id)+'" '+(v===id?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>':typeof v==='boolean'?'<input type="checkbox" '+(v?'checked':'')+attr+'>':k==='message'?'<textarea'+attr+' oninput="previewDraft('+index+',this.value)">'+esc(v)+'</textarea>':'<input type="'+(k==='color'?'color':'text')+'" value="'+esc(v)+'"'+attr+'>')+'</label>'
}
let bindings=[]
function changeFSM(i,el){
 const [o,k]=bindings[i]
 if(k==='commandVariable'){
  const key=el.value.trim()
  if(!key||key.length>100||/[{}]/.test(key)||availableVars().has(key)&&key!==o[k]){
   el.value=o[k];return toast('Choose a unique variable name without braces.')
  }
  checkpoint()
  for(const p of o.states[0].ports)if(p.key===o[k])p.key=key
  o[k]=key;delete o.locals;save()
  document.querySelectorAll('#board .node:first-of-type .port').forEach((b,j)=>b.firstChild.textContent=o.states[0].ports[j].key+' ')
  return
 }
 checkpoint();o[k]=el.type==='checkbox'?el.checked:el.value;save()
 if(el.tagName==='SELECT'||el.type==='checkbox')workspace()
 else{refreshPreview();if(k==='name')document.querySelector('.node.chosen strong').textContent=selected().name}
}
function previewDraft(i,value){const [obj,k]=bindings[i],old=obj[k];obj[k]=value;refreshPreview();obj[k]=old}
function inspector(s){
 bindings=[]
 const choices={kind:['Channel','Role','User','String','Integer','Number','Boolean'],scope:['Local','Global'],operator:['equals','differs','contains','greater','less']}
 const t=branch()
 if(!ti)t.commandVariable??='on command given'
 return '<div class="line"><h4>STATE</h4><button onclick="removeNode()">'+I('trash-2')+'</button></div>'+inputFSM(s,'name','State')+
 (!si?(ti?inputFSM(t,'name','Function'):'<details class="act" open><summary>Create command</summary>'+inputFSM(command(),'name','Command')+inputFSM(command(),'description')+inputFSM(command(),'admin','Admin only')+inputFSM(command(),'private','Private reply')+inputFSM(t,'commandVariable','On command given → variable')+'</details>'):'')+
 s.actions.map((a,i)=>'<details class="act" '+(a===expandedAction?'open':'')+'><summary><input aria-label="Enable '+esc(a.type)+'" type="checkbox" '+(a.disabled?'':'checked')+' onchange="toggleAction('+i+',this)">'+esc(a.type)+'</summary>'+Object.keys(a).filter(k=>k!=='type'&&k!=='disabled').map(k=>inputFSM(a,k,a.type==='Get lookout'&&k!=='lookout'?k+' → variable':k,k==='event'?Object.entries(watches):k==='lookout'&&a.type!=='Set lookout'?[['','Choose lookout'],...watchNames().map(n=>[n,n])]:choices[k]?.map(n=>[n,n]))).join('')+(a.type==='Get lookout'?'':'<div class="line"><button onclick="moveAction('+i+',-1)">↑</button><button onclick="moveAction('+i+',1)">↓</button><button onclick="alter(()=>selected().actions.splice('+i+',1))">Remove</button></div>')+'</details>').join('')+
 '<button class="wide outline" onclick="openActions()">＋ Action Browser</button>'+portEditor(s)+'<div id="out"></div>'
}
function moveAction(i,d){let a=selected().actions;if(i+d<(ti&&si===0?1:0)||i+d>=a.length)return;alter(()=>a.splice(i+d,0,a.splice(i,1)[0]))}
function addAction(){
 const names=Object.keys(actions).filter(n=>n!=='Get lookout'&&(n!=='Get field'||!si&&!ti)&&(!ti||n!=='Say'))
 modal('Action Browser','<input placeholder="Search actions" oninput="filterAct(this.value)"><div id="actionList">'+names.map(n=>'<button class="wide outline" onclick="addNamed(this.textContent)">'+n+'</button>').join('')+'</div>')
}
function filterAct(q){document.querySelectorAll('#actionList button').forEach(b=>b.style.display=b.textContent.toLowerCase().includes(q.toLowerCase())?'':'none')}
let expandedAction
function addNamed(n){dialog.close();expandedAction=action(n);alter(()=>selected().actions.push(expandedAction))}
function toggleAction(i,el){
 checkpoint();selected().actions[i].disabled=!el.checked;save();refreshPreview()
}
function refreshPreview(){
 const a=selected().actions.find(x=>!x.disabled&&x.message)
 $('#out').innerHTML=a?'<h4>PREVIEW</h4><div class="chat"><strong>'+esc(project.name)+'</strong> <em>APP</em><div style="border-left:3px solid '+(a.color||'#5865f2')+';padding:8px"><b>'+esc(a.title||'')+'</b><br>'+sample(a.message).replaceAll('{Welcome channel}','#welcome')+'<br><small>'+esc(a.footer||'')+'</small></div></div>':''
}
function fsmHelp(){modal('Command studio','<p><b>Shortcuts</b><br>Right-click state · Choose variable<br>Double-click state · Add defined variables<br>Alt-click or double-click canvas · New state<br>N · New state or first command<br>A or double-click inspector space · Actions<br>Drag a row to a state · Connect<br>Alt-drag a row to empty space · Create and connect<br>F2 · Rename state<br>Ctrl/Cmd+D · Duplicate state without links or entry actions<br>Delete · Remove non-start state<br>Ctrl/Cmd+Z · Undo<br>Esc · Cancel link<br>? · Guide</p><p>Create a command. Right-click Home and choose the command variable, create another state, then click the variable row and destination. Finished always matches. True and false use action checks. Other variables match a nonempty truthy value. Add Get field in Home to collect typed inputs. Global values persist per server. Local values last for one run.</p><p>Drag states to arrange them. Next state links them. Compare and Has role select the false exit when a test fails. Add one test per state.</p><p>Set lookout enables a named event. Add a subfunction and select its Get lookout to map event data into variables. Use {user}, {timestamp} or your own names in messages.</p><p>Use IDs or variables for targets. Edit a field and leave it to save. Admin-only is required for server changes and global writes. Use the Welcome example to try it.</p>')}

function boardPoint(x,y){
 const rect=$('#board').getBoundingClientRect()
 return [Math.max(4,Math.round((x-rect.left)/scaleFSM)-71),
         Math.max(40,Math.round((y-rect.top)/scaleFSM)-12)]
}
function insertState(point,source,copy=false){
 alter(()=>{
  const states=branch().states,original=selected()
  const items=copy?structuredClone(original.actions.filter(a=>!['Get lookout','Get field'].includes(a.type))):[]
  const n=state(copy?original.name+' copy':'State '+(states.length+1),...point,items)
  if(copy)n.ports=original.ports.filter(p=>p.key!==branch().commandVariable).map(p=>({key:p.key,target:''}))
  while(states.some(v=>Math.abs(v.x-n.x)<150&&n.y<v.y+34+21*v.ports.length&&v.y<n.y+34+21*n.ports.length))n.y+=65
  if(source)source.target=n.id
  si=states.push(n)-1
 })
 $('#board .chosen').scrollIntoView({block:'nearest',inline:'nearest'})
}
function openActions(){
 if(!selected()||dialog.open)return
 addAction()
 dialog.querySelector('input')?.focus()
}
function installShortcuts(){
 const board=$('#board'),details=$('#details')
 if(!board)return
 board.title='Alt-click or double-click empty space to add a state'
 details.title='Double-click unused space for actions'
 function place(e){
  if(!branch()||e.target!==board)return
  insertState(boardPoint(e.clientX,e.clientY))
 }
 $('#scroll').addEventListener('pointerdown',e=>{
  if(e.button===0&&e.altKey&&branch()&&(e.target===board||e.target===$('#scroll'))){
   e.preventDefault();insertState(boardPoint(e.clientX,e.clientY))
  }
 })
 board.addEventListener('contextmenu',showVariables)
 board.addEventListener('dblclick',e=>{
  const node=e.target.closest('.node')
  if(!node||e.target.closest('button'))return
  selectOnly(+node.dataset.node)
  addPorts([...availableVars(true).keys()])
 })
 board.addEventListener('dblclick',e=>{if(!e.altKey)place(e)})
 details.addEventListener('dblclick',e=>{
  if(!e.target.closest('button,input,textarea,select,label,summary,a'))openActions()
 })
 board.addEventListener('pointerdown',e=>{
  const row=e.target.closest('.port')
  if(!row||e.button!==0)return
  const port=branch().states[+row.parentElement.dataset.node].ports[Array.from(row.parentElement.querySelectorAll('.port')).indexOf(row)]
  const finish=v=>{
   cleanup()
   if(Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<6)return
   const target=v.target.closest('.node')
   if(target&&target!==row.parentElement)alter(()=>port.target=branch().states[+target.dataset.node].id)
   else if(e.altKey&&v.target===board)insertState(boardPoint(v.clientX,v.clientY),port)
  }
  function cleanup(){
   document.removeEventListener('pointerup',finish)
   document.removeEventListener('pointercancel',cleanup)
  }
  document.addEventListener('pointerup',finish)
  document.addEventListener('pointercancel',cleanup)
 })
 document.addEventListener('keydown',e=>{
  if(dialog.open||!board.getClientRects().length||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return
  const key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
  let run
  if(ctrl&&key==='z'&&!e.shiftKey)run=undoFSM
  else if(ctrl&&key==='d'&&selected())run=()=>insertState([selected().x+195,selected().y],null,true)
  else if(ctrl)return
  else if(key==='n')run=()=>branch()?addNode():createGraph()
  else if(key==='a'&&selected())run=openActions
  else if(key==='delete'&&si>0)run=removeNode
  else if(key==='f2'&&selected())run=()=>{
   const field=Array.from(details.querySelectorAll('label')).find(l=>l.firstChild.textContent==='State')?.querySelector('input')
   field?.focus();field?.select()
  }
  else if(key==='?' )run=fsmHelp
  if(run){e.preventDefault();if(!e.repeat)run()}
 })
}
document.addEventListener('DOMContentLoaded',installShortcuts)

function availableVars(defined=false,placeholders=false){
 const vars=new Map()
 if(!defined){
  if(!placeholders)for(const key of ['finished','true','false'])vars.set(key,'Transition')
  for(const [key,description] of Object.entries({
   user:'Mentions the member who triggered this event.',username:'Discord username.',userId:'Discord user ID.',avatar:'Profile picture URL.',
   channel:'Channel where the event happened.',server:'Server name.',count:'Number of members in the server.',
   timestamp:'Discord timestamp for the event.',inviter:'Inviter when available for a member join.'
  }))vars.set(key,description)
 }
 if(!branch())return vars
 if(!ti&&(!si||placeholders))vars.set(branch().commandVariable||'on command given','Local · command received')
 for(const a of allActions())if(!a.disabled&&a.scope==='Global'&&a.variable)vars.set(a.variable,'Global · '+a.type)
 for(const v of branch().states)for(const a of v.actions){
  if(a.disabled)continue
  if(a.variable&&a.scope!=='Global')vars.set(a.variable,'Local · '+a.type)
  if(a.type==='Get lookout')for(const [key,value] of Object.entries(a)){
   if(!['type','lookout','disabled'].includes(key)&&value&&!vars.has(value))vars.set(value,'Lookout · '+key)
  }
 }
 return vars
}
function addPorts(keys){
 const s=selected(),fresh=keys.filter(key=>!s.ports.some(p=>p.key===key))
 if(!fresh.length)return toast('No more defined variables to add')
 alter(()=>s.ports.push(...fresh.map(key=>({key,target:''}))))
}
function showVariables(e){
 const n=e.target.closest('.node')
 if(!n)return
 e.preventDefault();cancelWire();selectOnly(+n.dataset.node)
 document.querySelector('.varMenu')?.remove()
 const menu=document.createElement('div')
 menu.className='varMenu';menu.popover='auto'
 menu.innerHTML='<b>Add transition</b><input placeholder="Find a variable" aria-label="Find a variable">'
 const search=menu.querySelector('input')
 for(const [key,hint] of availableVars()){
  const b=document.createElement('button')
  b.textContent=key;b.title=hint;b.disabled=selected().ports.some(p=>p.key===key)
  b.onclick=()=>{menu.hidePopover();addPorts([key])}
  menu.append(b)
 }
 search.oninput=()=>menu.querySelectorAll('button').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(search.value.toLowerCase()))
 search.onkeydown=v=>{if(v.key==='Enter')menu.querySelector('button:not([hidden]):enabled')?.click()}
 menu.ontoggle=v=>{if(v.newState==='closed')menu.remove()}
 document.body.append(menu);menu.showPopover()
 menu.style.left=Math.max(4,Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px'
 menu.style.top=Math.max(4,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px'
 search.focus()
}
function showPlaceholders(){
 const items=[...availableVars(false,true)]
 modal('Placeholders','<p>Click a placeholder to copy it into your message.</p><div class="tokens">'+items.map(([key,hint])=>'<button><strong>{'+esc(key)+'}</strong>'+esc(hint)+'</button>').join('')+'</div><div class="line"><span role="status"></span><button class="primary" onclick="dialog.close()">Done</button></div>')
 dialog.querySelectorAll('.tokens button').forEach((button,i)=>button.onclick=async()=>{
  const token='{'+items[i][0]+'}',feedback=dialog.querySelector('[role=status]')
  try{await navigator.clipboard.writeText(token);feedback.textContent='Copied '+token}
  catch{window.getSelection().selectAllChildren(button.firstChild);feedback.textContent='Press Ctrl/Cmd+C to copy the selection'}
 })
}
