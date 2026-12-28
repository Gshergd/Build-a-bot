const toggleMenu=document.querySelector('#nav-toggle')
function menu(open){
 document.body.classList.toggle('menu-open',open)
 $('#site-nav').classList.toggle('menu-open',open)
 toggleMenu.setAttribute('aria-expanded',String(open))
 toggleMenu.setAttribute('aria-label',open?'Close navigation':'Open navigation')
}
toggleMenu.onclick=()=>menu(!document.body.classList.contains('menu-open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
window.addEventListener('resize',()=>{if(innerWidth>800)menu(false)})
if(page==='index'){
 const recipes=[
 ['Community','welcome','<div class="embed"><strong>Welcome to The Commons!</strong><br>Hey <mark>@Alex</mark>, your Member role is ready. Introduce yourself in <mark>#general</mark>.</div>','Commons Bot','',['welcome','auto-role','server-info']],
 ['Moderation','staff','Deleted 12 messages.<br><time>Only you can see this</time>','Nightwatch','clear amount:12',['clear-messages','timeout','ban']],
 ['Gaming','game-night','🎲 You rolled <strong>6</strong>','Arcade Bot','roll',['roll','flip','poll']],
 ['Custom commands','help','Our next workshop starts Friday at 6 PM UTC. Bring your sketches!','Studio Bot','workshop',['custom-command','poll','user']]
 ]
 function pick(i){
 const [,channel,body,name,cmd,items]=recipes[i]
 $('#example').innerHTML=room(channel,body,name,cmd)
 $('#bundle').innerHTML=items.map(k=>'<a href="packages.html?find='+encodeURIComponent(catalog.find(d=>d.key===k).name)+'">'+catalog.find(d=>d.key===k).name+' ↗</a>').join('')
 Array.from($('#recipes').children).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
 }
 recipes.forEach(([title],i)=>{let b=document.createElement('button');b.textContent=title;b.onclick=()=>pick(i);$('#recipes').append(b)})
 pick(0)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let playing=true,n=0
 const pause=document.createElement('button')
 pause.className='pause'
 function updatePause(){pause.textContent=playing?'Ⅱ':'▷';pause.setAttribute('aria-label',playing?'Pause examples':'Play examples')}
 playing=!reduce.matches;updatePause()
 $('#demos').after(pause)
 pause.onclick=()=>{playing=!playing;updatePause()}
 $('#demos').addEventListener('click',e=>{if(e.target.closest('button')){playing=false;updatePause()}},true)
 setInterval(()=>{if(playing&&!document.hidden&&!document.querySelector('dialog[open]')&&$('#demo').getBoundingClientRect().bottom>0)demo(++n%3)},5500)
 if(!reduce.matches){
 const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('arrived');reveal.unobserve(e.target)}}))
 document.querySelectorAll('.reveal').forEach(el=>reveal.observe(el))
 }
}
document.querySelectorAll(".site-header img,.footer img").forEach(img=>{img.onerror=()=>{img.onerror=null;img.src="logo.svg"};if(img.complete&&!img.naturalWidth)img.onerror()})

const stagger=()=>document.querySelectorAll('#grid .card,.steps article,#features a').forEach((el,i)=>el.style.setProperty('--delay',Math.min(i,9)*38+'ms'))
stagger()
if($('#grid'))new MutationObserver(stagger).observe($('#grid'),{childList:true})
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 let frame=0
 function scene(){
 frame=0;document.body.classList.toggle('scrolled',scrollY>35)
 document.querySelectorAll('.launch,.showcase').forEach(el=>{
 const rect=el.getBoundingClientRect()
 const offset=Math.max(-28,Math.min(28,(innerHeight/2-rect.top-rect.height/2)*.08))
 el.style.setProperty('--offset',offset+'px')
 })
 }
 window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(scene)},{passive:true});scene()
}
