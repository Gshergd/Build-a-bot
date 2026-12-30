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
 const a=state(sub?'Event':'Home',45,65,sub?[blankAction('Get lookout')]:[])

 return {name,states:[a],...(sub?{}:{commandVariable:'on command given'})}
}
let ci=0,ti=0,si=0,scaleFSM=1,owner,historyFSM=[]
const machines=()=>project.machines??=[],command=()=>machines()[ci],branch=()=>command()?.tracks[ti],selected=()=>branch()?.states[si],allActions=()=>machines().flatMap(c=>c.tracks.flatMap(t=>t.states.flatMap(s=>s.actions))),watchNames=()=>[...new Set(allActions().filter(a=>a.type==='Set lookout').map(a=>a.lookout))]
function checkpoint(){historyFSM.push({data:JSON.stringify(machines()),ci,ti,si});if(historyFSM.length>50)historyFSM.shift()}
function alter(fn){checkpoint();fn();workspace();save()}
function undoFSM(){if(historyFSM.length){const old=historyFSM.pop();project.machines=JSON.parse(old.data);ci=old.ci;ti=old.ti;si=old.si;workspace();save()}}
function createGraph(sub=false){

 modal(sub?'New subfunction':'Create command','<label>'+(sub?'Function name':'Slash command')+'<input id="graphname" oninput="checkGraphName(this)" placeholder="'+(sub?'Welcome new members':'/welcome_setup')+'"><small class="nameLimit"></small></label><p>'+(sub?'Choose a named lookout in the event state.':'Use a single name or a parent and subcommand, like /welcome setup. Each part allows 1-32 lowercase letters, numbers, underscores or hyphens.')+'</p><button class="primary wide" onclick="makeGraph('+sub+')">Create</button>')
}
function checkGraphName(input){
 input.setCustomValidity('')
 if(!input.placeholder.startsWith('/'))return
 const name=input.value.trim().replace(/^\//,'')
 input.nextElementSibling.textContent=pathIssue(name)||name.split(' ').map(part=>[...part].length+' / 32').join(' + ')
}
function makeGraph(sub){
 $('.fsm').dataset.pane=''
 const name=$('#graphname').value.trim().replace(/^\//,'')
 const issue=sub?((!name||command().tracks.some(t=>t.name===name))&&'Enter a unique function name.'):pathIssue(name)
 if(issue)return $('#graphname').setCustomValidity(issue),$('#graphname').reportValidity()
 dialog.close();alter(()=>{if(sub)ti=command().tracks.push(track(name,true))-1
 else{ci=machines().push({name,admin:true,private:false,description:'',tracks:[track('Command')]})-1;ti=0}si=0})
}
function welcomeExample(){
 if(pathIssue('welcome_setup'))return toast(pathIssue('welcome_setup'))
 if(machines().some(c=>c.name==='welcome_setup'))return toast('Welcome setup already exists')
 alter(()=>{
 const a=track('Command'),b=track('Greet member',true)
 for(const t of [a,b])t.states.push(state('State 2',265,65))
 a.states[0].ports=[{key:'on command given',target:a.states[1].id}]
 b.states[0].ports=[{key:'finished',target:b.states[1].id}]
 a.states[1].name='Confirm and listen';b.states[1].name='Send welcome'
 a.states[0].actions=[action('Get field',{channelType:'Text'})]
 a.states[1].actions=[action('Say',{message:'Welcome setup completed in {Welcome channel}!'}),action('Set lookout')]
 b.states[0].actions[0].lookout='someone joins'
 b.states[1].actions=[action('Send embed',{channel:'{Welcome channel}',message:'Welcome {user}! You are member #{count}.',thumbnail:'{avatar}',timestamp:true})]
 ci=machines().push({name:'welcome_setup',description:'Choose the welcome channel',admin:true,private:false,tracks:[a,b]})-1;ti=si=0
 })
}
function chooseGraph(c,t,s=0){$('.fsm').dataset.pane='';ci=c;ti=t;si=s;workspace()}
function workspace(){
 cancelWire()
 if(owner!==project){owner=project;ci=ti=si=0;historyFSM=[]}
 $('#project').innerHTML=I('bot')+'<span>'+esc(project.name)+'</span>'+I('chevron-down')
 $('#export').innerHTML=I('download')+'<span>Export bot</span>'
 const list=machines(),c=command(),t=branch(),s=selected()
 renderCommandTree(list)
 $('#bar').innerHTML='<b>'+esc(c?'/'+c.name+'　I　'+t.name:'Canvas')+'</b><span class="grow"></span><button onclick="undoFSM()">Undo</button><button onclick="zoomFSM(-1)">−</button>'+Math.round(scaleFSM*100)+'%<button onclick="zoomFSM(1)">+</button>'+(c?'<button class="outline" onclick="addNode()">＋ State</button>':'')
 canvasTools(t)
 $('#board').innerHTML=c?'<svg id="links"></svg>'+t.states.map(nodeHTML).join(''):'<div class="blank"><h2>Start with a command<span>.</span></h2><p>Create a slash command or explore the welcome example.</p><button class="primary" onclick="createGraph()">＋ Create command</button></div>'
 $('#board').style.zoom=scaleFSM;positionBoard()
 $('#details').innerHTML=s?inspector(s):'<h4>INSPECTOR</h4><p>Select a state to edit its actions, variables and transitions.</p>'
 document.querySelectorAll('#board .node').forEach(n=>n.onpointerdown=e=>dragState(e,n))
 if(c){drawLinks();checkGraph()}
}
function zoomFSM(n){scaleFSM=Math.max(.5,Math.min(1.6,scaleFSM+n*.1));workspace()}

let wiring=null
function nodeHTML(v,i){
 v.ports??=[]
 return '<div data-node="'+i+'" class="node '+(si===i?'chosen':'')+'" style="left:'+v.x+'px;top:'+v.y+'px">'+(!i?'<span class="startTag">START</span>':'')+'<strong title="'+v.actions.length+' actions">'+esc(v.name)+'</strong>'+v.ports.map((p,k)=>'<button class="port" title="Choose destination" onclick="wire('+i+','+k+')">'+esc(p.key)+' <b>●</b></button>').join('')+'</div>'
}
function wire(i,k){
 previewRow=document.querySelectorAll('.node')[i].querySelectorAll('.port')[k]
 wiring=branch().states[i].ports[k]
 $('#board').classList.add('wiring')
 toast('Click a destination state or press Escape')
}
function cancelWire(){
 stopDrag?.();previewRow=null
 document.querySelector('.wireTarget')?.classList.remove('wireTarget')
 $('#liveWire')?.remove()
 wiring=null;$('#board').classList.remove('wiring')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelWire()})
function setStart(){
 alter(()=>{
 const list=branch().states
 const gate=list[0].actions[0]?.type==='Get lookout'?list[0].actions.shift():null
 const [first]=list.splice(si,1)
 if(gate)first.actions.unshift(gate);list.unshift(first);si=0
 })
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
function addNode(){insertState([selected().x+195,selected().y])}
function deleteTreeItem(c,t){
 const m=machines()[c]
 if(!m?.tracks[t])return
 const kind=t?'subfunction':'command'
 const name=t?m.tracks[t].name:'/'+m.name
 const count=m.tracks.length-1
 const scope=t?' from <strong>/'+esc(m.name)+'</strong>':count?' and '+count+' linked subfunction'+(count===1?'':'s'):''
 modal('Delete '+kind+'?', '<div class="treeConfirm">'+
  '<p>Remove <strong>'+esc(name)+'</strong>'+scope+'? All states and actions inside will be removed.</p>'+
  '<div><button autofocus data-cancel>Cancel</button><button data-delete>'+I('trash-2')+' Delete '+kind+'</button></div></div>')
 dialog.querySelector('[data-cancel]').onclick=()=>dialog.close()
 dialog.querySelector('[data-delete]').onclick=()=>{
  dialog.close()
  removeTreeItem(c,t,m)
 }
}
function removeTreeItem(c,t,m){
 alter(()=>{
  if(t){
   m.tracks.splice(t,1)
   if(ci===c){
    if(ti===t)ti=si=0
    else if(ti>t)ti--
   }
   return
  }
  const [deleted]=machines().splice(c,1)
  if(ci===c){ci=Math.max(0,Math.min(c,machines().length-1));ti=si=0}
  else if(ci>c)ci--
  const shared=deleted.tracks.flatMap(track=>(track.variables||[]).filter(d=>d.scope==='Global'))
  if(command()&&shared.length)(command().tracks[0].variables??=[]).push(...shared)
 })
}
function removeNode(){
 if(!si)return deleteTreeItem(ci,ti)
 alter(()=>{
  const [old]=branch().states.splice(si,1)
  for(const s of branch().states)for(const p of s.ports||[])if(p.target===old.id)p.target=''
  si=0
 })
}
function selectOnly(i){
 $('.fsm').dataset.pane=''
 group.clear()
 si=i
 document.querySelectorAll('#board .node').forEach((el,k)=>el.classList.toggle('chosen',k===i))
 $('#details').innerHTML=inspector(selected());checkGraph()
}
const fieldNames={commandVariable:'On command',variable:'Store in',userId:'User ID',url:'Link URL',kind:'Field type',field:'Field name',max:'Maximum',left:'First value',right:'Second value',lookout:'Lookout',username:'Username',operator:'Condition'}
function inputFSM(obj,k,label,options){
 const v=obj[k]??(obj.type==='Get lookout'?'':actions[obj.type]?.[k]??''),index=bindings.push([obj,k,options])-1
 const title=fieldNames[k]||label||k
 const max=inputLimit(obj,k)
 const attr=(max?' maxlength="'+max+'" oninput="showLimit('+index+',this)"':'')+' onchange="changeFSM('+index+',this)"'
 let control
 if(targetKeys.has(k)&&obj.type!=='Get lookout'){
  control='<button class="variableChoice" onclick="targetPicker(event,'+index+')">'+I('braces')+'<span>'+esc(v||'Select '+k+'…')+'</span>'+I('chevron-down')+'</button>'
 }else if(k==='commandVariable'||k==='variable'||k==='lookout'||obj.type==='Get lookout'){
  const def=definitions().find(d=>d.name===v)
  const scope=k==='lookout'?'Lookout':def?.scope||obj.scope||obj.commandScope||obj.outputs?.[k]||'Local'
  const type=def?.kind||(k==='commandVariable'?'Boolean':obj.kind)
  const hint=(v?v+' · ':'')+scope+(type?' · '+type:'')
  control='<button class="variableChoice '+(scope==='Global'?'globalVar':'')+'" title="'+esc(hint)+'" aria-haspopup="menu" onclick="pickVariable(event,'+index+')">'+I(scope==='Global'?'layers':'braces')+'<span>'+esc(v||'None')+'</span><small>'+esc(scope)+'</small>'+I('chevron-down')+'</button>'
 }else if(options){
  control='<button class="optionChoice" aria-haspopup="menu" onclick="pickOption(event,'+index+')"><span>'+esc(options.find(([id])=>id===v)?.[1]||v||'None')+'</span>'+I('chevron-down')+'</button>'
 }else if(typeof v==='boolean')control='<input type="checkbox" '+(v?'checked':'')+attr+'>'
 else if(['message','fields','buttons','options','choices','items'].includes(k))control='<textarea rows="3"'+attr+'>'+esc(v)+'</textarea>'
 else control='<input type="'+(k==='color'?'color':'text')+'" value="'+esc(v)+'"'+attr+'>'
 if(k==='metric')control+='<details class="metricList"><summary>Available metrics</summary>'+metricKeys.map(key=>'<button type="button" onclick="changeFSM('+index+',{tagName:&quot;SELECT&quot;,value:&quot;'+key+'&quot;})">'+key+'</button>').join('')+'</details>'
 if(max)control+='<small class="charCount">'+countText(obj,k,v,max)+'</small>'
 return '<label class="parameter"><span>'+esc(title)+'</span>'+control+'</label>'
}
function pickOption(e,index){
 const [obj,k,options]=bindings[index];if(k==='event')return eventPicker(e,index);const rect=e.currentTarget.getBoundingClientRect()
 openStudioMenu(rect.left,rect.bottom+2,options.map(([id,label])=>[label,()=>changeFSM(index,{value:id,tagName:'SELECT'}),false,obj[k]===id?'check':'blank']))
}
let bindings=[]
function changeFSM(i,el){
 const [o,k]=bindings[i];if(o.type)expandedAction=o
 const issue=editIssue(o,k,el.value)
 if(issue){el.value=o[k];showLimit(i,el);toast(issue);return}
 if(o===branch()&&ti&&k==='name'&&(!el.value.trim()||command().tracks.some(t=>t!==o&&t.name===el.value))){el.value=o.name;return toast('Choose a unique subfunction name.')}
 checkpoint()
 if(o===branch()&&ti&&k==='name')for(const t of command().tracks)for(const state of t.states)for(const a of state.actions)if(a.handler===o.name)a.handler=el.value
 o[k]=el.type==='checkbox'?el.checked:el.value;save()
 if(el.tagName==='SELECT'||el.type==='checkbox')workspace()
 else{
  if(k==='name'&&(o===branch()||o===command())){
   renderCommandTree(machines())
   $('#bar>b').textContent='/'+command().name+'　I　'+branch().name
  }
  checkGraph();if(k==='name'&&o===selected())document.querySelector('.node.chosen strong').textContent=selected().name}
}

let inspectorPage='actions'
function switchInspector(page,focusTab=false){
 const details=$('#details')
 if(!details.querySelector('.inspectTabs'))return
 inspectorPage=page
 for(const tab of details.querySelectorAll('[role=tab]')){
  const active=tab.dataset.page===page
  tab.setAttribute('aria-selected',String(active))
  tab.tabIndex=active?0:-1
  document.getElementById(tab.getAttribute('aria-controls')).hidden=!active
  if(active&&focusTab)tab.focus({preventScroll:true})
 }
 details.scrollTop=0
}
function tabKeys(e){
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
 e.preventDefault()
 switchInspector(e.key==='Home'?'actions':e.key==='End'?'state':inspectorPage==='actions'?'state':'actions',true)
}
function inspectTabs(){
 return '<div class="inspectTabs" role="tablist" aria-label="Inspector" onkeydown="tabKeys(event)">'+
 [['actions','Actions','blocks'],['state','State','workflow']].map(([id,title,icon])=>{
  const active=inspectorPage===id
  return '<button id="tab-'+id+'" role="tab" data-page="'+id+'" aria-selected="'+active+'" aria-controls="panel-'+id+'" tabindex="'+(active?0:-1)+'" onclick="switchInspector(this.dataset.page)">'+I(icon)+title+'</button>'
 }).join('')+'</div>'
}
function jumpState(index){
 cancelWire();selectOnly(index);revealState();$('#details').scrollTop=0
}
function statePanel(s,t){
 const targets=new Map(t.states.map((v,i)=>[v.id,i]))
 const ports=s.ports||[]
 const linked=ports.filter(p=>targets.has(p.target)).length
 const incoming=t.states.flatMap((v,i)=>(v.ports||[]).filter(p=>p.target===s.id).map(p=>({i,key:p.key})))
 function row(key,index,inbound=false){
  const other=t.states[index]
  const destination=other?'<button title="Go to '+esc(other.name)+'" onclick="jumpState('+index+')">'+esc(other.name||'Unnamed state')+'</button>':'<span class="unbound">Unassigned</span>'
  const variable='<span class="bindingName">'+esc(key)+'</span>'
  return '<div class="statePath">'+(inbound?destination:variable)+I('arrow-right')+(inbound?variable:destination)+'</div>'
 }
 const del=si?'Delete state':ti?'Delete subfunction':'Delete command'
 return '<section class="inspectBlock"><div class="inspectHead"><h4>Properties</h4><button title="'+del+'" aria-label="'+del+'" onclick="removeNode()">'+I('trash-2')+'</button></div>'+
  inputFSM(s,'name','State name')+(ti?inputFSM(t,'name','Function'):'')+
  (ti&&si?'<button class="outline wide" onclick="setStart()">Make start · move lookout here</button>':'')+'</section>'+
  '<section class="inspectBlock"><h4>Variables</h4><div class="portTotals"><div><strong>'+linked+'</strong> Assigned</div><div class="'+(linked<ports.length?'attention':'')+'"><strong>'+(ports.length-linked)+'</strong> Unassigned</div></div></section>'+
  '<section class="inspectBlock"><h4>Outgoing connections</h4>'+(ports.length?ports.map(p=>row(p.key,targets.get(p.target))).join(''):'<small>No variables on this state.</small>')+'</section>'+
  (incoming.length?'<section class="inspectBlock"><h4>Incoming connections</h4>'+incoming.map(p=>row(p.key,p.i,true)).join('')+'</section>':'')
}
function inspector(s){
 bindings=[]
 const choices={answerType:['Text','Role mention'],mode:['Add','Read','Write'],channelType:['Any','Text','Voice','Category','Forum','Announcement','Stage'],permission:accessFlags,operation:['Add','Subtract','Multiply','Divide','Remainder'],format:['Uppercase','Lowercase','Trim','Length'],kind:['Channel','Role','User','String','Integer','Number','Boolean'],operator:['equals','differs','contains','greater','less']}
 const t=branch()
 command().eventsOnly??=false
 command().allowDM??=false;command().userInstall??=false;command().immediate??=false
 if(!ti)t.commandVariable??='on command given'
 const entry=!si&&!ti?'<section class="inspectBlock"><h4>Command</h4><details class="act" ontoggle="rememberFold(this)" '+(command().collapsed?'':'open')+'><summary>Create command</summary>'+inputFSM(command(),'name','Command')+inputFSM(command(),'description')+inputFSM(command(),'admin','Admin only')+inputFSM(command(),'private','Ephemeral reply')+inputFSM(command(),'eventsOnly','Events only')+inputFSM(command(),'allowDM','Allow DMs')+inputFSM(command(),'userInstall','User install')+inputFSM(command(),'immediate','Reply immediately')+permissionPanel(command())+inputFSM(t,'commandVariable','On command given → variable')+'</details></section>':''
 const actions=s.actions.map((a,i)=>actionRow(a,i,choices)).join('')
 return inspectTabs()+'<div role="tabpanel" id="panel-actions" aria-labelledby="tab-actions" '+(inspectorPage==='actions'?'':'hidden')+'>'+entry+
 '<section class="inspectBlock"><div class="inspectHead"><h4>Actions</h4><small>'+(!ti&&!si?activeFields(command()).length+' / 25 fields · ':'')+s.actions.length+'</small></div>'+(actions||'<small>No actions yet.</small>')+'</section>'+
 '<section class="inspectBlock"><button class="wide outline" onclick="openActions()">＋ Action Browser</button></section></div>'+
 '<div role="tabpanel" id="panel-state" aria-labelledby="tab-state" '+(inspectorPage==='state'?'':'hidden')+'>'+statePanel(s,t)+'</div>'
}

function addAction(){
 const names=Object.keys(actions).filter(n=>(n!=='Get lookout'||ti&&!si&&!selected().actions.some(a=>a.type===n))&&(n!=='Get field'||!si&&!ti)&&(!ti||n!=='Say'))
 modal('Action Browser','<input placeholder="Search actions" oninput="filterAct(this.value)"><div id="actionList">'+renderActionList(names)+'</div>')
}
function filterAct(q){document.querySelectorAll('#actionList button').forEach(b=>b.style.display=b.textContent.toLowerCase().includes(q.toLowerCase())?'':'none')}
let expandedAction
function addNamed(n){dialog.close();if(n==='Get field'&&activeFields(command()).length>=25)return toast(fieldCap);expandedAction=blankAction(n)
 if(n==='Get field'){
  const used=selected().actions.filter(a=>a.type===n).map(a=>a.field)
  let name='input',j=2;while(used.includes(name))name='input'+j++
  Object.assign(expandedAction,{field:name,kind:'String',variable:'',scope:'Local'})
 }

 alter(()=>selected().actions[n==='Get lookout'?'unshift':'push'](expandedAction))}
function toggleAction(i,el){
 const a=selected().actions[i]
 if(el.checked&&a.type==='Get field'&&activeFields(command()).length>=25){el.checked=false;return toast(fieldCap)}
 checkpoint();selected().actions[i].disabled=!el.checked;save();if(a.type==='Get field')workspace();else checkGraph()
}
function fsmHelp(){modal('Command studio','<p><b>Shortcuts</b><br>Drag empty space · Pan<br>Shift-drag · Select a rectangle<br>Ctrl/Cmd-click · Toggle a state<br>Ctrl/Cmd+A · Select all<br>Ctrl/Cmd+D · Duplicate selection<br>Right-click state · Choose variable<br>Double-click state · Add defined variables<br>Alt-click or double-click canvas · New state<br>N · New state or first command<br>A or double-click inspector space · Actions<br>Drag a row to a state · Connect<br>Alt-drag a row to empty space · Create and connect<br>F2 · Rename state<br>Ctrl/Cmd+D · Duplicate state without links or entry actions<br>Delete · Remove non-start state<br>Ctrl/Cmd+Z · Undo<br>Esc · Cancel link<br>? · Guide</p><p>Create a command. Right-click Home and choose the command variable, create another state, then click the variable row and destination. Finished always matches. True and false use action checks. Other variables match a nonempty truthy value. Add Get field in Home to collect typed inputs. Global values persist per server. Local values last for one run.</p><p>Drag states to arrange them. Right-click a transition row to disconnect or remove it. Compare and Has role select the false exit when a test fails. Add one test per state.</p><p>Set lookout enables a named event. Add a subfunction and select its Get lookout to map event data into variables. Use {user}, {timestamp} or your own names in messages.</p><p>Use IDs or variables for targets. Edit a field and leave it to save. Admin-only is required for server changes and global writes. Use the Welcome example to try it.</p>')}

function boardPoint(x,y){
 const rect=$('#board').getBoundingClientRect()
 return [Math.round((x-rect.left)/scaleFSM)-71,
         Math.round((y-rect.top)/scaleFSM)-12]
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
 revealState()
}
function openActions(){
 if(!selected()||dialog.open||group.size>1)return
 switchInspector('actions')
 addAction()
 dialog.querySelector('input')?.focus()
}
function installShortcuts(){
 const board=$('#board'),details=$('#details')
 if(!board)return
 board.title='Drag to pan · Shift-drag to select · Alt-click to add a state'
 details.title='Double-click unused space for actions'
 function place(e){
  if(!branch()||e.target!==board&&e.target!==$('#scroll'))return
  insertState(boardPoint(e.clientX,e.clientY))
 }
 $('#scroll').addEventListener('pointerdown',e=>{
  if(e.button===0&&e.altKey&&branch()&&(e.target===board||e.target===$('#scroll'))){
   e.preventDefault();insertState(boardPoint(e.clientX,e.clientY))
  }
 })
 $('#scroll').addEventListener('contextmenu',showVariables)
 setupInspector(details);setupCanvas()
 board.addEventListener('dblclick',e=>{
  const node=e.target.closest('.node')
  if(!node||e.target.closest('button'))return
  selectOnly(+node.dataset.node)
  addPorts([...availableVars(true).keys()])
 })
 $('#scroll').addEventListener('dblclick',e=>{if(!e.altKey)place(e)})
 details.addEventListener('dblclick',e=>{
  if(inspectorPage==='actions'&&!e.target.closest('button,input,textarea,select,label,summary,a'))openActions()
 })
 board.addEventListener('pointerdown',e=>{
  const row=e.target.closest('.port')
  if(!row||e.button!==0)return
  const port=branch().states[+row.parentElement.dataset.node].ports[Array.from(row.parentElement.querySelectorAll('.port')).indexOf(row)]
  stopDrag=cleanup;previewWire(row,e)
  const finish=v=>{
   cancelWire()
   if(Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<6)return
   const drop=document.elementFromPoint(v.clientX,v.clientY),target=drop?.closest('.node')
   if(target&&target!==row.parentElement)alter(()=>port.target=branch().states[+target.dataset.node].id)
   else if(e.altKey&&(drop===board||drop===$('#scroll')))insertState(boardPoint(v.clientX,v.clientY),port)
  }
  function cleanup(){
   stopDrag=null
   document.removeEventListener('pointerup',finish)
   document.removeEventListener('pointercancel',cancelWire)
  }
  document.addEventListener('pointerup',finish)
  document.addEventListener('pointercancel',cancelWire)
 })
 document.addEventListener('keydown',e=>{
  if(dialog.open||document.querySelector('.studioMenu:popover-open')||!board.getClientRects().length||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return
  const key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
  let run
  if(ctrl&&key==='z'&&!e.shiftKey)run=undoFSM
  else if(ctrl&&key==='d'&&selected())run=duplicateSelection
  else if(ctrl&&key==='a'&&branch())run=()=>selectMany(branch().states.map(s=>s.id))
  else if(ctrl)return
  else if(key==='n')run=()=>branch()?addNode():createGraph()
  else if(key==='a'&&selected())run=openActions
  else if(key==='delete'&&group.size>1)run=deleteSelection
  else if(key==='delete'&&si>0)run=removeNode
  else if(key==='f2'&&selected())run=()=>{
   switchInspector('state')
   const field=details.querySelector('#panel-state input')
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
 if(!defined)for(const key of builtins.slice(0,7))vars.set(key,'Bot statistic')
 for(const a of branch().states[0].actions)if(!a.disabled&&a.type==='Get field'&&a.variable&&a.choices?.trim().startsWith('{')){
  try{for(const group of Object.values(studioFormats().catalog(a).variants))for(const record of group)for(const key of Object.keys(record))vars.set(a.variable+'.'+key,'Selected record')}catch{}
 }
 if(!defined)vars.set('lastMessageId','Message ID from the last send or reply in this run.')
 if(ti){
  const gate=branch().states[0].actions[0]
  for(const k of eventKeys(gateEvent(gate)))vars.set(k,'Lookout · '+k)
  if(gate?.lookout==='Scheduled task')for(const t of command().tracks)for(const state of t.states)for(const a of state.actions){
   if(a.type!=='Schedule task'||a.disabled||a.handler!==branch().name)continue
   for(const key of a.capture.split(',').map(s=>s.trim()).filter(Boolean))vars.set(key,'Saved task value')
  }
 }
 for(const def of definitions())vars.set(def.name,def.scope+' · '+def.kind)
 if(!ti&&(!si||placeholders))vars.set(branch().commandVariable||'on command given','Local · command received')
 for(const a of allActions())if(!a.disabled&&a.scope==='Global'&&a.variable)vars.set(a.variable,'Global · '+a.type)
 for(const v of branch().states)for(const a of v.actions){
  if(a.disabled)continue
  if(a.variable&&a.scope!=='Global')vars.set(a.variable,'Local · '+a.type)
  if(a.type==='Get lookout')for(const [key,value] of Object.entries(a)){
   if(!['type','lookout','disabled','outputs','collapsed'].includes(key)&&typeof value==='string'&&value&&!vars.has(value))vars.set(value,'Lookout · '+key)
  }
 }
 return vars
}
function addPorts(keys){
 const s=selected(),fresh=keys.filter(key=>!s.ports.some(p=>p.key===key))
 if(!fresh.length)return toast('No more defined variables to add')
 alter(()=>s.ports.push(...fresh.map(key=>({key,target:''}))))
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

let previewRow,stopDrag
function previewWire(row,e){
 previewRow=row
 const svg=$('#links')
 if(!svg||!row.isConnected)return
 let path=$('#liveWire')
 if(!path){
  svg.insertAdjacentHTML('beforeend','<path id="liveWire" stroke="#ece641" stroke-width="2" fill="none" marker-end="url(#tip)"/>')
  path=$('#liveWire')
 }
 const r=row.getBoundingClientRect(),b=svg.getBoundingClientRect()
 const d=e.clientX<r.left+r.width/2?-1:1
 const x=((d>0?r.right:r.left)-b.left)/scaleFSM,y=(r.top+r.height/2-b.top)/scaleFSM
 const u=(e.clientX-b.left)/scaleFSM,v=(e.clientY-b.top)/scaleFSM,h=d*Math.max(25,Math.abs(u-x)*.48)
 path.setAttribute('d','M'+x+' '+y+' C'+(x+h)+' '+y+','+(u-h)+' '+v+','+u+' '+v)
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.node')
 document.querySelector('.wireTarget')?.classList.remove('wireTarget')
 if(target&&target!==row.parentElement)target.classList.add('wireTarget')
}
document.addEventListener('pointermove',e=>{if(previewRow)previewWire(previewRow,e)})
window.addEventListener('blur',()=>{if(previewRow)cancelWire()})

const actionHints={
 'Get field':'Read a slash command option into a variable.',
 'Set lookout':'Start listening for a Discord event on this server.',
 'Get lookout':'Run this function when its named lookout fires.',
 'Disable lookout':'Stop a named lookout on this server.',
 'Say':'Reply to the current slash command.',
 'Send message':'Post text in a selected channel.',
 'Send embed':'Send a formatted card with text, color and images.',
 'Direct message':'Send a private message to a member.',
 'Set variable':'Store a value for later actions.',
 'Increment':'Add a number to the selected variable.',
 'Random number':'Store a random integer from 1 to the maximum.',
 'Compare':'Compare two values and follow a true or false transition.',
 'Has role':'Check whether a member has the specified role.',
 'Wait':'Pause execution for up to 300 seconds.',
 'Add role':'Give a member an editable role.',
 'Remove role':'Remove an editable role from a member.',
 'Create role':'Create a role and store its mention.',
 'Create channel':'Create a text channel and store its mention.',
 'Rename channel':'Change the selected channel name.',
 'Set topic':'Update the channel topic.',
 'Slowmode':'Set the delay between messages in seconds.',
 'Set nickname':'Change the member’s server nickname.',
 'Timeout':'Temporarily restrict a member from participating.'
}
function actionRow(a,i,choices){
 const fixed=a.type==='Get lookout'
 const control=(name,icon,fn,locked=false)=>'<button type="button" title="'+name+'" aria-label="'+name+'" '+(locked?'disabled':'')+' onclick="event.preventDefault();'+fn+'">'+icon+'</button>'
 const header='<summary title="'+esc(actionHints[a.type]||a.type)+'">'+
  '<input type="checkbox" aria-label="Enable '+esc(a.type)+'" '+(a.disabled?'':'checked')+' onchange="toggleAction('+i+',this)">'+
  (fixed?'':'<span class="grip" aria-hidden="true">⠿</span>')+'<span class="actName">'+esc(a.type)+'</span>'+
  control('Move up','↑','reorder('+i+','+(i-1)+')',fixed||!i||selected().actions[i-1]?.type==='Get lookout')+
  control('Move down','↓','reorder('+i+','+(i+1)+')',fixed||i===selected().actions.length-1)+
  control('Delete action',I('trash-2')||'×','alter(()=>selected().actions.splice('+i+',1))')+'</summary>'
 const sections={
  'Send embed':{title:'Content',author:'Branding',thumbnail:'Media',url:'Link and time'},
  'Get field':{variable:'Output'},
  'Get lookout':{user:'Event outputs'},
  'Create role':{variable:'Output'},'Create channel':{variable:'Output'}
 }
 const notes={message:a.type==='Send components V2'?'Use --- on its own line for a divider and ![](URL) for a gallery.':'',items:a.type==='Ask for input'?'Optional. One value per line maps numbered answers to values.':'Separate choices with |.',handler:'Choose a subfunction with Panel interaction or Scheduled task as its lookout.',capture:'Comma-separated variable names, without braces.',metric:'Use a metric key or a {variable}.',buttons:'Each line: Label | ID | Primary, Secondary, Success or Danger. For links use Label | URL | Link | Emoji',fields:'Name | Value | inline per line, or a JSON object with fields, color and footerIcon.',options:'Each line: Label | Value',choices:'One choice per line, or a JSON variants catalog for autocomplete.',filterId:'Match a component ID. Empty matches all.'}
 const body=actionFields(a).map(k=>
  (sections[a.type]?.[k]?'<h5>'+sections[a.type][k]+'</h5>':'')+inputFSM(a,k,k,k==='event'?Object.entries(watches):k==='handler'?[['','None'],...command().tracks.slice(1).map(t=>[t.name,t.name])]:choices[k]?.map(n=>[n,n]))+(k==='variable'?fieldToken(a):'')+(notes[k]?'<small class="fieldNote">'+notes[k]+'</small>':'')).join('')
 return '<details class="act" data-action="'+i+'" ontoggle="rememberFold(this)" '+(a.collapsed?'':'open')+'>'+header.replace('<summary ','<summary draggable="'+!fixed+'" ')+body+'</details>'
}
function reorder(from,to){
 const list=selected().actions
 if(from===to||!list[from]||!list[to]||[list[from],list[to]].some(a=>a.type==='Get lookout'))return
 alter(()=>list.splice(to,0,list.splice(from,1)[0]))
}
function setupInspector(details){
 const canvas=$('.fsm .canvas'),handle=document.createElement('div')
 handle.className='splitter';handle.tabIndex=0;handle.role='separator'
 handle.setAttribute('aria-label','Resize inspector');handle.setAttribute('aria-orientation','vertical')
 canvas.append(handle)
 const resize=n=>{
  const w=Math.max(218,Math.min(n,(canvas.parentElement.clientWidth||innerWidth)-$('#tree').offsetWidth-240))
  canvas.parentElement.style.setProperty('--inspector',w+'px')
  handle.setAttribute('aria-valuenow',Math.round(w))
  localStorage.setItem('studio-width',Math.round(w))
 }
 resize(Number(localStorage.getItem('studio-width'))||290)
 handle.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();handle.setPointerCapture(e.pointerId)
  const right=details.getBoundingClientRect().right
  handle.onpointermove=v=>resize(right-v.clientX)
 }
 handle.onlostpointercapture=()=>handle.onpointermove=null
 handle.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();resize(details.offsetWidth+(e.key==='ArrowLeft'?16:-16))}
 }
 handle.ondblclick=()=>resize(290)
 let source=null
 const row=e=>e.target.closest('[data-action]')
 const clear=()=>details.querySelectorAll('.insertBefore,.insertAfter').forEach(el=>el.classList.remove('insertBefore','insertAfter'))
 details.ondragstart=e=>{
  if(!row(e)||!e.target.matches('summary[draggable=true]'))return
  source=+row(e).dataset.action;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(source))
 }
 details.ondragover=e=>{
  if(source===null||!row(e))return
  e.preventDefault();clear()
  const to=+row(e).dataset.action
  if(to!==source&&selected().actions[to].type!=='Get lookout')row(e).classList.add(to>source?'insertAfter':'insertBefore')
 }
 details.ondrop=e=>{
  if(source===null||!row(e))return
  e.preventDefault();clear();const from=source;source=null;reorder(from,+row(e).dataset.action)
 }
 details.ondragend=()=>{clear();source=null}
}
const builtins=['botAvatar','guildCount','totalUsers','commandCount','latency','totalPing','uptime','taskKey','lastMessageId','user','username','userId','channel','server','count','timestamp','inviter','avatar','message','role','emoji']
const transitions=['finished','true','false']
const allTracks=()=>machines().flatMap(c=>c.tracks)
function definitions(){
 return [...(branch().variables||[]).filter(d=>d.scope!=='Global'),...allTracks().flatMap(t=>(t.variables||[]).filter(d=>d.scope==='Global'))]
}
function groups(){
 const local=new Set(),global=new Set()
 const add=(name,scope)=>{if(name&&!builtins.includes(name))(scope==='Global'?global:local).add(name)}
 for(const d of definitions())add(d.name,d.scope)
 for(const t of allTracks()){
  if(t.commandScope==='Global'||t===branch()&&!ti&&!si)add(t.commandVariable||'on command given',t.commandScope)
  for(const a of t.states.flatMap(s=>s.actions)){
   if(t===branch()||a.scope==='Global')add(a.variable,a.scope)
   if(a.type==='Get lookout')for(const k of builtins)if(t===branch()||a.outputs?.[k]==='Global')add(a[k],a.outputs?.[k])
  }
 }
 return {Local:[...local],Global:[...global],Predefined:builtins}
}
const menuSymbols=new Map([
 ['New state',['plus','N']],['New command',['terminal']],['New subfunction',['git-branch']],['Undo',['rotate-ccw','Ctrl Z']],
 ['Delete state',['trash-2','Del']],['Set home state',['play']],['Duplicate state',['copy','Ctrl D']],
 ['Predefined variables',['blocks']],['User defined variables',['braces']],['Global variables',['layers']],
 ['＋ New variable',['plus']],['＋ New lookout',['plus']],['Disconnect arrow',['cable']],['Remove transition',['trash-2']]
])
function openStudioMenu(x,y,entries){
 document.querySelector('.studioMenu')?.remove()
 const root=document.createElement('div')
 root.className='studioMenu';root.popover='auto';root.setAttribute('role','menu')
 function panel(items){
  const box=document.createElement('div');box.className='menuPanel'
  for(const [label,run,disabled,override] of items){
   const b=document.createElement('button');b.disabled=!!disabled;b.setAttribute('role','menuitem')
   const [symbol,shortcut]=menuSymbols.get(label)||[]
   const icon=override||symbol||'braces'
   if(['Undo','Predefined variables','User defined variables','＋ New variable'].includes(label)&&box.children.length&& !box.querySelector('[aria-haspopup]'))b.className='menuBreak'
   if(label==='Delete state'||label==='Remove transition')b.classList.add('destructive')
   b.innerHTML='<i>'+(icon==='blank'?'':I(icon))+'</i><span>'+esc(label.replace(/^＋ /,''))+'</span>'+(shortcut?'<kbd>'+shortcut+'</kbd>':'')
   const nested=Array.isArray(run)
   if(nested){b.setAttribute('aria-haspopup','menu');b.insertAdjacentHTML('beforeend',I('chevron-right'))}
   const reveal=()=>{
    if(box!==root.firstChild)return
    const previous=root.querySelector('.subPanel')
    if(previous){
     if(nested)previous.remove()
     else{
      previous.hidden=true
      afterExit(previous,()=>previous.remove())
     }
    }
    box.querySelector('.activeItem')?.classList.remove('activeItem')
    if(!nested)return
    b.classList.add("activeItem");const sub=panel(run);sub.classList.add('subPanel');root.append(sub)
    const r=b.getBoundingClientRect()
    sub.style.left=Math.max(2,r.right+sub.offsetWidth>innerWidth?r.left-sub.offsetWidth+2:r.right-2)+'px'
    sub.style.top=Math.max(3,Math.min(r.top,innerHeight-sub.offsetHeight-4))+'px'
   }
   b.onmouseenter=b.onfocus=reveal
   b.onclick=()=>{if(nested){reveal();root.querySelector('.subPanel button:enabled')?.focus()}else{root.hidePopover();run()}}
   box.append(b)
  }
  return box
 }
 const first=panel(entries);root.append(first);(document.fullscreenElement||document.body).append(root)
 root.ontoggle=e=>{if(e.newState==='closed')afterExit(root,()=>root.remove())}
 root.showPopover()
 root.onkeydown=e=>{
  const active=document.activeElement,box=active.closest('.menuPanel')||first
  const buttons=[...box.querySelectorAll('button:enabled')],i=buttons.indexOf(active)
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus()
  }else if(e.key==='ArrowRight'&&active.hasAttribute('aria-haspopup'))active.click()
  else if(e.key==='ArrowLeft'&&box!==first)first.querySelector('.activeItem')?.focus()
 }
 root.tabIndex=-1;root.focus({preventScroll:true})
 first.style.left=Math.max(3,Math.min(x,innerWidth-first.offsetWidth-4))+'px'
 first.style.top=Math.max(3,Math.min(y,innerHeight-first.offsetHeight-4))+'px'
}
function newVariable(scope,done,lookout=false){
 modal(lookout?'New lookout':'New variable','<form id="newDef"><label>Name<input required maxlength="80" id="defName" autocomplete="off"></label>'+
 (lookout?'':'<label>Scope<select id="defScope"><option>Local</option><option>Global</option></select></label><label>Type<select id="defKind">'+['String','Number','Boolean','User','Channel','Role'].map(k=>'<option>'+k+'</option>').join('')+'</select></label>')+
 '<p id="defError" role="alert"></p><button class="primary wide">Create</button></form>')
 if(!lookout){$('#defScope').value=scope;$('#defKind').value=done.kind||'String'}
 $('#defName').focus()
 $('#newDef').onsubmit=e=>{
  e.preventDefault()
  const name=$('#defName').value.trim(),scope=lookout?'Global':$('#defScope').value,kind=lookout?'Lookout':$('#defKind').value
  const reserved=[...allTracks().flatMap(t=>(t.variables||[]).filter(d=>scope==='Global').map(d=>d.name)),...builtins,...transitions,...Object.values(groups()).flat(),...watchNames(),...Object.keys(directGates),'__proto__','prototype','constructor','on command given']
  if(!name||/[{}]/.test(name)||reserved.includes(name))return $('#defError').textContent='Choose a unique name without braces.'
  dialog.close()
  alter(()=>{
   if(!lookout){
    const owner=scope==='Global'?command().tracks[0]:branch()
    ;(owner.variables??=[]).push({name,scope,kind})
   }
   done(name,scope)
  })
 }
}
function variableMenus(assign,stateMode=false){
 const data=groups()
 if(stateMode)data.Predefined=[...transitions,...builtins]
 const options=scope=>{
  const rows=data[scope].map(name=>[name,()=>alter(()=>assign(name,scope)),stateMode&&selected().ports.some(p=>p.key===name),scope==='Global'?'layers':scope==='Predefined'?'blocks':'braces'])
  if(scope!=='Predefined')rows.push(['＋ New variable',()=>newVariable(scope,assign)])
  return rows
 }
 return (stateMode?['Predefined','Local','Global']:['Local','Global','Predefined']).map(k=>[(k==='Local'?'User defined':k)+' variables',options(k)])
}
function pickVariable(e,index){
 const [obj,key]=bindings[index],rect=e.currentTarget.getBoundingClientRect()
 const assign=(name,scope)=>{
  const old=obj[key];obj[key]=name;if(obj.type)expandedAction=obj
  if(key==='variable')obj.scope=scope==='Global'?'Global':'Local'
  else if(key==='commandVariable'){
   obj.commandScope=scope==='Global'?'Global':'Local'
   if(!selected().ports.some(p=>p.key===name))for(const p of selected().ports)if(p.key===old)p.key=name
  }else if(obj.type==='Get lookout'&&key!=='lookout'){
   obj.outputs??={};obj.outputs[key]=scope==='Global'?'Global':'Local'
  }
 }
 assign.kind=key==='commandVariable'?'Boolean':obj.type==='Get field'?(obj.kind==='Integer'?'Number':obj.kind):['Increment','Random number'].includes(obj.type)?'Number':obj.type==='Create role'?'Role':obj.type==='Create channel'?'Channel':'String'
 const entries=key==='lookout'?
  [...(obj.type==='Set lookout'?[['＋ New lookout',()=>newVariable('Global',assign,true)]]:[]),...(obj.type==='Get lookout'?Object.keys(directGates).map(n=>[n,()=>alter(()=>assign(n))]):[]),...watchNames().filter(Boolean).map(n=>[n,()=>alter(()=>assign(n))])]:
  [['＋ New variable',()=>newVariable('Local',assign)],...variableMenus(assign)]
 if(key!=='commandVariable')entries.push(['None',()=>alter(()=>assign('','Local'))])
 openStudioMenu(rect.left,rect.bottom,entries.length?entries:[['Define a Set lookout action first',null,true]])
}
function showVariables(e){
 e.preventDefault();cancelWire()
 const node=e.target.closest('.node'),point=boardPoint(e.clientX,e.clientY)
 if(!node)return openStudioMenu(e.clientX,e.clientY,[
  ['New state',()=>insertState(point),!branch()],['New command',()=>createGraph()],['New subfunction',()=>createGraph(true),!command()],['Undo',undoFSM,!historyFSM.length]])
 if(group.size>1&&group.has(branch().states[+node.dataset.node].id))return openStudioMenu(e.clientX,e.clientY,[['Duplicate selection',duplicateSelection],['Delete selection',deleteSelection]])
 selectOnly(+node.dataset.node)
 const port=e.target.closest('.port')
 if(port){
  const k=[...node.querySelectorAll('.port')].indexOf(port),p=selected().ports[k]
  return openStudioMenu(e.clientX,e.clientY,[
   ['Disconnect arrow',()=>alter(()=>p.target=''),!p.target],
   ['Remove transition',()=>alter(()=>selected().ports.splice(k,1))]])
 }
 const assign=key=>{if(!selected().ports.some(p=>p.key===key))selected().ports.push({key,target:''})}
 openStudioMenu(e.clientX,e.clientY,[
  ['Delete state',removeNode,!si],['Set home state',setStart,!ti||!si],
  ['Duplicate state',()=>insertState([selected().x+190,selected().y],null,true)],
  ...variableMenus(assign,true)])
}

function checkGraph(){
 const t=branch()
 if(!t)return
 const seen=new Set([t.states[0].id]),queue=[t.states[0]],nodes=new Map(t.states.map(s=>[s.id,s]))
 for(const s of queue)for(const p of s.ports||[])if(nodes.has(p.target)&&!seen.has(p.target)){seen.add(p.target);queue.push(nodes.get(p.target))}
 const names=new Set([...Object.values(groups()).flat(),...transitions,...availableVars(false,true).keys()])
 const defined=new Set([...Object.keys(directGates),...allActions().filter(a=>!a.disabled&&a.type==='Set lookout').map(a=>a.lookout)])
 document.querySelectorAll('#board .node').forEach((el,i)=>{
  el.querySelector('.stateIssue')?.remove()
  const s=t.states[i],errors=[]
  if(!s.name.trim())errors.push('Name this state.')
  if(!seen.has(s.id))errors.push('No path from Start.')
  if(i===0&&ti&&(s.actions[0]?.type!=='Get lookout'||s.actions[0].disabled))errors.push('Add and enable Get lookout.')
  if(!i&&!ti){const issue=commandIssue(command());if(issue)errors.push(issue)}
  if(!(command().eventsOnly&&!ti)&&!s.ports.length&&!s.actions.some(a=>!a.disabled&&!['Get lookout','Get field'].includes(a.type)))errors.push('Add an action or connect a transition.')
  for(const p of s.ports){
   if(!nodes.has(p.target))errors.push(p.key+' needs a destination.')
   if(!names.has(p.key))errors.push('Missing variable: '+p.key)
  }
  for(const a of s.actions){
   if(a.disabled)continue
   if(a.type==='Set lookout'&&!a.event)errors.push('Select a Discord event.')
   if('lookout' in a&&(!a.lookout||!defined.has(a.lookout)))errors.push('Choose an active lookout.')
   const issue=contentIssue(a);if(issue)errors.push(issue)
   if(a.type==='Get lookout')continue
   for(const k of ['variable','message','user','channel','role','name','seconds','max']){
    if(k in a&&!(k==='channel'&&a.reply)&&!String(a[k]).trim())errors.push(a.type+' needs '+k+'.')
   }
   for(const [field,v] of Object.entries(a))if(typeof v==='string'&&['message','channel','role','user','left','right','title','value','image','thumbnail','name','author','footer','url'].includes(field))for(const m of v.matchAll(/\{([^{}]+)\}/g))if(!names.has(m[1]))errors.push('Unknown placeholder: '+m[0])
  }
  if(!errors.length)return
  const badge=document.createElement('button')
  badge.className='stateIssue';badge.textContent='!';badge.title=[...new Set(errors)].join('\n')
  badge.setAttribute('aria-label',badge.title)
  badge.onpointerdown=e=>e.stopPropagation()
  badge.onclick=()=>modal('Check '+esc(s.name),'<p>'+esc(badge.title).replaceAll('\n','<br>')+'</p>')
  el.append(badge)
 })
}

// Canvas navigation is local UI state. Only state positions and links are saved.
const group=new Set(),cameras=new Map()
let camera={x:0,y:0},selectTool=false
function renderCommandTree(list){
 const trash=(i,t,label)=>'<button class="treeDelete" title="Delete '+esc(label)+'" aria-label="Delete '+esc(label)+'" onclick="deleteTreeItem('+i+','+t+')">'+I('trash-2')+'</button>'
 $('#tree').innerHTML='<h4>COMMANDS　'+list.length+'</h4><button class="primary wide" onclick="createGraph()">＋ Create</button>'+
 list.map((m,i)=>'<section class="commandGroup"><div class="cmdLine '+(i===ci?'current':'')+'"><button onclick="chooseGraph('+i+',0)" class="'+(i===ci&&!ti?'selected':'')+'">/ '+esc(m.name)+'</button><button class="newSub" aria-label="Add subfunction to /'+esc(m.name)+'" title="Add subfunction" onclick="chooseGraph('+i+',0);createGraph(true)">＋</button>'+trash(i,0,'/'+m.name)+'</div>'+
 m.tracks.slice(1).map((t,j)=>'<div class="functionBranch"><button class="'+(ci===i&&ti===j+1?'selected':'')+'" onclick="chooseGraph('+i+','+(j+1)+')">'+I('workflow')+'<span>'+esc(t.name)+'</span></button>'+trash(i,j+1,t.name)+'</div>').join('')+'</section>').join('')+
 '<hr><button onclick="welcomeExample()">✧ Welcome example</button><button onclick="slapExample()">✧ Slap example</button><button onclick="fsmHelp()">Builder guide</button>'
}
function togglePane(which){
 const panel=$('.fsm')
 panel.dataset.pane=panel.dataset.pane===which?'':which
}
function canvasTools(t){
 group.clear()
 const id=t?.states[0].id
 if(!cameras.has(id))cameras.set(id,{x:0,y:0})
 camera=cameras.get(id)
 $('#bar').insertAdjacentHTML('afterbegin','<button class="paneToggle" onclick="togglePane(&quot;tree&quot;)" aria-label="Commands">'+I('panel-left')+'</button>')
 $('#bar').insertAdjacentHTML('beforeend','<button class="paneToggle" onclick="togglePane(&quot;details&quot;)" aria-label="Inspector">'+I('sliders-horizontal')+'</button>'+ '<button id="boxMode" aria-label="Rectangle select" title="Rectangle select (Shift-drag)" aria-pressed="'+selectTool+'" onclick="toggleSelectionTool()">⬚</button><button id="homeTool" title="Center start state" aria-label="Center start state" onclick="centerHome()"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/></svg></button><button id="expandStudio" title="Toggle fullscreen" aria-label="Toggle fullscreen" onclick="toggleStudio()">'+I('maximize')+'</button>')
}
function toggleSelectionTool(){
 selectTool=!selectTool
 $('#boxMode').setAttribute('aria-pressed',selectTool)
 $('#scroll').classList.toggle('boxMode',selectTool)
}
function toggleStudio(){
 const shell=$('.studioShell')
 if(document.fullscreenElement)return document.exitFullscreen()
 if(shell.classList.contains('focusStudio')){shell.classList.remove('focusStudio');return}
 const fallback=()=>shell.classList.add('focusStudio')
 if(document.fullscreenEnabled&&shell.requestFullscreen)shell.requestFullscreen().catch(fallback)
 else fallback()
}
function positionBoard(){
 const area=$('#scroll'),board=$('#board')
 area.scrollTop=area.scrollLeft=0
 board.style.transform='translate('+camera.x/scaleFSM+'px,'+camera.y/scaleFSM+'px)'
 area.style.backgroundPosition=camera.x+'px '+camera.y+'px'
 area.style.backgroundSize=19*scaleFSM+'px '+19*scaleFSM+'px'
}
function centerHome(){
 const home=branch()?.states[0]
 camera.x=home?$('#scroll').clientWidth/2-(home.x+71)*scaleFSM:0
 camera.y=home?$('#scroll').clientHeight/2-(home.y+12)*scaleFSM:0
 positionBoard()
}
function revealState(){
 const r=$('#board .chosen').getBoundingClientRect(),b=$('#scroll').getBoundingClientRect()
 camera.x+=Math.max(0,b.left+15-r.left)-Math.max(0,r.right+15-b.right)
 camera.y+=Math.max(0,b.top+40-r.top)-Math.max(0,r.bottom+15-b.bottom)
 positionBoard()
}
function selectMany(ids){
 if(ids.length<2){
  const index=branch().states.findIndex(s=>s.id===ids[0])
  selectOnly(index<0?si:index);return
 }
 group.clear();ids.forEach(id=>group.add(id))
 si=branch().states.findIndex(s=>group.has(s.id))
 document.querySelectorAll('#board .node').forEach((el,i)=>el.classList.toggle('chosen',group.has(branch().states[i].id)))
 $('#details').innerHTML='<h4>'+group.size+' STATES SELECTED</h4><button class="wide outline" onclick="duplicateSelection()">Duplicate selection</button><button class="wide outline" onclick="deleteSelection()">Delete selection</button>'+(si===0?'<p>Start stays in place when deleting.</p>':'')
}
function deleteSelection(){
 alter(()=>{
  const t=branch()
  group.delete(t.states[0].id)
  t.states=t.states.filter(s=>!group.has(s.id))
  for(const s of t.states)for(const p of s.ports)if(group.has(p.target))p.target=''
  si=0
 })
}
function duplicateSelection(){
 if(group.size<2)return insertState([selected().x+195,selected().y],null,true)
 const t=branch(),originals=t.states.filter(s=>group.has(s.id))
 const ids=new Map(originals.map(s=>[s.id,uid()]))
 let dy=Math.max(...originals.map(s=>s.y+24+21*s.ports.length))-Math.min(...originals.map(s=>s.y))+48
 while(originals.some(s=>t.states.some(v=>Math.abs(v.x-s.x)<150&&s.y+dy<v.y+40+21*v.ports.length&&v.y<s.y+dy+40+21*s.ports.length)))dy+=80
 alter(()=>{
  si=t.states.length
  for(const s of originals){
   const copy=structuredClone(s)
   copy.id=ids.get(s.id);copy.y+=dy;copy.name+=' copy'
   copy.actions=copy.actions.filter(a=>!['Get lookout','Get field'].includes(a.type))
   copy.ports=copy.ports.filter(p=>p.key!==t.commandVariable).map(p=>({...p,target:ids.get(p.target)||''}))
   t.states.push(copy)
  }
 })
 selectMany([...ids.values()]);revealState()
}
function dragState(e,n){
 if(e.button!==0||e.target.closest('.port'))return
 const states=branch().states,i=+n.dataset.node,id=states[i].id
 if(wiring){const p=wiring;cancelWire();if(!states[i].ports.includes(p))alter(()=>p.target=id);return}
 if(e.ctrlKey||e.metaKey||e.shiftKey){
  const next=new Set(group.size?group:[selected().id])
  if(next.has(id))next.delete(id);else next.add(id)
  selectMany([...next]);return
 }
 n.setPointerCapture(e.pointerId)
 const multi=group.has(id)
 const nodes=[...document.querySelectorAll('#board .node')]
 const start=states.flatMap((s,k)=>(multi?group.has(s.id):k===i)?[{s,x:s.x,y:s.y,el:nodes[k]}]:[])
 let moved=false
 n.onpointermove=v=>{
  const dx=v.clientX-e.clientX,dy=v.clientY-e.clientY
  if(!moved){
   if(Math.hypot(dx,dy)<3)return
   checkpoint();moved=true
   if(!multi)selectOnly(i)
  }
  for(const {s,x,y,el} of start){
   s.x=x+Math.round(dx/scaleFSM);s.y=y+Math.round(dy/scaleFSM)
   el.style.left=s.x+'px';el.style.top=s.y+'px'
  }
  drawLinks()
 }
 n.onpointerup=n.onpointercancel=()=>{
  n.onpointermove=null
  if(!moved)selectOnly(i)
  else save()
 }
}
function setupCanvas(){
 const area=$('#scroll'),left=document.createElement('div'),panel=$('.fsm')
 left.className='splitter treeGrip';left.tabIndex=0;left.role='separator'
 left.setAttribute('aria-label','Resize command tree');left.setAttribute('aria-orientation','vertical')
 $('.fsm .canvas').append(left)
 const resize=n=>{
  const w=Math.round(Math.max(130,Math.min(n,(panel.clientWidth||innerWidth)*.36)))
  panel.style.setProperty('--treeWidth',w+'px')
  left.setAttribute('aria-valuenow',w);localStorage.setItem('studio-tree-width',w)
 }
 resize(+localStorage.getItem('studio-tree-width')||185)
 left.onpointerdown=e=>{
  e.preventDefault();left.setPointerCapture(e.pointerId)
  const x=panel.getBoundingClientRect().left
  left.onpointermove=v=>resize(v.clientX-x)
 }
 left.onlostpointercapture=()=>left.onpointermove=null
 left.ondblclick=()=>resize(185)
 left.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();resize($('#tree').offsetWidth+(e.key==='ArrowLeft'?-16:16))}
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dialog.open){
   $('.studioShell').classList.remove('focusStudio')
   if(group.size)selectOnly(si)
   if(selectTool)toggleSelectionTool()
  }
 })
 area.addEventListener('pointerdown',e=>{
  if(!branch()||e.altKey||e.button===2||e.target.closest('.node,button'))return
  e.preventDefault();cancelWire()
  const boxMode=e.button===0&&(e.shiftKey||selectTool||e.ctrlKey||e.metaKey)
  const bounds=area.getBoundingClientRect(),x=camera.x,y=camera.y
  const rect=document.createElement('div'),ids=e.ctrlKey||e.metaKey?[...(group.size?group:[selected().id])]:[]
  const nodes=boxMode?[...area.querySelectorAll('.node')].map((el,i)=>({el,id:branch().states[i].id,r:el.getBoundingClientRect()})):[]
  let hits,moved=false
  const origin=e.target
  origin.setPointerCapture(e.pointerId)
  function move(v){
   const dx=v.clientX-e.clientX,dy=v.clientY-e.clientY
   if(!moved&&Math.hypot(dx,dy)<3)return
   moved=true
   if(!boxMode){
    camera.x=x+dx;camera.y=y+dy;area.classList.add('panning');positionBoard();return
   }
   if(!rect.isConnected){rect.className='selectionBox';area.append(rect)}
   const l=Math.min(e.clientX,v.clientX),t=Math.min(e.clientY,v.clientY),w=Math.abs(dx),h=Math.abs(dy)
   Object.assign(rect.style,{left:l-bounds.left+'px',top:t-bounds.top+'px',width:w+'px',height:h+'px'})
   hits=new Set(ids)
   for(const {el,id,r} of nodes){
    if(r.right>=l&&r.left<=l+w&&r.top<=t+h&&r.bottom>=t)hits.add(id)
    el.classList.toggle('chosen',hits.has(id))
   }
  }
  function finish(){
   origin.removeEventListener('pointermove',move);origin.removeEventListener('lostpointercapture',finish)
   area.classList.remove('panning');rect.remove()
   if(hits)selectMany([...hits])
   else if(!moved&&group.size)selectOnly(si)
  }
  origin.addEventListener('pointermove',move)
  origin.addEventListener('lostpointercapture',finish)
 })
}
