'use strict';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],field=$('#field'),c=field.getContext('2d',{alpha:false}),W=384,H=640,PI=Math.PI,tau=2*PI,cos=Math.cos,sin=Math.sin,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
c.scale(2,2);c.imageSmoothingEnabled=false;
let state='title',level=1,hi=0,sound=true,ac,noise,sea,player,enemy,carrier,queen,orb=[],frame=0,clock=0,score,life,bombs,streak,chain,peak,meter,boost,clearTime,beam,bullets,shots,foes,fx,stars,boss,p,guard,kills,keys={},drag=null,winning=0,shiver=0,stamp=0,lag=0;
const labels=['EASY','NORMAL','HARD'],overlay=$('#overlay'),panel=$('#panel');
try{hi=+localStorage.soraiHigh||0;sound=localStorage.soraiSound!=='off';level=clamp(+localStorage.soraiLevel||0,0,2);if(!localStorage.soraiLevel)level=1}catch{}
function save(){try{localStorage.soraiHigh=hi;localStorage.soraiLevel=level;localStorage.soraiSound=sound?'on':'off'}catch{}}
function audio(){
 if(!sound)return;
 try{if(!ac){ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*.55,ac.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume()}catch{}
}
function sfx(f,end,t=.12,v=.045,type='square'){
 if(!ac||!sound)return;let time=ac.currentTime,g=ac.createGain(),n;
 if(type==='noise'){n=ac.createBufferSource();n.buffer=noise;const fl=ac.createBiquadFilter();fl.frequency.setValueAtTime(f,time);fl.frequency.exponentialRampToValueAtTime(end,time+t);n.connect(fl);fl.connect(g)}
 else{n=ac.createOscillator();n.type=type;n.frequency.setValueAtTime(f,time);n.frequency.exponentialRampToValueAtTime(end,time+t);n.connect(g)}
 g.gain.setValueAtTime(v,time);g.gain.exponentialRampToValueAtTime(.0001,time+t);g.connect(ac.destination);n.start();n.stop(time+t);
}
function refreshAudio(){document.body.classList.toggle('silent',!sound);all('.sound').forEach(b=>b.setAttribute('aria-pressed',sound))}
all('.sound').forEach(b=>b.onclick=()=>{sound=!sound;audio();sfx(540,900);refreshAudio();save()});
function choose(i){level=i;all('.difficulties button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));}
all('.difficulties button').forEach((b,i)=>b.onclick=()=>{audio();choose(i);save();sfx(330+i*140,600+i*140)});
function digits(n){return String(Math.floor(n)).padStart(8,'0')}
function title(){overlay.close();state='title';$('#best').textContent=digits(hi);$('#home').hidden=false;$('#play').hidden=true;choose(level);refreshAudio()}
function dialog(title,body,primary,go,back){
 keys={};drag=null;
 panel.innerHTML='<h2>'+title+'</h2>'+body+'<button class="primary">'+primary+'</button>'+(back?'<button class="secondary">タイトルへ</button>':'');
 panel.querySelector('.primary').onclick=()=>{overlay.close();go()};if(back)panel.querySelector('.secondary').onclick=back;
 overlay.showModal();
}
$('#help').onclick=()=>dialog('遊び方','<p><b>移動</b>　画面の好きな場所をスライド。弾は自動で発射するよ。自機の中心の白い点を守ろう。</p><p><b>武器切替</b>　広く狙える拡散ショットと、低速で細かく動ける集中レーザー。</p><p><b>ボム</b>　敵弾を一掃して少しの間無敵に。ピンチの時に使おう！</p><p><b>ハイパー</b>　撃破やかすりでゲージが満タンになると発動できるよ。敵弾を消して火力と得点がアップ！</p><p><b>連続撃破</b>　続けて倒すと得点倍率アップ。黄の星は自動回収。</p><p><b>PC</b>　矢印キーで移動、Zで切替、Xでボム、Cでハイパー、Escで一時停止。</p>','とじる',()=>{});
function pause(){if(state!=='play'||winning)return;state='paused';save();dialog('一時停止','<div class="stat">STAGE 01　珊瑚海峡<br>'+labels[level]+'　／　'+digits(score)+'</div>','再開する',resume,title)}
function resume(){state='play';stamp=performance.now();lag=0;audio()}
$('#pause').onclick=pause;window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
overlay.oncancel=e=>{e.preventDefault();if(state==='paused'){overlay.close();resume()}else if(state==='title')overlay.close()};
function result(win){state='end';let old=hi;hi=Math.max(hi,score);save();dialog(win?'STAGE CLEAR':'GAME OVER','<div class="stat">'+labels[level]+'　／　珊瑚海峡<br>'+(score>old?'★ NEW HIGH SCORE ★':'SCORE')+'</div><strong>'+digits(score)+'</strong><div class="stat">撃破 '+kills+'　／　最大 '+peak+' CHAIN</div>',win?'もう一度遊ぶ':'リトライ',start,title)}
function start(){
 audio();sfx(140,1200,.4,.08,'triangle');$('#home').hidden=true;$('#play').hidden=false;overlay.close();if(!sea)artwork();
 frame=clock=score=streak=chain=peak=meter=boost=clearTime=kills=winning=shiver=0;life=[5,3,3][level];bombs=3;beam=false;bullets=[];shots=[];foes=[];fx=[];stars=[];boss=null;guard=105;p={x:192,y:522};keys={};drag=null;$('#mode').textContent=labels[level];resume();hud();draw();
}
$('#start').onclick=start;
function weapon(){if(state!=='play'||winning)return;beam=!beam;sfx(beam?280:740,beam?850:260);hud()}
function erase(){for(let i=0;i<bullets.length;i+=2){let b=bullets[i];spark(b.x,b.y,2,'#bdffff');score+=20}bullets=[]}
function bomb(){if(state!=='play'||!bombs||winning)return;bombs--;erase();guard=Math.max(guard,145);clearTime=55;shiver=9;sfx(4000,80,.54,.6,'noise');for(let e of foes)e.hp-=e.big?150:500;hud()}
function hyper(){if(state!=='play'||meter<100||boost||winning)return;erase();meter=0;boost=390;guard=Math.max(guard,85);sfx(130,1650,.45,.11,'sawtooth');hud()}
$('#weapon').onclick=weapon;$('#bomb').onclick=bomb;$('#hyper').onclick=hyper;
field.onpointerdown=e=>{if(state!=='play'||drag)return;field.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
field.onpointermove=e=>{if(!drag||drag.id!==e.pointerId||state!=='play')return;let d=W/field.clientWidth*(beam?.76:1.17);p.x=clamp(p.x+d*(e.clientX-drag.x),10,374);p.y=clamp(p.y+d*(e.clientY-drag.y),25,619);drag.x=e.clientX;drag.y=e.clientY};
field.onlostpointercapture=field.onpointercancel=field.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null};
document.oncontextmenu=e=>e.preventDefault();
window.onkeydown=e=>{let k=e.code;if(overlay.open)return;
 if(state==='title'&&k==='Enter'&&!e.repeat&&document.activeElement.tagName!=='BUTTON'){start();return}
 if(state!=='play')return;
 if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();keys[k]=true;if(e.repeat)return;
 if(k==='KeyZ')weapon();if(k==='KeyX'||k==='Space')bomb();if(k==='KeyC')hyper();if(k==='Escape'||k==='KeyP')pause()};
window.onkeyup=e=>delete keys[e.code];
function put(q,t){let el=$(q);if(el.textContent!==t)el.textContent=t}
function hud(){put('#points',digits(score));put('#lives','▲'.repeat(Math.max(life,0)));put('#weapon em',beam?'集中レーザー':'拡散ショット');$('#weapon').classList.toggle('beam',beam);put('#bomb em','ボム × '+bombs);$('#bomb').disabled=!bombs;$('#hyper').disabled=meter<100;$('#hyper').classList.toggle('ready',meter>=100||boost>0);put('#power',boost?'発動中':meter>=100?'発動！ C':Math.floor(meter)+'%');$('#hyper i').style.width=(boost?boost/3.9:meter)+'%'}
function tile(w,h,fn){let a=document.createElement('canvas');a.width=w;a.height=h;let g=a.getContext('2d');fn(g,(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)});return a}
function artwork(){
 let seed=713,r=()=>((seed=seed*16807%2147483647)/2147483647);
 sea=tile(192,960,(g,rect)=>{
 for(let y=0;y<960;y++)for(let x=0;x<192;x+=2){
 let n=sin(x*.06+y*.05)+cos(y*.09)+sin(x*.1-y*.04)+r()*1.6;
 rect(x,y,2,1,['#063274','#063779','#053e81','#04478e','#054d94','#055397','#065b9f','#0862a5'][clamp(Math.floor(3+n),0,7)])}
 for(let i=0;i<4800;i++)rect(r()*192,r()*960,1+Math.floor(r()*5),1,r()<.8?'#058dc044':'#57dcff52');
 function island(cx,cy,w,h){
 let cols=['#046bb2','#048dbe','#05a9b9','#48cfcd','#b9efe5','#eccc93','#574a56','#766864','#347346','#4b9547','#7eb33d'];
 for(let y=-h*1.5;y<h*1.5;y++)for(let x=-w*1.55;x<w*1.55;x++){
 let n=Math.hypot(x/w,y/h)+.09*sin(y*.3+x*.18)+.05*cos(x*.32-y*.48)+.08*r()+.1*sin(y*.18);
 if(n<1.24){let i=n>1.16?0:n>1.05?1:n>.94?2:n>.9?3:n>.86?4:n>.79?5:n>.65?6+Math.floor(r()*2):8+Math.floor(r()*2.6);
 rect(cx+x,cy+y,1,1,cols[i])}}
 for(let i=0;i<w*.8;i++){let a=tau*r(),d=r()*.58,x=cx+cos(a)*d*w,y=cy+sin(a)*d*h;rect(x,y,5,4,'#215738');rect(x,y,4,3,'#559339');rect(x,y,3,1,'#acd84b')}
 }
 island(8,123,56,85);island(55,202,11,15);island(184,352,46,60);island(119,400,14,19);island(150,431,6,9);island(-4,621,41,114);island(51,568,9,13);island(174,833,53,68);island(102,792,10,14);
 for(let i=0;i<30;i++){let x=r()*192,y=r()*960;for(let j=0;j<19;j++)rect(x+r()*14-7,y+r()*17,1+Math.floor(r()*4),1,'#c7fff788')}
 });
 function sprite(rows,palette){let w=Math.max(...rows.map(s=>s.length));return tile(w*2,rows.length,(g,rect)=>rows.forEach((s,y)=>[...s].forEach((k,x)=>{if(palette[k]){rect(w-1-x,y,1,1,palette[k]);rect(w+x,y,1,1,palette[k])}})))}
 const colors={a:'#081338',b:'#313e72',c:'#7185bb',d:'#c2d7f2',e:'#fffbee',f:'#0f57da',g:'#18d9ff',h:'#ff4939',i:'#ffae39',j:'#a22645',k:'#ffffaf'};
 player=sprite(['a','ea','da','fa','eea','eda..a','gae.adb','gaeaceb...a','faceeea..aa','abeeddbaaha','eddfcdddhha','eeffeeddeea','edbcccffeda','baadcbbaaaa','a.hiha','..aga'],colors);
 enemy=sprite(['a.....aa','ba...ahb','ca..ahda','daabhdba','geedcbaa','gjdbaa','hdbha','ihba','hba','aa'],colors);
 carrier=sprite(['..aaa.....a','.accca...ada','abeedba.aeea','ddcbbcaaehha','cbajadeehhba','bajhjaedaaba','ajhihjaddcbba','ajkkkjaeeeedba','bajijabdcchhha','cbaaaabbbbaaaa','ddbbba.hha','beeda..aa','.hha'],colors);
 queen=tile(92,54,(g,box)=>{
 for(let s of [-1,1]){
 g.save();g.translate(46,0);g.scale(s,1);
 for(let i=0;i<44;i++){
 let y=5+Math.floor(i*.45)-Math.max(0,i-33)*2,h=43-Math.floor(i*.65);
 box(i,y,1,h,colors.a);box(i,y+2,1,h-7,colors.b);box(i,y+2,1,4,colors.c);box(i,y+2,1,2,colors.d);box(i,y+h-12,1,4,colors.j)}
 for(let [x,y,w,h] of [[8,7,9,24],[29,12,8,17],[17,20,9,23],[37,23,7,15],[3,28,11,15]]){
 box(x,y,w,h,colors.a);box(x+1,y+2,w-2,h-6,colors.c);box(x+2,y+2,2,h-6,colors.d);box(x+1,y+4,w-2,4,colors.j);box(x+2,y+h-4,w-4,5,colors.b);box(x+2,y+h,w-4,2,colors.h)}
 for(let i=0;i<10;i++){box(i,2+i,1,49-i*2,colors.a);box(i,6+i,1,39-i*2,colors.j);box(i,9+i,1,4,colors.h);box(i,36-i,1,2,colors.i)}
 g.restore()}
 for(let i=11;i>0;i--){g.fillStyle=[colors.k,colors.i,colors.h,colors.j,colors.a,colors.d][Math.floor(i/2)];g.beginPath();g.arc(46,25,i,0,tau);g.fill()}
 });
 orb=['#ff2087','#4a58ff','#ff5e14'].map((col,i)=>tile(36,36,g=>{for(let [r,a] of [[17,col+'30'],[13,'#170e48'],[11,col],[8,i===1?'#50dfff':'#ffb1ba'],[6,'white']]){g.fillStyle=a;g.beginPath();g.arc(18,18,r,0,tau);g.fill()}}));
}
function spawn(kind,x,y,vx,vy){
 let big=kind===2,hp=big?[1550,2250,3000][level]:kind?82:6;
 let e={kind,big,x,y,vx,vy,hp,max:hp,t:0,r:big?52:kind?22:13,flash:0,phase:0};foes.push(e);if(big)boss=e
}
function waves(){
 let a=frame-55;if(a<0)return;
 let group=Math.floor(a/360),t=a%360,s=group%2?1:-1;
 if(group<8){
 if(t%26===0&&t<234){
 let j=t/26;
 if(group%3===0)spawn(0,192+s*(135-j*26),-18,-.48*s,1.95);
 if(group%3===1){spawn(0,s===1?370:14,-14,-s*1.42,1.74);if(j%3===0)spawn(0,192+s*96,-15,-s*.6,2.18)}
 if(group%3===2){spawn(0,50+j*36,-16,0,2.32);if(j%2===0)spawn(0,340-j*36,-50,0,2.32)}
 }
 if(t===110)spawn(1,192-s*91,-36,s*.4,1.15);
 if(t===239&&group>=2)spawn(1,192+s*106,-36,-s*.5,1.3);
 if(t>245&&t%36===0)spawn(0,192+s*(t-300)*2,-12,-s*.34,2.1)
 }else if(a===3130){erase();foes=[];spawn(2,192,-60,0,0);sfx(100,35,.5,.12,'sawtooth')}
}
function fan(x,y,angle,count,space,speed,color){
 if(clearTime||winning||y<0||y>605)return;
 for(let j=0;j<count;j++){let a=angle+(j-(count-1)/2)*space,v=speed*[.78,1,1.2][level];bullets.push({x,y,vx:cos(a)*v,vy:sin(a)*v,color,g:false})}
}
function attack(e){
 e.t++;let t=e.t;if(e.flash)e.flash--;
 if(e.big){e.y=Math.min(111,e.y+1.65);e.x=192+sin(Math.max(0,t-90)*.016)*88;if(t<110)return;
 let phase=e.hp/e.max>.67?0:e.hp/e.max>.34?1:2;
 if(e.phase!==phase){erase();e.phase=phase;sfx(170,750,.28,.065,'sawtooth')}
 let a=Math.atan2(p.y-e.y-20,p.x-e.x);
 if(phase===0){
 if(t%[36,26,20][level]===0)for(let s of [-1,1])fan(e.x+s*64,e.y+26,PI/2+s*.33*sin(t*.03),[6,9,12][level],.205,1.72,0);
 if(t%97===0)fan(e.x,e.y+24,a,3+level*2,.16,2.48,1)
 }else if(phase===1){
 if(t%[18,14,10][level]===0){let n=[10,14,18][level];fan(e.x,e.y+10,t*.021,n,tau/n,1.53,1)}
 if(t%69===0)fan(e.x,e.y+26,a,5+2*level,.27,2.34,0)
 }else{
 if(t%[34,25,19][level]===0){let n=14+level*6;fan(e.x,e.y+14,t*.041,n,tau/n,1.94,0)}
 if(t%[57,46,35][level]===0)for(let s of [-1,1])fan(e.x+s*57,e.y+27,PI/2+s*.68*sin(t*.041),4+level,.19,2.24,1);
 if(t%121===0)fan(e.x,e.y+15,a,5,.14,2.8,2)
 }
 }else{
 e.x+=e.vx+(e.kind?.28:.5)*sin(e.t*.053);e.y+=e.vy*(e.kind&&t>107&&t<268?.24:1);
 let a=Math.atan2(p.y-e.y,p.x-e.x);
 if(e.kind){
 if(t%[94,72,52][level]===48&&e.y<460)fan(e.x,e.y+8,a,5+level*2,.24,1.94,0);
 if(t%121===75&&e.y<390)fan(e.x,e.y,PI/2,7+level*3,.26,1.5,1)
 }else if((t===57||t===158&&level>=1||t===106&&level===2)&&e.y<p.y-45)fan(e.x,e.y+7,a,level===2?3:1,.19,2.1,0)
 }}
function charge(n){if(!boost)meter=Math.min(100,meter+n)}
function spark(x,y,n,col){
 for(let i=0;i<n;i++){let a=Math.random()*tau,v=.55+Math.random()*3.7;fx.push({x,y,vx:v*cos(a),vy:v*sin(a),life:8+Math.random()*17,col:col||['#ff631e','#ffffe0','#ffdd52','#ff9c05'][i%4],size:col?2:2+Math.random()*5})}}
function kill(e){
 spark(e.x,e.y,e.kind?44:18);sfx(2200,90,e.kind?.38:.21,e.kind?.26:.14,'noise');
 streak=chain?streak+1:1;peak=Math.max(peak,streak);chain=146;kills++;
 score+=[450,2400,30000][e.kind]*Math.min(10,Math.ceil(streak/4))*(boost?2:1);charge(e.kind?9:3.4);
 for(let i=0;i<(e.kind?9:3);i++)stars.push({x:e.x,y:e.y,vx:Math.random()*5-2.5,vy:Math.random()*5-2.5,t:0});
 if(e.big){winning=1;shiver=13;erase();score+=life*10000+bombs*3000}
}
function tick(){
 clock++;if(guard>0)guard--;if(boost>0)boost--;if(clearTime>0)clearTime--;if(shiver>0)shiver--;if(chain>0)chain--;
 let dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),dy=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0),v=(beam?2.18:4.35)/(Math.hypot(dx,dy)||1);
 p.x=clamp(p.x+v*dx,10,374);p.y=clamp(p.y+v*dy,25,619);
 if(winning){
 winning++;if(winning%8===0&&winning<95){spark(boss.x+Math.random()*145-72,boss.y+Math.random()*75-38,35);sfx(2300,75,.34,.31,'noise')}
 if(winning>85)p.y-=Math.pow(winning-85,1.27)*.09;
 if(winning>165){result(true);return}
 }else{
 frame++;waves();for(let e of foes)attack(e);
 if(!beam&&frame%5===0){
 for(let i of [-3,-2,-1,1,2,3])shots.push({x:p.x+i*4,y:p.y-8,vx:Math.sign(i)*(Math.abs(i)-1)*1.55,vy:-12,damage:(Math.abs(i)===1?2.2:1.25)*(boost?2:1)});
 if(frame%15===0)sfx(1050,220,.08,.014,'triangle')}
 if(beam&&frame%15===0)sfx(210,90,.16,.015,'triangle');
 for(let s of shots){s.x+=s.vx;s.y+=s.vy;
 for(let e of foes)if(e.hp>0&&Math.abs(s.x-e.x)<e.r+3&&Math.abs(s.y-e.y)<(e.big?42:e.r+4)){e.hp-=s.damage;e.flash=3;s.y=-100;spark(s.x,e.y+e.r*.6,2,'#84ffff');break}}
 shots=shots.filter(s=>s.y>-25&&s.x>-5&&s.x<389);
 for(let e of foes){
 if(beam&&e.y<p.y&&Math.abs(e.x-p.x)<e.r+(boost?14:7)){e.hp-=boost?4.25:1.93;e.flash=2;if(frame%2===0)spark(p.x,e.y+10,2,'#6fffff')}
 if(e.hp<=0)kill(e)}
 foes=foes.filter(e=>e.hp>0&&e.y<690&&e.x>-60&&e.x<444);
 let hit=false;
 for(let b of bullets){b.x+=b.vx;b.y+=b.vy;let d=(b.x-p.x)**2+(b.y-p.y)**2;
 if(!guard&&d<5.3**2)hit=true;
 else if(!guard&&d<17**2&&!b.g){b.g=true;charge(1.5);score+=100;spark(p.x,p.y,3,'#ffff85')}}
 bullets=bullets.filter(b=>b.y<H+10&&b.y>-10&&b.x>-10&&b.x<394);
 if(!guard&&foes.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<e.r*.78))hit=true;
 if(hit&&!winning){life--;chain=0;shiver=10;guard=156;erase();spark(p.x,p.y,53);sfx(3000,53,.5,.52,'noise');bombs=Math.max(bombs,2);if(life<=0){hud();draw();result(false);return}}
 }
 for(let q of fx){q.x+=q.vx;q.y+=q.vy;q.vx*=.94;q.vy*=.94;q.life--}fx=fx.filter(q=>q.life>0);
 for(let s of stars){s.t++;if(s.t>16){let a=Math.atan2(p.y-s.y,p.x-s.x);s.vx=cos(a)*11;s.vy=sin(a)*11}s.x+=s.vx;s.y+=s.vy;if(Math.hypot(p.x-s.x,p.y-s.y)<13){score+=100;s.t=200}}
 stars=stars.filter(s=>s.t<150);if(clock%3===0)hud()
}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function ring(x,y,r,col,w=1){c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function label(t,x,y,size,color='#fff',align='center'){
 c.font='900 '+size+'px monospace';c.textAlign=align;c.lineWidth=3;c.strokeStyle='#00133c';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)}
function draw(){
 c.save();let scroll=Math.floor(clock*.85)%960;
 c.drawImage(sea,0,scroll*2-1920,W,1920);c.drawImage(sea,0,scroll*2,W,1920);
 for(let j=0;j<95;j++){let x=j*83%W,y=(j*149+scroll*2)%H,f=sin(clock*.09+j*32);if(f>.74)box(x,y,4+(f-.74)*23,1,'#98feff95')}
 box(0,0,W,H,'#0016443d');
 if(shiver)c.translate((Math.random()-.5)*shiver,(Math.random()-.5)*shiver);
 for(let s of stars){box(s.x-2,s.y-5,4,10,'#ffbb26');box(s.x-5,s.y-2,10,4,'#ffdf21');box(s.x-2,s.y-2,4,4,'#ffffcc')}
 for(let s of shots){box(s.x-3,s.y,6,19,boost?'#ff8d12':'#00bfff99');box(s.x-1.5,s.y,3,13,boost?'#ffff83':'#c7ffff')}
 for(let e of foes){
 let a=[enemy,carrier,queen][e.kind],x=Math.round(e.x)-a.width,y=Math.round(e.y)-a.height;
 c.globalAlpha=.33;c.drawImage(a,x+6,y+14,a.width*2,a.height*2);c.globalAlpha=1;
 c.drawImage(a,x,y,a.width*2,a.height*2);
 if(e.flash&&clock%4<2){c.globalCompositeOperation='lighter';c.globalAlpha=.51;c.drawImage(a,x,y,a.width*2,a.height*2);c.globalCompositeOperation='source-over';c.globalAlpha=1}
 }
 let x=p.x,y=p.y;
 if(beam&&!winning){
 let d=boost?15:8;
 box(x-d-5,0,d*2+10,y,boost?'#ffad2359':'#3bfffc4a');box(x-d,0,d*2,y,boost?'#ffd5259e':'#3cffe998');box(x-d*.45,0,d*.9,y,'#dfffffbe');
 for(let j=0;j<16;j++)box(x+(j%2?d:-d)-1,y-((j*45+clock*9)%680),2,21,'white')}
 for(let q of fx){let k=q.size*Math.min(1,q.life/8);box(q.x,q.y,k,k,q.col)}
 if(clearTime){ring(x,y,(56-clearTime)*14,'#bdfaff',11);ring(x,y,(56-clearTime)*13,'#62ffff',3);box(0,0,W,H,'rgba(120,242,255,'+clearTime/180+')')}
 if(guard)ring(x,y,26+sin(clock*.13)*3,'#8dffff',1.6);
 for(let side of [-1,1]){
 box(x+side*7-3,y+10,6,15+sin(clock)*6,boost?'#ffad21':'#00cdff');box(x+side*7-1,y+12,2,10,'#fff')}
 c.globalAlpha=guard&&clock%10<4?.48:1;c.drawImage(player,Math.round(x)-22,Math.round(y)-16,44,32);c.globalAlpha=1;
 ring(x,y,5,'#00112f',3);ring(x,y,4,'#ff3958',2.5);c.fillStyle='white';c.beginPath();c.arc(x,y,2.8,0,tau);c.fill();
 for(let b of bullets)c.drawImage(orb[b.color],b.x-8,b.y-8,16,16);
 c.restore();
 if(boss&&!winning){box(10,8,W-20,10,'#170927');box(12,10,(W-24)*boss.hp/boss.max,6,'#ff3f81');for(let k of [1,2])box(12+(W-24)*k/3,9,2,8,'#fff');label('雷鯨',W-12,35,13,'#fff','right')}
 if(chain&&!winning){label(streak+' CHAIN',12,40,17,'#ffeb62','left');box(12,46,chain*.55,3,'#ffde53')}
 if(boost)label('HYPER',W-14,62,16,'#ffec56','right');
 if(frame<135||frame>=2935&&frame<3170){let warn=frame>200;c.globalAlpha=Math.min(1,(warn?3170-frame:135-frame)/30);box(0,227,W,79,'#001338bd');label(warn?'!! WARNING !!':'STAGE 01',192,254,16,warn?'#ff5e81':'#89eaff');label(warn?'空中要塞　雷鯨':'珊 瑚 海 峡',192,289,25);c.globalAlpha=1}
}
function loop(now){
 if(state==='play'){lag+=Math.min(90,now-stamp);stamp=now;while(lag>=1000/60&&state==='play'){tick();lag-=1000/60}if(state==='play')draw()}
 requestAnimationFrame(loop)
}
title();requestAnimationFrame(loop);
