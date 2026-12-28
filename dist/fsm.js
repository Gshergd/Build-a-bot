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
function state(name,x,y,items=[]){return {id:uid(),name,x,y,actions:items,next:'',other:''}}
function track(name,sub=false){
 const a=state(sub?'Event':'Home',45,65,sub?[action('Get lookout',{lookout:watchNames()[0]||''})]:[]),b=state('State 2',325,65)
 a.next=b.id
 return {name,states:[a,b]}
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
 a.states[0].actions=[action('Get field')]
 a.states[1].actions=[action('Say',{message:'Welcome setup completed in {Welcome channel}!'}),action('Set lookout')]
 b.states[0].actions[0].lookout='someone joins'
 b.states[1].actions=[action('Send embed',{channel:'{Welcome channel}',message:'Welcome {user}! You are member #{count}.',thumbnail:'{avatar}',timestamp:true})]
 ci=machines().push({name:'welcome_setup',description:'Choose the welcome channel',admin:true,private:false,tracks:[a,b]})-1;ti=si=0
 })
}
function chooseGraph(c,t,s=0){ci=c;ti=t;si=s;workspace()}
function workspace(){
 if(owner!==project){owner=project;ci=ti=si=0;historyFSM=[]}
 $('#project').innerHTML=I('bot')+esc(project.name)+I('chevron-down')
 $('#export').innerHTML=I('download')+' Export bot'
 const list=machines(),c=command(),t=branch(),s=selected()
 $('#tree').innerHTML='<h4>COMMANDS　'+list.length+'</h4><button class="primary wide" onclick="createGraph()">＋ Create</button>'+list.map((m,i)=>'<button class="wide '+(ci===i&&!ti?'selected':'')+'" onclick="chooseGraph('+i+',0)">/ '+esc(m.name)+'</button>'+m.tracks.slice(1).map((x,j)=>'<button class="child '+(ci===i&&ti===j+1?'selected':'')+'" onclick="chooseGraph('+i+','+(j+1)+')">↳ '+esc(x.name)+'</button>').join('')).join('')+(c?'<button class="wide outline" onclick="createGraph(true)">＋ Subfunction</button>':'')+'<hr><button onclick="welcomeExample()">✧ Welcome example</button><button onclick="fsmHelp()">Builder guide</button>'
 $('#bar').innerHTML='<b>'+esc(c?'/'+c.name+'　I　'+t.name:'Canvas')+'</b><span class="grow"></span><button onclick="undoFSM()">Undo</button><button onclick="zoomFSM(-1)">−</button>'+Math.round(scaleFSM*100)+'%<button onclick="zoomFSM(1)">+</button>'+(c?'<button class="outline" onclick="addNode()">＋ State</button>':'')
 $('#board').innerHTML=c?'<svg id="links"></svg>'+t.states.map((v,i)=>'<div data-node="'+i+'" class="node '+(si===i?'chosen':'')+'" style="left:'+v.x+'px;top:'+v.y+'px"><strong>'+esc(v.name)+'</strong>'+v.actions.map(a=>'<div>'+esc(a.type)+'</div>').join('')+'<small>'+(i===0?ti?'LOOKOUT':'COMMAND':v.actions.length+' ACTIONS')+'</small></div>').join(''):'<div class="blank"><h2>Start with a command<span>.</span></h2><p>Create a slash command or explore the welcome example.</p><button class="primary" onclick="createGraph()">＋ Create command</button></div>'
 $('#board').style.zoom=scaleFSM
 $('#details').innerHTML=s?inspector(s):'<h4>INSPECTOR</h4><p>Select a state to edit its actions, variables and transitions.</p>'
 document.querySelectorAll('.node').forEach(n=>n.onpointerdown=e=>dragState(e,n))
 if(c){drawLinks();refreshPreview()}
}
function zoomFSM(n){scaleFSM=Math.max(.5,Math.min(1.6,scaleFSM+n*.1));workspace()}
function drawLinks(){
 const svg=$('#links');if(!svg)return
 svg.innerHTML=branch().states.map(s=>[s.next,s.other].map((id,i)=>{
 const b=branch().states.find(x=>x.id===id);if(!b)return ''
 const x=s.x+205,y=s.y+28+i*21,z=b.y+28,h=Math.max(42,Math.abs(x-b.x)/2)
 return '<path d="M'+x+' '+y+' C'+(x+h)+' '+y+','+(b.x-h)+' '+z+','+b.x+' '+z+'" stroke="'+(i?'#ff906b':'#ece641')+'" stroke-width="2" fill="none"/><path d="M'+b.x+' '+z+' l-10 -5v10z" fill="#fff"/>'
 }).join('')).join('')
}
function dragState(e,n){
 if(e.button!==0)return
 n.setPointerCapture(e.pointerId)
 const i=+n.dataset.node,s=branch().states[i],x=s.x,y=s.y
 let moved=false
 n.onpointermove=v=>{if(!moved){checkpoint();moved=true}
 s.x=Math.max(4,Math.round(x+(v.clientX-e.clientX)/scaleFSM));s.y=Math.max(4,Math.round(y+(v.clientY-e.clientY)/scaleFSM));n.style.left=s.x+'px';n.style.top=s.y+'px';drawLinks()}
 n.onpointerup=n.onpointercancel=()=>{n.onpointermove=null;si=i;workspace();if(moved)save()}
}
function addNode(){alter(()=>{const s=selected(),states=branch().states,n=state('State '+(states.length+1),s.x+280,s.y+(s.next?205:0));if(s.next)n.next=s.next;s.next=n.id;si=states.push(n)-1});$('#board .chosen').scrollIntoView({block:'nearest',inline:'nearest'})}
function removeNode(){if(!confirm('Remove this '+(si?'state':ti?'subfunction':'command and its subfunctions')+'?'))return
 alter(()=>{if(si){const [old]=branch().states.splice(si,1);for(const s of branch().states)for(const k of ['next','other'])if(s[k]===old.id)s[k]=old.next;si=0}
 else if(ti){command().tracks.splice(ti,1);ti=0}else{machines().splice(ci,1);ci=0}})}
function inputFSM(obj,k,label,options){
 const v=obj[k],index=bindings.push([obj,k])-1
 const attr=' onchange="changeFSM('+index+',this)"'
 return '<label>'+esc(label||k)+(options?'<select'+attr+'>'+options.map(([id,l])=>'<option value="'+esc(id)+'" '+(v===id?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>':typeof v==='boolean'?'<input type="checkbox" '+(v?'checked':'')+attr+'>':k==='message'?'<textarea'+attr+' oninput="previewDraft('+index+',this.value)">'+esc(v)+'</textarea>':'<input type="'+(k==='color'?'color':'text')+'" value="'+esc(v)+'"'+attr+'>')+'</label>'
}
let bindings=[]
function changeFSM(i,el){
 const [o,k]=bindings[i];checkpoint();o[k]=el.type==='checkbox'?el.checked:el.value;save()
 if(el.tagName==='SELECT'||el.type==='checkbox')workspace()
 else{refreshPreview();if(k==='name')document.querySelector('.node.chosen strong').textContent=selected().name}
}
function previewDraft(i,value){const [obj,k]=bindings[i],old=obj[k];obj[k]=value;refreshPreview();obj[k]=old}
function inspector(s){
 bindings=[]
 const choices={kind:['Channel','Role','User','String','Integer','Number','Boolean'],scope:['Local','Global'],operator:['equals','differs','contains','greater','less']}
 const options=[['','End'],...branch().states.filter(x=>x!==s).map(x=>[x.id,x.name])]
 const vars=[...new Set(['user','username','userId','server','count','timestamp','inviter','avatar','channel',...allActions().map(a=>a.variable).filter(Boolean)])]
 return '<div class="line"><h4>INSPECTOR</h4><button onclick="removeNode()">'+I('trash-2')+'</button></div>'+(!si?(ti?inputFSM(branch(),'name','Function'):inputFSM(command(),'name','Command')+inputFSM(command(),'description')+inputFSM(command(),'admin','Admin only')+inputFSM(command(),'private','Private reply')):'')+inputFSM(s,'name','State')+
 s.actions.map((a,i)=>'<details open><summary>'+esc(a.type)+'</summary>'+Object.keys(a).filter(k=>k!=='type').map(k=>inputFSM(a,k,a.type==='Get lookout'&&k!=='lookout'?k+' → variable':k,k==='event'?Object.entries(watches):k==='lookout'&&a.type!=='Set lookout'?[['','Choose lookout'],...watchNames().map(n=>[n,n])]:choices[k]?.map(n=>[n,n]))).join('')+(a.type==='Get lookout'?'':'<div class="line"><button onclick="moveAction('+i+',-1)">↑</button><button onclick="moveAction('+i+',1)">↓</button><button onclick="alter(()=>selected().actions.splice('+i+',1))">Remove</button></div>')+'</details>').join('')+
 '<button class="wide primary" onclick="addAction()">＋ Add action</button>'+inputFSM(s,'next','Next state',options)+(s.actions.some(a=>['Compare','Has role'].includes(a.type))?inputFSM(s,'other','If false',options):'')+'<p>'+vars.map(v=>'{'+esc(v)+'}').join(' · ')+'</p><div id="out"></div>'
}
function moveAction(i,d){let a=selected().actions;if(i+d<(ti&&si===0?1:0)||i+d>=a.length)return;alter(()=>a.splice(i+d,0,a.splice(i,1)[0]))}
function addAction(){
 const names=Object.keys(actions).filter(n=>n!=='Get lookout'&&(n!=='Get field'||!si&&!ti)&&(!ti||n!=='Say'))
 modal('Add action','<input placeholder="Search actions" oninput="filterAct(this.value)"><div id="actionList">'+names.map(n=>'<button class="wide outline" onclick="addNamed(this.textContent)">'+n+'</button>').join('')+'</div>')
}
function filterAct(q){document.querySelectorAll('#actionList button').forEach(b=>b.style.display=b.textContent.toLowerCase().includes(q.toLowerCase())?'':'none')}
function addNamed(n){dialog.close();alter(()=>selected().actions.push(action(n)))}
function refreshPreview(){
 const a=selected().actions.find(x=>x.message)
 $('#out').innerHTML=a?'<h4>PREVIEW</h4><div class="chat"><strong>'+esc(project.name)+'</strong> <em>APP</em><div style="border-left:3px solid '+(a.color||'#5865f2')+';padding:8px"><b>'+esc(a.title||'')+'</b><br>'+sample(a.message).replaceAll('{Welcome channel}','#welcome')+'<br><small>'+esc(a.footer||'')+'</small></div></div>':''
}
function fsmHelp(){modal('Command studio','<p>Create a command. Add Get field in Home to collect typed inputs. Global values persist per server. Local values last for one run.</p><p>Drag states to arrange them. Next state links them. Compare and Has role select the false exit when a test fails. Add one test per state.</p><p>Set lookout enables a named event. Add a subfunction and select its Get lookout to map event data into variables. Use {user}, {timestamp} or your own names in messages.</p><p>Use IDs or variables for targets. Edit a field and leave it to save. Admin-only is required for server changes and global writes. Use the Welcome example to try it.</p>')}
