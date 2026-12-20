'use strict';
const zoom=$('#zoom'),screens=all('#tabs button'),run=$('#run');
function screenAt(n){
 screens[(n+screens.length)%screens.length].click();
 const im=$('#zoom img');im.src=$('.phone img').src;im.alt=$('.phone img').alt;
 $('#transport output').textContent=(index+1)+' / 7　'+screens[index].textContent;
 im.classList.remove('arrive');void im.offsetWidth;im.classList.add('arrive')
}
function startTour(){
 stopTour();if(index===6)screenAt(0);
 run.textContent='Pause';
 tour=setInterval(()=>{if(index===6)return stopTour();screenAt(index+1)},3400)
}
function viewer(play){
 zoom.showModal();screenAt(index);if(play)startTour();else stopTour()
}
zoom.onclose=stopTour;$('#dismiss').onclick=()=>zoom.close();
run.onclick=()=>tour?stopTour():startTour();
function move(step){if(zoom.classList.contains('guide'))return;stopTour();screenAt(index+step)}
$('#transport button:first-child').onclick=()=>move(-1);
$('#transport button:last-child').onclick=()=>move(1);
zoom.onkeydown=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)};
let startX;
zoom.ontouchstart=e=>startX=e.touches[0].clientX;
zoom.ontouchend=e=>{const diff=e.changedTouches[0].clientX-startX;if(Math.abs(diff)>65)move(diff<0?1:-1)};
$('#level').oninput=e=>{if(instrument)instrument.gain.setTargetAtTime(+e.target.value/100,audio.currentTime,.02)};
$('#ambient').oninput=()=>{if(!enabled)$('#audio').click();else mix()};
function showNeck(frets){
 $('#neck').replaceChildren(...frets.map((v,i)=>{
 const el=document.createElement('span');el.textContent=v===-1?'×':v===0?'○':'';
 if(v>0){const dot=document.createElement('b');dot.textContent=v;dot.style.top=(19+24*(v-.5))+'px';el.append(dot)}
 return el
 }))
}
showNeck([3,2,0,0,0,3]);
$('#neck').setAttribute('aria-label','G major chord fingering');
all('#chords button').forEach((btn,i)=>btn.addEventListener('click',()=>{all('#chords button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));$('#neck').setAttribute('aria-label',btn.textContent+' chord fingering')}));
$('#chords button').setAttribute('aria-pressed','true');
const shortcuts=$('#jump');
const activeControls=all('#tasks button,#tabs button,#mission input,#tour,#strings,#neck,#chords,#frets,#studio button,#studio input,#keys,#timeline,#goal,#saving,#practice,#faq summary');
function navigation(){
 const info=$('#insights').getBoundingClientRect(),faq=$('#faq').getBoundingClientRect(),h=innerHeight;
 if(innerWidth>950)return;
 const obstructed=activeControls.some(el=>{const r=el.getBoundingClientRect();return r.top<h-8&&r.bottom>h-67});
 const hide=obstructed||scrollY<$('#top').offsetHeight-h*.3||info.top<h*.65&&info.bottom>h*.45||$('#download').getBoundingClientRect().top<h*.78||document.activeElement.matches('input,select')||$('header').classList.contains('open');
 shortcuts.classList.toggle('visible',!hide);
 for(const a of all('#jump a'))a.classList.toggle('current',$(a.hash).getBoundingClientRect().top<h*.5&&$(a.hash).getBoundingClientRect().bottom>0)
}
for(const type of ['scroll','resize','focusin','focusout','click'])addEventListener(type,navigation,{passive:true});
navigation();
$('#install').onclick=()=>{$('#guide').open=true;$('#guide summary').focus({preventScroll:true});$('#guide').scrollIntoView({block:'start'})};
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(items=>items.forEach(item=>{if(item.isIntersecting){item.target.classList.add('entered');observer.unobserve(item.target)}}),{threshold:.2});
 all('.pair h2,#insights h2,#download h2').forEach(el=>observer.observe(el))
}
// The bundled links remain usable if GitHub is offline or rate-limited.
async function release(){
 const repo='UserAsAdmin101/ASCEND';
 const res=await fetch('https://api.github.com/repos/'+repo+'/releases/latest',{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
 if(!res.ok)return;
 const data=await res.json(),tag=data.tag_name;
 if(!/^v\d+\.\d+\.\d+$/.test(tag)||data.prerelease||data.draft)return;
 const file='ascend-'+tag.slice(1)+'.apk',url='https://github.com/'+repo+'/releases/download/'+tag+'/'+file;
 const a=data.assets.find(f=>f.name===file&&f.browser_download_url===url&&f.size>0);
 if(!a||$('.primary').href===url)return;
 await new Promise((resolve,reject)=>{const script=document.createElement('script');script.onload=resolve;script.onerror=reject;script.src='assets/qr.js';document.head.append(script)});
 const code=await QR31.toDataURL(url,{width:400,margin:4});
 const qr=$('#download figure img');qr.src=code;qr.alt='Scan for ASCEND '+tag;
 all('a.primary').forEach(link=>link.href=url);
 $('#download label').textContent='Android 8+　 /　'+tag+'　 /　'+(a.size/1e6).toFixed(2)+' MB'
}
if(location.protocol!=='file:')setTimeout(()=>release().catch(()=>{}),1600);

for(const img of all('#steps img')){
 const open=document.createElement('button');open.setAttribute('aria-label','Enlarge '+img.alt);img.before(open);open.append(img);
 open.onclick=()=>{zoom.classList.add('guide');const large=$('#zoom img');large.src=img.src;large.alt=img.alt;zoom.showModal()}
}
zoom.addEventListener('close',()=>zoom.classList.remove('guide'));
