'use strict';
let zone=0,scatter=0,slow=0,economy=(navigator.deviceMemory||8)<=4||navigator.connection?.saveData,renderLandscape;
const clamp=v=>Math.min(1,Math.max(0,v));
function earned(){return clamp((count+Math.min(3,notes)+done.reduce((s,n)=>s+n,0)/3+Number(planned))/10)}
function climb(y,h,ph){
 const distance=clamp(y/($('#download').offsetTop||1)),alt=Math.round(distance*4000+earned()*800*(1-distance));
 $('#alt').classList.toggle('up',y>h*.65&&distance<.97);
 $('#alt b').textContent=alt+' m';$('#alt').style.setProperty('--height',alt/40+'%');
 $('.scale output').textContent='BASE CAMP　 /　 '+alt+' M';
 const phase=clamp(1-(ph.top+ph.height*.5)/h);
 $('.stage').style.setProperty('--spread',still?0:Math.sin(phase*Math.PI));
 $('.phone').style.setProperty('--shine',50+x*45+phase*38+'%');
 scatter=still?0:.48*clamp((peak.getBoundingClientRect().top/h-.02)*1.35);
 zone=Math.floor(distance*4);
 if(breeze)breeze.frequency.setTargetAtTime([420,690,330,520,870][zone],audio.currentTime,.35)
}
for(const b of all('.get,.primary,#film i')){
 b.onpointermove=e=>{if(still||e.pointerType!=='mouse')return;const r=b.getBoundingClientRect();b.style.translate=(e.clientX-r.left-r.width/2)*.09+'px '+(e.clientY-r.top-r.height/2)*.14+'px'};
 b.onpointerleave=()=>b.style.translate='';
}
// Project the photograph onto a triangulated ridgeline in perspective space.
function landscape(){
 if(!window.THREE||navigator.connection?.saveData)return;
 const cv=$('#terrain'),image=$('#sky img'),gl=cv.getContext('webgl2',{alpha:true,powerPreference:'low-power'});
 if(!gl)return;
 const T=THREE,renderer=new T.WebGLRenderer({canvas:cv,context:gl,alpha:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,30);
 camera.position.z=4;
 const grid=new T.PlaneGeometry(2,2,192,112),p=grid.attributes.position;
 const ridge=[.79,.78,.76,.735,.71,.66,.62,.54,.45,.41,.335,.20,.05,.21,.35,.4];
 const top=[0,.07,.13,.17,.22,.285,.34,.405,.48,.55,.625,.695,.764,.83,.94,1];
 for(let i=0;i<p.count;i++){
 const u=grid.attributes.uv.getX(i),v=1-grid.attributes.uv.getY(i);
 let k=Math.max(1,top.findIndex(n=>n>=u)),edge=ridge[k-1]+(ridge[k]-ridge[k-1])*(u-top[k-1])/(top[k]-top[k-1]);
 const fall=v-edge,base=clamp((fall+.02)*22),crest=Math.exp(-Math.abs(u-.764+fall*.32)*9);
 const z=base*(.56+crest*.52+.055*Math.sin(125*u+v*44)+.12*Math.sin(49*u+23*v))+.9*clamp((v-.68)*3);
 p.setXYZ(i,(u-.5)*(4-z)*.76773,(.5-v)*(4-z)*.76773,z)
 }
 const original=document.createElement("canvas");original.width=image.naturalWidth;original.height=image.naturalHeight;original.getContext("2d").drawImage(image,0,0);const tex=new T.CanvasTexture(original);tex.needsUpdate=true;tex.colorSpace=T.SRGBColorSpace;
 const uniforms={photo:{value:tex},clock:{value:0},light:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D photo;uniform float clock,light;varying vec2 st;
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 v=fract(sin(vec4(0.,1.,57.,58.)+i.x+57.*i.y)*43758.545);return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);}
 void main(){vec3 c=texture2D(photo,st).rgb;vec2 q=st*vec2(6.,21.)+vec2(clock*.045,clock*.009);
 float fog=noise(q)*.56+noise(q*2.1)*.27+noise(q*4.2)*.17;
 c*=.96+.21*exp(-pow(abs(st.x-.76+light*.22),2.)*32.)*smoothstep(.1,.7,c.r);
 c+=vec3(.031,.028,.025)*smoothstep(.36,.88,fog)*(1.-smoothstep(.05,.4,st.y));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(grid,mat);mesh.frustumCulled=false;scene.add(mesh);
 let w,h;
 cv.addEventListener('webglcontextlost',()=>{$('#sky').classList.remove('gl');renderLandscape=null});
 renderLandscape=t=>{
 if(w!==cv.clientWidth||h!==cv.clientHeight){
 w=cv.clientWidth;h=cv.clientHeight;renderer.setPixelRatio(Math.min(economy?.8:1.4,devicePixelRatio));renderer.setSize(w,h,false);
 const ratio=image.naturalWidth/image.naturalHeight;camera.aspect=w/h;camera.updateProjectionMatrix();
 const a=Math.max(camera.aspect,ratio)*1.035,b=a/ratio;
 mesh.scale.set(a,b,1);const pos=parseFloat(getComputedStyle(image).objectPosition)/100;
 // Off-axis framing keeps the summit in view on portrait displays.
 camera.setViewOffset(a*h,b*h,(a*h-w)*pos,0,w,h)
 }
 const pan=still?0:clamp(scrollY/innerHeight);
 camera.position.x=still?0:x*.028;camera.position.y=-pan*.21;camera.position.z=4-pan*.22;
 uniforms.clock.value=still?0:t;uniforms.light.value=pan;
 renderer.render(scene,camera);if(!$('#sky').classList.contains('gl')&&gl.getError()){renderLandscape=null;return}$('#sky').classList.add('gl')
 };
}
let requested=false;
function enhance(){
 const net=navigator.connection;
 if(requested||still||economy||net?.saveData||['2g','slow-2g','3g'].includes(net?.effectiveType)||(net?.downlink<2&&(performance.getEntriesByType('resource').find(e=>e.name.endsWith('/0.webp'))?.duration??2000)>900)||location.protocol==='file:')return;
 requested=true;
 const library=document.createElement('script');library.src='assets/three.js';library.fetchPriority='low';
 library.onload=()=>$('#sky img').decode().then(()=>{landscape();dirty=true}).catch(()=>$('#sky').classList.remove('gl'));
 document.head.append(library)
}
addEventListener('load',()=>setTimeout(enhance,1000));effects.addEventListener('click',enhance);
function extraFrame(t,dt){
 if(dt>78&&dt<240&&++slow>16)economy=true;
 if(showAir&&renderLandscape&&!film.open&&(!still||redraw))renderLandscape(t/1000);
 if(meter&&studioVisible&&!still)wave();
}
let instrument,meter,breeze,beatTimer,droneTimer,beatNumber=0,studioVisible=false,output;
function connectAudio(){
 meter=audio.createAnalyser();instrument=audio.createGain();instrument.connect(meter);instrument.gain.value=+$('#level').value/100;meter.fftSize=1024;output=new Uint8Array(1024);
 const limit=audio.createDynamicsCompressor();bus.connect(meter);meter.connect(limit);limit.connect(audio.destination);
 const src=audio.createBufferSource(),buf=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
 const data=buf.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=rand()*2-1;
 breeze=audio.createBiquadFilter();breeze.frequency.value=430;
 const level=audio.createGain();level.gain.value=.052;src.buffer=buf;src.loop=true;src.connect(breeze).connect(level).connect(bus);src.start()
}
const osc=$('#scope').getContext('2d');
function wave(){
 meter.getByteTimeDomainData(output);osc.clearRect(0,0,720,144);osc.beginPath();osc.strokeStyle='#ff6928';osc.lineWidth=2;
 for(let i=0;i<720;i++)osc.lineTo(i,72+(output[i]-128)*2.2);osc.stroke()
}
function flash(b){b.classList.add('flash');setTimeout(()=>b.classList.remove('flash'),320)}
function soundNote(f,len=1,delay=0,amp=.14){
 init();tone(f,amp,delay,len,true);tone(f*2,amp*.22,delay,len*.62,true)
}
function logNote(){notes++;update()}
all('#chords button').forEach((b,i)=>b.onclick=()=>{
 const frets=[[3,2,0,0,0,3],[-1,3,2,0,1,0],[1,3,3,2,1,1]][i];
 showNeck(frets);frets.forEach((n,j)=>{if(n<0)return; soundNote([82.41,110,146.83,196,246.94,329.63][j]*2**(n/12),2,j*.055,.087);
 setTimeout(()=>{flash(all('#frets button')[j]);const s=all('#strings button')[j];s.classList.remove('ring');void s.offsetWidth;s.classList.add('ring')},j*55)});
 $('#note').textContent=b.textContent+'　/　Frets: '+frets.map(n=>n<0?'×':n).join(' ');logNote()
});
let whites=0;
'C C♯ D D♯ E F F♯ G G♯ A A♯ B C'.split(' ').forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-label',name+(i===12?5:4));
 if(name.length>1){b.className='black';b.style.left=whites*12.5-4+'%'}else whites++;
 b.onclick=()=>{soundNote(261.626*2**(i/12),1.7);flash(b);$('#played').textContent=b.getAttribute('aria-label')+' · '+(261.626*2**(i/12)).toFixed(1)+' Hz';logNote()};$('#keys').append(b)
});
function studioPlaying(){return beatTimer||droneTimer}
function tickBeat(){$('#dial').textContent=1+beatNumber%4;$('#dial').style.setProperty('--phase',((beatNumber%4+1)*90)+'deg');soundNote(beatNumber++%4?820:1270,.075,0,.08);flash($('#beat'))}
function tempo(){clearInterval(beatTimer);beatTimer=setInterval(tickBeat,60000/+$('#tempo').value)}
$('#tempo').oninput=()=>{$('.desk output').textContent=$('#tempo').value+' BPM';if(beatTimer)tempo()};
$('#beat').onclick=()=>{if(beatTimer){clearInterval(beatTimer);beatTimer=null}else{beatNumber=0;tickBeat();tempo()}if(!beatTimer){$('#dial').textContent='1';$('#dial').style.setProperty('--phase','0deg')}$('#beat').setAttribute('aria-pressed',String(!!beatTimer));mix()};
$('#drone').onclick=()=>{
 if(droneTimer){clearInterval(droneTimer);droneTimer=null}else{
 let n=0;const strum=()=>{const f=[196,261.63,261.25,130.81][n++%4];soundNote(f,3.8,0,.08);soundNote(f*1.501,2.2,0,.025)};
 strum();droneTimer=setInterval(strum,790)
 }
 $('#drone').setAttribute('aria-pressed',String(!!droneTimer));mix()
};
function stopStudio(){for(const osc of voices)osc.stop();if(beatTimer)$('#beat').click();if(droneTimer)$('#drone').click()}
$('#silence').onclick=stopStudio;
new IntersectionObserver(entries=>{studioVisible=entries[0].isIntersecting;if(!studioVisible)stopStudio()}).observe($('#studio'));
let target=330;
$('#reference').onclick=()=>soundNote(target,1.4);
$('#tune').oninput=e=>{$('#needle i').style.left='50%';$('#result').textContent=e.target.value+' Hz'};
$('#tune').onchange=e=>soundNote(+e.target.value,.8);
$('#check').onclick=()=>{
 const f=+$('#tune').value,d=1200*Math.log2(f/target);soundNote(f,1);soundNote(target,1,.85);
 $('#needle i').style.left=clamp(.5+d/800)*100+'%';$('#result').textContent=Math.abs(d)<15?'Matched within 15 cents. Try the next target.':Math.round(Math.abs(d))+' cents '+(d>0?'sharp. Slide lower.':'flat. Slide higher.');
 if(Math.abs(d)<15){target=target===330?262:330;logNote()}
};

// Seven timed sequences with independently animated device, counters and particle crest.
const beats=[0,5,10,16,23,30,37,42],captions=['Before the world wakes.','One step. Then another.','Give the day a direction.','Build a rhythm.','Learn. Plan. Repeat.','See how far you’ve come.','ASCEND'];
function loadShots(){
 for(const file of ['0.webp','1.webp','0.webp','1.webp','2.webp','0.webp','3.webp']){
 const im=new Image();im.alt='';im.src='assets/'+file;$('#shots').append(im);frames.push(im)
 }
}
let previous=-1,lastPage='',lastPulse=-1;
function render(){
 const i=Math.min(6,beats.findLastIndex(n=>pos>=n)),u=clamp((pos-beats[i])/(beats[i+1]-beats[i])),device=$('#device'),screen=$('#device img'),badge=$('#device strong'),mesh=$('#summitFilm');
 if(previous!==i){$('#cinema').dataset.scene=i;if(playing&&enabled&&audio){if(i===6)[146.83,220,293.66,369.99,587.33].forEach((hz,n)=>tone(hz,.082,n*.16,3.1));else tone([73,110,147,165,196,220][i],.1,0,1.6)}$('#caption').textContent=captions[i];previous=i}
 frames.forEach((im,j)=>{
 im.style.opacity=i===j?(i>1&&i<6?.23:1):0;
 im.style.transform=still?'none':'scale('+(1.02+.15*(j%2?1-u:u))+')'
 });
 const show=i>=2&&i<=4;
 device.hidden=!show;
 if(show){
 const page=i===2?0:i===3?1:u<.5?3:4;
 if(page!==lastPage){screen.src='assets/'+chapters[page]+'.jpg';lastPage=page}
 const n=Math.min(3,Math.floor(u*4));
 badge.textContent=i===2?'Command Centre':i===3?n+' of 3   •   +'+25*n+' XP':page===3?'Practice   /   10 min':'Savings   /   ₹'+Math.round(24000*(u-.5)*2).toLocaleString('en-IN');
 const lens=Math.sin(u*Math.PI);
 device.style.transform=still?'none':'translateX('+((i-3)*(1-lens)*6)+'vw) rotateY('+((u-.5)*44)+'deg) rotateZ('+((u-.5)*8)+'deg) scale('+(.88+lens*.2)+')';
 screen.style.transform=still?'none':'scale('+(1+.27*lens)+')';screen.style.transformOrigin='50% '+(30+u*45)+'%';
 if(playing&&enabled&&i===3&&n!==lastPulse){lastPulse=n;tone(330+n*110,.06,0,.65)}

 }
 mesh.hidden=i!==5;
 if(i===5){
 if(mesh.width!==mesh.clientWidth||mesh.height!==mesh.clientHeight){mesh.width=mesh.clientWidth;mesh.height=mesh.clientHeight}
 const before=scatter;scatter=still?0:.55*(1-u)**2;mountain(still?0:pos,mesh);scatter=before
 }
 $('#pulse').hidden=i!==6;$('#pulse').style.transform=still?'none':'scale('+(.85+u*.4)+')';$('#shots').style.setProperty('--flare',(u*100)+'%');
 if(playing&&enabled&&audio&&i===0&&Math.floor(pos)!==lastPulse){lastPulse=Math.floor(pos);tone(65,.17,0,.3,true);tone(52,.1,.18,.28,true)}
 $('#controls time').textContent='00:'+String(Math.floor(pos)).padStart(2,'0');
 $('#controls input').value=pos;$('#pause').textContent=playing?'Pause':pos>=42?'Replay':'Resume';
}
