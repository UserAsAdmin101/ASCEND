'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],film=$('dialog'),root=document.documentElement;
const setting=key=>{try{return localStorage.getItem('asc31-'+key)}catch{}};
function remember(key,value){try{localStorage.setItem('asc31-'+key,value)}catch{}}
let still=setting('motion')?setting('motion')==='off':matchMedia('(prefers-reduced-motion:reduce)').matches,dirty=true,x=0;
const effects=$('#effects');
function skip(){root.classList.add('skip');remember('seen','yes')}
if(setting('seen')||still||location.hash)skip();
$('#skip').onclick=skip;
document.addEventListener('keydown',e=>{if(e.key==='Tab'&&!root.classList.contains('ready'))skip()});
function motion(){root.classList.toggle('still',still);$('#motion').textContent=still?'Resume motion':'Pause motion';effects.textContent=still?'▷':'Ⅱ';effects.setAttribute('aria-label',effects.title=$('#motion').textContent);if(still){x=0;skip()};dirty=true}
motion();effects.onclick=$('#motion').onclick=()=>{still=!still;remember('motion',still?'off':'on');motion()};
function menu(open){$('header').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',String(open))}
document.onclick=e=>menu(e.target===$('#menu')&&!$('header').classList.contains('open'));
document.onkeydown=e=>{if(e.key==='Escape'&&$('header').classList.contains('open')){menu(false);$('#menu').focus()}};
const voices=new Set();
const rand=Math.random;
if(!root.classList.contains('skip')){
 const intro=document.querySelector('#intro'),c=intro.querySelector('canvas'),ctx=c.getContext('2d');
 if(ctx){
 c.width=480;c.height=240;
 const spark=Array.from({length:1800},(_,i)=>{
 const t=rand(),sign=i%2?1:-1;
 return [240+sign*(i<1500?150*t+60*rand():t*52*rand()),i<1500?19+195*t:137+t*77,rand()*480,rand()*240]
 });
 const t0=performance.now();
 function logo(t){
 const u=Math.pow(Math.max(0,1-(t-t0)/1100),3);ctx.clearRect(0,0,480,240);ctx.fillStyle='#ff591b';
 for(const [a,b,x,y] of spark)ctx.fillRect(a+(x-a)*u,b+(y-b)*u,4,4);
 if(u)requestAnimationFrame(logo)
 }requestAnimationFrame(logo)
 intro.hidden=false;
 // Fail open even if another startup step throws or network loading stalls.
 setTimeout(()=>{intro.hidden=true;root.classList.add('skip')},3500);
 }
}
const loaded=()=>$('#intro progress').value++;
const essentials=[$('#sky img').decode(),document.fonts.load('600 20px Man'),document.fonts.load('12px Mono')];
Promise.all(essentials.map(s=>s.then(loaded,loaded))).then(()=>{root.classList.add('ready');remember('seen','yes')});
function choose(id,fn){
 const buttons=all(id+' button');
 buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));fn(i,b)});
 buttons[0].click()
}
let index=0,tour=0;
const chapters=['home-demo','missions-demo','career-demo','knowledge','finance-demo','analytics-demo','journal-demo'];
function stopTour(){clearInterval(tour);tour=0;$('#run').textContent='Play'}
choose('#tabs',(i,b)=>{
 index=i;const image=$('.phone img');image.src='assets/'+chapters[i]+'.jpg';image.alt=b.textContent+' screen, fictional demo';
 const phone=$('.phone');phone.classList.remove('flip');void phone.offsetWidth;phone.classList.add('flip');
 $('#detail').textContent=['See today’s plan and your week at a glance. Pick up work left over from yesterday.','Plan a short session or record work you already did. Set a habit to repeat.','Turn a goal into projects and skills you can practice.','Learn guitar or singing. Listen to examples, score attempts and review difficult lessons.','Track transactions, investments and goals in one place.','Review recent activity and compare practice across periods.','Record a small win and one thing to change tomorrow.'][i]
});
$('#tabs').addEventListener('click',e=>{if(e.isTrusted)stopTour()});
$('#tour').onclick=()=>viewer(true);
const done=[0,0,0],skills=[['Sketch a page','Build a visual system','Test a prototype'],['Build the layout','Add keyboard controls','Check mobile performance'],['Describe the problem','Draft a case study','Publish the final edit']];
let branch=0;
function timeline(){
 $('#timeline').replaceChildren(...skills[branch].map((s,i)=>{const el=document.createElement('li');el.textContent=s;el.className=i<done[branch]?'done':i===done[branch]?'current':'';return el}));
 $('#practice').textContent=done[branch]===3?'Restart path ↺':'Complete step ↗'
}
choose('#tree',i=>{branch=i;$('#step').textContent=['Design  /  Make the result the first thing a visitor sees.','Code  /  Build a page that works on a narrow screen.','Writing  /  Explain a decision and what changed.'][i];timeline()});
$('#practice').onclick=()=>{done[branch]=(done[branch]+1)%4;timeline();update()};
let count=0,notes=0,planned=false;
function update(){
 const total=all('#tasks button').length;
 $('#tasks output').textContent=count+' / '+total;
 $('#tasks i').style.width=count/total*100+'%';
 $('#ledger').hidden=!count;
 $('#ledger strong').textContent=count*25+' XP earned';
 $('#ledger p').textContent=all('#tasks [aria-pressed=true]').map(b=>b.textContent).join(' · ');
 $('#ledger i').style.width=count/total*100+'%';
 const steps=done.reduce((a,b)=>a+b,0);
 $('#stats').textContent=count+(count===1?' mission':' missions')+'　·　'+notes+(notes===1?' note':' notes')+'　·　'+steps+(steps===1?' step':' steps')+(planned?'　·　1 goal':'');
 $('#ring').textContent=Math.round(count*100/total)+'%';$('#ring').style.setProperty('--pct',$('#ring').textContent);
 $('#xp strong').textContent=count*25+' XP';dirty=true
}
update();
function bindTask(b){b.setAttribute('aria-pressed','false');b.onclick=()=>{
 b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
 const n=all('#tasks [aria-pressed=true]').length;
 if(enabled&&n>count){tone(440,.06,0,.4,true);tone(660,.06,.11,.55,true)}
 $('#milestone').textContent=n>count?'+25 XP · Recorded in demo analytics':'Demo progress updated';
 count=n;update()
}}
all('#tasks button').forEach(bindTask);
$('#mission').onsubmit=e=>{
 e.preventDefault();
 const box=$('#custom');if(!box.value.trim())return box.focus();
 const b=document.createElement('button');b.textContent=box.value.trim();bindTask(b);$('#tasks label').after(b);box.value='';update();$('#milestone').textContent='Tap the new mission to complete it.';b.focus()
};
const bars=Array.from({length:48},()=>$('#bars').appendChild(document.createElement('i')));
$('#goal').onchange=$('#saving').oninput=e=>{if(e){planned=true;update()}const goal=+$('#goal').value;
 const n=+$('#saving').value;
 $('#amount').textContent='₹'+n.toLocaleString('en-IN');
 $('#months').textContent='₹'+goal.toLocaleString('en-IN')+' in '+Math.ceil(goal/n)+' months from zero.';
 bars.forEach((bar,i)=>{bar.hidden=i>=Math.max(12,Math.ceil(goal/n));bar.style.height=Math.min(100,(i+1)*n*24/goal*100/24)+'%';bar.style.opacity=i*n>=goal ? .12:1})
};$('#saving').oninput();
let audio,bus,enabled=false,interval,bar=0;
function init(){
 if(!audio){audio=new AudioContext();bus=audio.createGain();connectAudio();bus.gain.value=0}
 audio.resume()
}
function tone(freq,amp,delay,duration,pluck=false){
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
 o.frequency.value=freq;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+(pluck ? .008:.35));
 g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g).connect(pluck?instrument:bus);if(pluck){voices.add(o);o.onended=()=>voices.delete(o)}o.start(t);o.stop(t+duration)
}
function chord(){
 const key=[[146.83,220,277.18,369.99],[110,164.81,246.94,329.63],[123.47,185,293.66,440],[98,146.83,220,293.66]][(bar+++(film.open?Math.floor(pos/6):zone))%4];
 key.forEach((f,i)=>{tone(f,.055,i*.13,6);tone(f*2,.034,i*.76,3.5)})
}
function mix(){
 if(!bus)return;
 const on=enabled&&!studioPlaying()&&!document.hidden&&(!film.open||playing);
 bus.gain.setTargetAtTime(on?+$('#ambient').value/70:0,audio.currentTime,.08);
 if(on&&!interval){chord();interval=setInterval(chord,3200)}
 if(!on){clearInterval(interval);interval=null}
}
$('#audio').onclick=$('#sound').onclick=()=>{
 init();enabled=!enabled;
 $('#audio').setAttribute('aria-label',enabled?'Sound on':'Sound off');$('#audio').setAttribute('aria-pressed',String(enabled));
 $('#sound').textContent=$('#audio span').textContent=enabled?'Sound on':'Sound off';mix()
};
[82.41,110,146.83,196,246.94,329.63].forEach((freq,i)=>{
 const b=document.createElement('button'),name=['E2','A2','D3','G3','B3','E4'][i];
 b.style.setProperty('--at',(28.6+i*7.1)+'%');b.setAttribute('aria-label','Play '+name);b.style.setProperty('--w',3-i*.4+'px');
 b.onclick=()=>{
 notes++;update();init();[1,.46,.22,.13,.09].forEach((v,j)=>tone(freq*(j+1),v*.16,0,2.6-j*.4,true));
 $('#note').textContent=name+'　 /　 '+freq+' Hz';b.classList.remove('ring');void b.offsetWidth;b.classList.add('ring')
 };$('#strings').append(b);const pad=document.createElement('button');pad.textContent=name;pad.onclick=()=>b.click();$('#frets').append(pad);b.addEventListener('click',()=>flash(pad))
});
let preFilm=false,playing=false,pos=0,start=0;
const frames=[];
function play(on){
 playing=on;if(on&&pos>=42)pos=0;start=performance.now()-pos*1000;render();mix()
}
$('#film').onclick=()=>{preFilm=enabled;stopTour();stopStudio();if(!frames.length)loadShots();film.showModal();pos=0;play(true)};
$('#close').onclick=()=>film.close();
film.onclose=()=>{if(enabled!==preFilm)$('#audio').click();stopStudio();play(false)};
$('#pause').onclick=()=>play(!playing);
$('#controls input').oninput=e=>{pos=+e.target.value;play(playing&&pos<25)};
document.onvisibilitychange=()=>{if(document.hidden){stopStudio();stopTour();if(playing)play(false)}mix()};


const air=$('#air'),peak=$('#peak'),dust=Array.from({length:120},()=>[rand(),rand(),rand()]);
let showAir=true,showPeak=false,redraw=true;
function layout(){
 dirty=false;redraw=true;
 const y=scrollY,h=innerHeight,ph=$('#product').getBoundingClientRect(),r=peak.getBoundingClientRect();
 showPeak=r.top<h&&r.bottom>0;showAir=y<$('#top').offsetHeight;
 $('header').classList.toggle('solid',y>42);
 root.style.setProperty('--progress',y/(document.body.scrollHeight-h));
 climb(y,h,ph);
 const tilt=still?0:Math.max(-1,Math.min(1,(ph.top+ph.height/2-h/2)/h));
 $('.phone').style.setProperty('--yaw',(-10-tilt*36+x*9)+'deg');
 $('.stage').style.setProperty('--yaw',(-10-tilt*36+x*9)+'deg');
 $('.stage').style.setProperty('--roll',(3+tilt*10)+'deg');
 $('.phone').style.setProperty('--roll',(3+tilt*10)+'deg');
 $('#top').style.setProperty('--x',x*9+'px');$('#top').style.setProperty('--y',still?'0px':y*.2+'px');$('#top').style.setProperty('--lift',still?'0px':y*.07+'px');
 for(const c of [air,peak])if(c.width!==c.clientWidth||c.height!==c.clientHeight){c.width=c.clientWidth;c.height=c.clientHeight}
}
function wind(t){
 const c=air.getContext('2d'),w=air.width,h=air.height;c.clearRect(0,0,w,h);
 for(const [u,v,z] of dust){
 c.fillStyle=z>.73?'#ff834b':'#fff';c.globalAlpha=.36+.29*Math.sin(u*200+t);
 c.fillRect((u*w+t*z*9)%w,((v*h-t*z*4)%h+h)%h,1+z,1+z)
 }
}
// Project a moving point mesh with ridges at different depths.
function mountain(t,target=peak){
 const c=target.getContext('2d'),w=target.width,h=target.height;c.clearRect(0,0,w,h);
 for(let j=0;j<55;j+=economy?2:1){
 const z=j/55;c.globalAlpha=.24+z*.68;c.fillStyle=j%5?'#ff5821':'#ffd09b';
 for(let i=-100;i<=100;i++){
 const u=i/100,ridge=.19*Math.sin(u*14+z*8+t*.25)+.1*Math.sin(u*38-z*9);
 const v=Math.max(0,1-Math.abs(u)*1.8-Math.abs(z-.41)*1.5+ridge*.6);
 const px=w*(.51+u*(.6+z*.3)+(z-.45)*(.21+.12*Math.sin(t*.22)+x*.1));
 c.fillRect(px+Math.sin(i*13+j*71)*scatter*w,h*(.8+z*.25-v*(.26+.1*earned())+Math.sin(j*34+i*11)*scatter),1+z,1+z)
 }}
}
addEventListener('scroll',()=>dirty=true,{passive:true});new ResizeObserver(()=>dirty=true).observe(document.body);
addEventListener('pointermove',e=>{if(!still&&e.pointerType==='mouse'){x=e.clientX/innerWidth*2-1;dirty=true}});
let last=0;
function tick(t){
 if(dirty)layout();
 if(t-last>(economy?49:31)){
 extraFrame(t,t-last);last=t;
 if(playing){pos=Math.min(42,Math.max(0,(t-start)/1000));if(pos===42)play(false);else render()}
 else if(!film.open&&(!still||redraw)){
 if(showAir)wind(still?0:t/1000);
 if(showPeak)mountain(still?0:t/1000);redraw=false
 }}
 requestAnimationFrame(tick)
}window.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(tick));
$('.phone').onclick=()=>viewer(false);
