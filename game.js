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
// South to north. Each digit selects a formation for one wave.
const route = [
 ['糸満','いとまん','潮風','0120',191,'#ff752c','#aa3136'],
 ['豊見城','とみぐすく','海燕','1302',186,'#39f9fc','#0078a8'],
 ['那覇','なは','銀翼','21403',211,'#c7e5ff','#4c5eae'],
 ['浦添','うらそえ','雷鯨','30241',218,'#ff424f','#962553'],
 ['宜野湾','ぎのわん','双波','43152',198,'#64ffa5','#008589'],
 ['北谷','ちゃたん','夕凪','153042',250,'#ff77b5','#b43184'],
 ['読谷','よみたん','残波','524103',202,'#f5d259','#b55c28'],
 ['恩納','おんな','青嵐','345125',187,'#47adff','#254fbb'],
 ['名護','なご','桜花','4521304',229,'#ffacde','#cb3880'],
 ['辺戸岬','へどみさき','天翔龍','53142534',238,'#ffbc27','#b61949']
].map(([name,kana,boss,waves,hue,light,dark])=>({name,kana,boss,waves,hue,light,dark}));
const num=i=>String(i+1).padStart(2,'0'), place=i=>num(i)+'　'+route[i].name;
const records=[0,1,2].map(i=>{
 try{return Number(localStorage.getItem('urasoeStars'+i))&1023}catch{return 0}
});
const passed=(mode,i)=>Boolean(records[mode]&(1<<i));
const destinations=records.map((_,mode)=>Math.max(0,route.findIndex((_,i)=>!passed(mode,i))));
let stage=0,area=route[0],arrival=0,startScore=0,artStage=-1;
function tally(){return route.filter((_,i)=>passed(level,i)).length}
function updateRoute(){
 const i=destinations[level];
 put('#destination',num(i)+' / 10　'+route[i].name+(passed(level,i)?' ★':''));
}
function chart(){
 const buttons=route.map((r,i)=>'<button class="stop" data-stop="'+i+'" aria-pressed="'+(i===destinations[level])+'"><span>'+num(i)+'</span><div>'+r.name+'<small>'+r.kana+'</small></div>'+(passed(level,i)?'<i aria-label="クリア済み">★</i>':'')+'</button>').join('');
 dialog('ステージ選択','<div class="progress">'+labels[level]+'　<span>★ '+tally()+' / 10</span></div><div class="stops">'+buttons+'</div>','戻る',()=>{});
 all('.stop').forEach((btn,i)=>btn.onclick=()=>{
   destinations[level]=i;updateRoute();overlay.close();sfx(400,940);
 });
 overlay.scrollTop=0;
}
$('#route').onclick=chart;
function choose(i){level=i;updateRoute();all('.difficulties button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));}
all('.difficulties button').forEach((b,i)=>b.onclick=()=>{audio();choose(i);save();sfx(330+i*140,600+i*140)});
function digits(n){return String(Math.floor(n)).padStart(8,'0')}
function title(){overlay.close();state='title';$('#best').textContent=digits(hi);$('#home').hidden=false;$('#play').hidden=true;choose(level);refreshAudio()}
function dialog(title,body,primary,go,back){
 keys={};drag=null;
 panel.innerHTML='<h2>'+title+'</h2>'+body+'<button class="primary">'+primary+'</button>'+(back?'<button class="secondary">タイトルへ</button>':'');
 panel.querySelector('.primary').onclick=()=>{overlay.close();go()};if(back)panel.querySelector('.secondary').onclick=back;
 overlay.showModal();
}
$('#help').onclick=()=>dialog('遊び方','<p><b>沖縄縦断</b>　糸満から辺戸岬まで全10面。ステージ選択で好きな面から出発。クリアした面には難易度ごとに★が付くよ。次の面に進むと得点を引き継ぎ、残機とボムが回復！</p><p><b>移動</b>　画面の好きな場所をスライド。弾は自動で発射するよ。自機の中心の白い点を守ろう。</p><p><b>武器切替</b>　広く狙える拡散ショットと、低速で細かく動ける集中レーザー。</p><p><b>ボム</b>　敵弾を一掃して少しの間無敵に。ピンチの時に使おう！</p><p><b>ハイパー</b>　撃破やかすりでゲージが満タンになると発動できるよ。敵弾を消して火力と得点がアップ！</p><p><b>連続撃破</b>　続けて倒すと得点倍率アップ。黄の星は自動回収。</p><p><b>PC</b>　矢印キーで移動、Zで切替、Xでボム、Cでハイパー、Escで一時停止。</p>','とじる',()=>{});
function pause(){if(state!=='play'||winning)return;state='paused';save();dialog('一時停止','<div class="stat">STAGE '+place(stage)+'<br>'+labels[level]+'　／　'+digits(score)+'</div>','再開する',resume,title)}
function resume(){state='play';stamp=performance.now();lag=0;audio()}
$('#pause').onclick=pause;window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
overlay.oncancel=e=>{e.preventDefault();if(state==='paused'){overlay.close();resume()}else if(state==='title')overlay.close()};
function result(win){
 state='end';
 const old=hi,last=stage===route.length-1;
 hi=Math.max(hi,score);
 if(win){
   records[level]|=1<<stage;
   try{localStorage.setItem('urasoeStars'+level,records[level])}catch{}
   destinations[level]=last?Math.max(0,route.findIndex((_,i)=>!passed(level,i))):stage+1;
 }
 save();
 const full=win&&last&&tally()===route.length;
 const heading=win?(full?'全10面クリア！':last?'辺戸岬 到達！':'STAGE CLEAR'):'GAME OVER';
 const detail='<div class="stat">'+labels[level]+'　'+place(stage)+'<br>'+(score>old?'★ NEW HIGH SCORE ★':'SCORE')+'</div><strong>'+digits(score)+'</strong><div class="stat">撃破 '+kills+'　／　最大 '+peak+' CHAIN</div>';
 const summary=win?'<div class="progress">'+(last?'沖縄本島 北の果て':'ボス「'+area.boss+'」撃破')+'　<span>★ '+tally()+' / 10</span></div>':'';
 const action=win?(last?'ステージ選択':'次へ　'+place(stage+1)):'この面をリトライ';
 dialog(heading,detail+summary,action,()=>{
   if(win&&last){title();chart();return}
   launch(win?stage+1:stage,win?score:startScore);
 },title);
}
function start(){launch(destinations[level],0)}
function launch(i,points){
 stage=i;area=route[i];destinations[level]=i;startScore=score=points;
 arrival=60+area.waves.length*300+150;
 audio();sfx(140,1200,.4,.08,'triangle');
 $('#home').hidden=true;$('#play').hidden=false;overlay.close();
 if(artStage!==stage){artwork();artStage=stage}
 frame=clock=streak=chain=peak=meter=boost=clearTime=kills=winning=shiver=0;
 life=[5,3,3][level];bombs=[4,3,3][level];beam=false;
 bullets=[];shots=[];foes=[];fx=[];stars=[];boss=null;guard=105;
 p={x:192,y:522};keys={};drag=null;
 put('#mode',labels[level]);put('#location',num(stage)+' / 10　'+area.name);
 resume();hud();draw();
}
$('#start').onclick=start;
function weapon(){if(state!=='play'||winning)return;beam=!beam;sfx(beam?280:740,beam?850:260);hud()}
function erase(){for(let i=0;i<bullets.length;i+=2){let b=bullets[i];spark(b.x,b.y,2,'#bdffff');score+=20}bullets=[]}
function bomb(){if(state!=='play'||!bombs||winning)return;bombs--;erase();guard=Math.max(guard,145);clearTime=55;shiver=9;sfx(4000,80,.54,.6,'noise');for(let e of foes)e.hp-=e.big?150:500;hud()}
function hyper(){if(state!=='play'||meter<100||boost||winning)return;erase();meter=0;boost=390;guard=Math.max(guard,85);sfx(130,1650,.45,.11,'sawtooth');hud()}
$('#weapon').onclick=weapon;$('#bomb').onclick=bomb;$('#hyper').onclick=hyper;
field.onpointerdown=e=>{if(state!=='play'||drag)return;field.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
field.onpointermove=e=>{if(winning||!drag||drag.id!==e.pointerId||state!=='play')return;let d=W/field.clientWidth*(beam?.76:1.17);p.x=clamp(p.x+d*(e.clientX-drag.x),10,374);p.y=clamp(p.y+d*(e.clientY-drag.y),25,619);drag.x=e.clientX;drag.y=e.clientY};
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
 let seed=713+stage*91,r=()=>((seed=seed*16807%2147483647)/2147483647);
 const water=Array.from({length:8},(_,i)=>'hsl('+(area.hue-i*1.3)+' 87% '+(21+i*2)+'%)');
 sea=tile(192,960,(g,rect)=>{
 for(let y=0;y<960;y++)for(let x=0;x<192;x+=2){
 let n=sin(x*.06+y*.05)+cos(y*.09)+sin(x*.1-y*.04)+r()*1.6;
 rect(x,y,2,1,water[clamp(Math.floor(3+n),0,7)])}
 for(let i=0;i<4800;i++)rect(r()*192,r()*960,1+Math.floor(r()*5),1,r()<.8?'#058dc044':'#57dcff52');
 function island(cx,cy,w,h){
 let cols=['#046bb2','#048dbe','#05a9b9','#48cfcd','#b9efe5','#eccc93','#574a56','#766864','#347346','#4b9547','#7eb33d'];
 for(let y=-h*1.5;y<h*1.5;y++)for(let x=-w*1.55;x<w*1.55;x++){
 let n=Math.hypot(x/w,y/h)+.09*sin(y*.3+x*.18)+.05*cos(x*.32-y*.48)+.08*r()+.1*sin(y*.18);
 if(n<1.24){let i=n>1.16?0:n>1.05?1:n>.94?2:n>.9?3:n>.86?4:n>.79?5:n>.65?6+Math.floor(r()*2):8+Math.floor(r()*2.6);
 rect(cx+x,cy+y,1,1,cols[i])}}
 for(let i=0;i<w*.8;i++){let a=tau*r(),d=r()*.58,x=cx+cos(a)*d*w,y=cy+sin(a)*d*h;rect(x,y,5,4,'#215738');rect(x,y,4,3,'#559339');rect(x,y,3,1,'#acd84b')}
 }
 // Islands and fictional coastal features are baked into one scrolling tile.
 for(let j=0;j<4;j++){
   const right=(j+stage)%2!==0,cy=120+j*240,side=right?184:8;
   const w=38+r()*17,h=60+r()*25;
   island(side,cy,w,h);
   island(right?139:53,cy-66,8+r()*7,9+r()*11);
   island(right?122:70,cy+68,7+r()*6,9+r()*9);
   g.save();
   if(right){g.translate(192,0);g.scale(-1,1)}
   g.translate(0,cy);
   const bright='#d6ebdc',mid='#7898ab',shade='#244e74';
   function road(x,y,w,h){
     rect(x+3,y+3,w,h,shade);rect(x,y,w,h,bright);rect(x+1,y+1,w-2,h-2,'#476481')
   }
   function town(){
     for(let y=-26;y<=22;y+=12)for(let x=1;x<=24;x+=11){
       rect(x+2,y+3,9,9,shade);rect(x,y,9,9,mid);
       rect(x,y,9,6,r()>.45?'#ee8a62':bright);rect(x+1,y,6,1,'#ffdcaf');
       rect(x+1,y+7,5,1,'#ffe990')
     }
   }
   function boat(x,y){
     rect(x-1,y+8,1,7,'#bde7ef88');rect(x+5,y+8,1,7,'#bde7ef88');
     rect(x,y,5,9,shade);rect(x,y,4,8,bright);rect(x+1,y-2,2,3,bright);
     rect(x+1,y+3,2,3,'#bf634e')
   }
   switch(stage){
    case 0:
     for(let k=0;k<3;k++){rect(20,-15+15*k,26,3,'#b49975');boat(35,-12+15*k)}
     boat(59,-24);break;
    case 1:
     road(14,-4,53,8);for(let k=16;k<67;k+=7)rect(k,-1,3,1,bright);
     island(70,0,12,19);break;
    case 2:
     town();road(24,-57,13,114);for(let k=-49;k<54;k+=8)rect(30,k,1,5,bright);
     for(let k=26;k<36;k+=2)rect(k,-54,1,5,bright);break;
    case 3:
     town();road(30,-35,10,70);
     for(let k=-27;k<=24;k+=15){
       rect(37,k,22,7,mid);rect(34,k,23,2,'#ff9b56');rect(40,k-4,4,8,'#efc373');
     }
     boat(65,6);break;
    case 4:
     road(25,-27,5,54);for(let k=-20;k<=20;k+=10){rect(29,k,22,2,bright);boat(42,k+2)}
     rect(28,-30,28,3,mid);rect(55,-30,3,48,bright);break;
    case 5:
     town();
     for(let k=0;k<20;k++){
       const a=k*tau/20;
       for(let d=3;d<19;d++)rect(23+d*cos(a),d*sin(a),1,1,mid);
       rect(22+19*cos(a),19*sin(a),3,3,['#ffa555','#ff7b93','#fff1a6'][k%3])
     }
     rect(21,-1,5,5,bright);break;
    case 6:
     for(let k=0;k<12;k++)rect(18+k*3,-22+k*3,6,6,'#9a9685');
     rect(37,-11,6,22,shade);rect(37,-15,6,18,bright);rect(35,-17,10,4,'#ff6636');rect(38,-18,4,3,'#fff48a');break;
    case 7:
     for(let k=0;k<12;k++)island(40+15*sin(k*1.57),-69+k*12,5+r()*4,5+r()*3);
     break;
    case 8:
     for(let k=0;k<40;k++){
       let x=r()*29,y=r()*58-29;rect(x,y,5,5,'#664064');rect(x,y-1,4,4,'#ed81b2');rect(x+1,y-2,3,2,'#ffd6db')
     }
     break;
    case 9:
     for(let k=0;k<13;k++){
       let x=41+sin(k*.68)*10,y=k*9-56;
       rect(x,y,10,11,'#343754');rect(x-2,y,9,7,'#777186');rect(x-3,y,7,3,'#93b39a');
       rect(x+12,y+5,6,2,'#c5ebff')
     }
     break;
   }
   g.restore();
 }
 for(let i=0;i<30;i++){let x=r()*192,y=r()*960;for(let j=0;j<19;j++)rect(x+r()*14-7,y+r()*17,1+Math.floor(r()*4),1,'#c7fff788')}
 });
 function sprite(rows,palette){let w=Math.max(...rows.map(s=>s.length));return tile(w*2,rows.length,(g,rect)=>rows.forEach((s,y)=>[...s].forEach((k,x)=>{if(palette[k]){rect(w-1-x,y,1,1,palette[k]);rect(w+x,y,1,1,palette[k])}})))}
 const colors={a:'#081338',b:'#313e72',c:'#7185bb',d:'#c2d7f2',e:'#fffbee',f:'#0f57da',g:'#18d9ff',h:'#ff4939',i:'#ffae39',j:'#a22645',k:'#ffffaf'};
 player=sprite(['a','ea','da','fa','eea','eda..a','gae.adb','gaeaceb...a','faceeea..aa','abeeddbaaha','eddfcdddhha','eeffeeddeea','edbcccffeda','baadcbbaaaa','a.hiha','..aga'],colors);
 enemy=sprite(['a.....aa','ba...ahb','ca..ahda','daabhdba','geedcbaa','gjdbaa','hdbha','ihba','hba','aa'],colors);
 carrier=sprite(['..aaa.....a','.accca...ada','abeedba.aeea','ddcbbcaaehha','cbajadeehhba','bajhjaedaaba','ajhihjaddcbba','ajkkkjaeeeedba','bajijabdcchhha','cbaaaabbbbaaaa','ddbbba.hha','beeda..aa','.hha'],colors);
 colors.h=area.light;colors.j=area.dark;
 queen=tile(92,54,(g,box)=>{
 for(let s of [-1,1]){
 g.save();g.translate(46,0);g.scale(s,1);
 for(let i=0;i<44;i++){
 const sweep=[.42,.08,.28,.45,.15,.6,.29,.13,.38,.28][stage];
 let y=5+Math.floor(i*sweep)-Math.max(0,i-33)*(stage%3===1?0:2);
 let h=43-Math.floor(i*.65);
 if(stage===9){y+=Math.round(5*sin(i*.35));h+=4}
 else if(stage%3===2)y+=Math.round(6*Math.abs(sin(i*.2)));
 else if(stage%3===1)h+=Math.round(9*sin(i*.19));

 box(i,y,1,h,colors.a);box(i,y+2,1,h-7,colors.b);box(i,y+2,1,4,colors.c);box(i,y+2,1,2,colors.d);box(i,y+h-12,1,4,colors.j)}
 for(let [x,y,w,h] of [[8,7,9,24],[29,12,8,17],[17,20,9,23],[37,23,7,15],[3,28,11,15]]){
 box(x,y,w,h,colors.a);box(x+1,y+2,w-2,h-6,colors.c);box(x+2,y+2,2,h-6,colors.d);box(x+1,y+4,w-2,4,colors.j);box(x+2,y+h-4,w-4,5,colors.b);box(x+2,y+h,w-4,2,colors.h)}
 for(let i=0;i<10;i++){box(i,2+i,1,49-i*2,colors.a);box(i,6+i,1,39-i*2,colors.j);box(i,9+i,1,4,colors.h);box(i,36-i,1,2,colors.i)}
 for(let k=0;k<=stage%4;k++){
   const x=13+k*8;box(x,14,3,9,colors.a);box(x,15,2,5,colors.h)
 }
 if(stage===9){
   for(let j=0;j<17;j++){box(25+j,j,4,7,colors.a);box(25+j,j+1,2,5,colors.h)}
 }
 g.restore()}
 for(let i=11;i>0;i--){g.fillStyle=[colors.k,colors.i,colors.h,colors.j,colors.a,colors.d][Math.floor(i/2)];g.beginPath();g.arc(46,25,i,0,tau);g.fill()}
 });
 orb=['#ff2087','#4a58ff','#ff5e14'].map((col,i)=>tile(36,36,g=>{for(let [r,a] of [[17,col+'30'],[13,'#170e48'],[11,col],[8,i===1?'#50dfff':'#ffb1ba'],[6,'white']]){g.fillStyle=a;g.beginPath();g.arc(18,18,r,0,tau);g.fill()}}));
}
function spawn(kind,x,y,vx,vy){
 let big=kind===2,hp=big?[1080,1410,1760][level]+stage*[104,137,175][level]:kind?48+level*9+stage*3:5+level;
 let e={kind,big,x,y,vx,vy,hp,max:hp,t:0,r:big?52:kind?22:13,flash:0,phase:0};foes.push(e);if(big)boss=e
}
function waves(){
 if(frame===arrival){
   spawn(2,192,-60,0,0);sfx(100,35,.5,.12,'sawtooth');return;
 }
 const tick=frame-60;
 if(tick<0||tick>=area.waves.length*300)return;
 const group=Math.floor(tick/300),t=tick%300,s=(group+stage)%2?1:-1;
 const form=Number(area.waves[group]);
 const interval=[30,25,21][level],j=t/interval;
 if(t%interval===0&&t<230){
   const f=j%2?1:-1;
   switch(form){
    case 0: spawn(0,192+s*(132-j*23),-14,-.44*s,1.94);break;
    case 1: spawn(0,192+s*171,-14,-s*1.54,1.86);
            if(j%3===0)spawn(0,192-s*136,-15,s*.74,2.23);break;
    case 2: spawn(0,40+(j*37)%302,-16,0,2.2);
            if(j%2===0)spawn(0,344-(j*37)%302,-44,0,2.1);break;
    case 3: for(const k of [-1,1])spawn(0,192+k*(145-j*9),-18,-k*1.15,1.85+j*.06);break;
    case 4: spawn(0,192+f*175,-16,-f*(1.15+.51*sin(j)),1.57);
            if(j%3===1)spawn(0,162+j*5,-28,.34*s,2.5);break;
    case 5: spawn(0,192+132*sin(j*.81),-14,.72*cos(j),1.85);
            if(j%2===0)spawn(0,192-132*sin(j*.81),-48,-.72*cos(j),2.11);break;
   }
 }
 if(t===72)spawn(1,192-s*(65+form*12),-36,s*.39,1.24);
 if(t===166&&group>=2&&level+stage>=4)spawn(1,192+s*110,-36,-s*.49,1.4);
}
function fan(x,y,angle,count,space,speed,color){
 if(clearTime||winning||y<0||y>605)return;
 const v=speed*[.72,.93,1.09][level]*(.9+stage*.026);
 for(let j=0;j<count;j++){
   let a=angle+(j-(count-1)/2)*space;
   bullets.push({x,y,vx:cos(a)*v,vy:sin(a)*v,color,g:false});
 }
}
function barrage(e,t){
 const phase=e.hp/e.max>.67?0:e.hp/e.max>.34?1:2;
 if(e.phase!==phase){
   erase();e.phase=phase;e.turn=t;sfx(170,750,.28,.065,'sawtooth');
 }
 const dt=t-(e.turn||110),period=[49,38,30][level]-Math.floor(stage*.75)-phase*3;
 const x=e.x,y=e.y+22,aim=Math.atan2(p.y-y,p.x-x),down=PI/2;
 const size=5+level*2+phase,step=Math.floor(dt/period),s=step%2?-1:1;
 const wheel=(x,y,a,n,v,color)=>fan(x,y,a,n,tau/n,v,color);
 const arc=(offset,a,n,angle,v,color)=>fan(x+offset,y,a,n,angle,v,color);
 if(dt%period===0){
   switch(stage){
    case 0: // Rising tide
     arc(0,down+.39*sin(step*.75),size+2,.225,1.83,0);break;
    case 1: // Two crossing wings
     for(const k of [-1,1])arc(k*54,down+k*.32,size-1,.24,1.7+.15*k*s,k>0?1:0);break;
    case 2: // Runway lights
     for(let j=-4-level;j<=4+level;j++){
       if(Math.abs(j-s*2)<=1)continue;
       fan(x+j*22,y,down+.19*sin(step*.73),1,0,1.83,j%2?0:1);
     }
     break;
    case 3: // Twin spirals
     for(let k of [-1,1])wheel(x+k*47,y,k*.27*step,size+6,1.7,k>0?1:0);
     break;
    case 4: // Surf
     for(let k of [-1,1])arc(55*k,down+k*.61*sin(step*.49),size,.165,1.72,k>0?0:1);
     break;
    case 5: // Sunset
     wheel(x,y,step*.24,size+10,1.95,2);wheel(x,y,-step*.18,size+6,1.41,0);
     break;
    case 6: // Lighthouse
     arc(0,down+.92*sin(step*.39),size+2,.105,2.24,1);
     arc(55*s,down+s*.2,size,.25,1.64,0);break;
    case 7: // Coral fans
     for(let k=-1;k<=1;k++)arc(k*56,down+k*.39+.24*sin(step*.6),size-1,.17,1.6+.22*Math.abs(k),Math.abs(k));
     break;
    case 8: // Five petals
     for(let k=0;k<5;k++)arc(0,step*.2+tau*k/5,4+level+phase,.125,1.9,0);
     wheel(x,y,-step*.22,size+5,1.49,1);break;
    case 9: // Dragon's twin coils
     for(let k of [-1,1])wheel(x+k*48,y,k*step*.32,size+9,1.7+.15*s*k,k>0?0:1);
     arc(0,down+.75*sin(step*.5),size,.164,2.04,2);break;
   }
 }
 if(phase>=1&&dt%(period*2)===period-4)arc(0,aim,3+level*2,.2,2.26,2);
 if(phase===2&&dt%(period*3)===Math.floor(period/2))wheel(x,y,t*.026,10+4*level+stage,1.54,1);
}
function attack(e){
 e.t++;let t=e.t;if(e.flash)e.flash--;
 if(e.big){
   const m=Math.max(0,t-98);
   e.y=Math.min(104,e.y+1.78)+(stage%3)*12*sin(m*.029);
   e.x=192+sin(m*(.012+stage*.0008))*(66+(stage%4)*9);
   if(t>=110)barrage(e,t);
   return;
 }
 e.x+=e.vx+(e.kind?.28:.5)*sin(t*.053);e.y+=e.vy*(e.kind&&t>107&&t<268?.24:1);
 const a=Math.atan2(p.y-e.y,p.x-e.x);
 if(e.kind){
   if((t-48)%([106,85,68][level]-stage*2)===0&&e.y<450)fan(e.x,e.y+8,a,3+level*2+Math.floor(stage/3),.25,1.9,0);
   if(t%133===75&&e.y<390)fan(e.x,e.y,PI/2,6+level*2+Math.floor(stage/3),.275,1.52,1);
 }else if((t===57||t===158&&level>=1||t===106&&level===2&&stage>2)&&e.y<p.y-45)
    fan(e.x,e.y+7,a,level===2?3:1,.19,2.1,0);
}
function charge(n){if(!boost)meter=Math.min(100,meter+n)}
function spark(x,y,n,col){
 for(let i=0;i<n;i++){let a=Math.random()*tau,v=.55+Math.random()*3.7;fx.push({x,y,vx:v*cos(a),vy:v*sin(a),life:8+Math.random()*17,col:col||['#ff631e','#ffffe0','#ffdd52','#ff9c05'][i%4],size:col?2:2+Math.random()*5})}}
function kill(e){
 spark(e.x,e.y,e.kind?44:18);sfx(2200,90,e.kind?.38:.21,e.kind?.26:.14,'noise');
 streak=chain?streak+1:1;peak=Math.max(peak,streak);chain=146;kills++;
 score+=[450,2400,30000][e.kind]*Math.min(10,Math.ceil(streak/4))*(boost?2:1);charge(e.kind?9:3.4);
 for(let i=0;i<(e.kind?9:3);i++)stars.push({x:e.x,y:e.y,vx:Math.random()*5-2.5,vy:Math.random()*5-2.5,t:0});
 if(e.big){shots=[];winning=1;shiver=13;erase();score+=life*10000+bombs*3000}
}
function tick(){
 clock++;if(guard>0)guard--;if(boost>0)boost--;if(clearTime>0)clearTime--;if(shiver>0)shiver--;if(chain>0)chain--;
 let dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),dy=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0),v=(beam?2.18:4.35)/(Math.hypot(dx,dy)||1);
 if(!winning){p.x=clamp(p.x+v*dx,10,374);p.y=clamp(p.y+v*dy,25,619)}
 if(winning){
 winning++;if(winning%8===0&&winning<95){spark(boss.x+Math.random()*145-72,boss.y+Math.random()*75-38,35);sfx(2300,75,.34,.31,'noise')}
 if(winning>85)p.y-=Math.pow(winning-85,1.27)*.09;
 if(winning>165){result(true);return}
 }else{
 frame++;
 if(frame===arrival-150){erase();foes=[];shots=[]}
 waves();for(let e of foes)attack(e);
 if(!beam&&frame%5===0){
 for(let i of [-3,-2,-1,1,2,3])shots.push({x:p.x+i*4,y:p.y-8,vx:Math.sign(i)*(Math.abs(i)-1)*1.55,vy:-12,damage:(Math.abs(i)===1?2.2:1.25)*(boost?2:1)});
 if(frame%15===0)sfx(1050,220,.08,.014,'triangle')}
 if(beam&&frame%15===0)sfx(210,90,.16,.015,'triangle');
 for(let s of shots){s.x+=s.vx;s.y+=s.vy;
 for(let e of foes)if(e.hp>0&&(!e.big||e.t>=110)&&Math.abs(s.x-e.x)<e.r+3&&Math.abs(s.y-e.y)<(e.big?42:e.r+4)){e.hp-=s.damage;e.flash=3;s.y=-100;spark(s.x,e.y+e.r*.6,2,'#84ffff');break}}
 shots=shots.filter(s=>s.y>-25&&s.x>-5&&s.x<389);
 for(let e of foes){
 if(beam&&(!e.big||e.t>=110)&&e.y<p.y&&Math.abs(e.x-p.x)<e.r+(boost?14:7)){e.hp-=boost?4.25:1.93;e.flash=2;if(frame%2===0)spark(p.x,e.y+10,2,'#6fffff')}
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
 if(boss&&!winning){box(10,8,W-20,10,'#170927');box(12,10,(W-24)*boss.hp/boss.max,6,'#ff3f81');for(let k of [1,2])box(12+(W-24)*k/3,9,2,8,'#fff');label(area.boss,W-12,35,13,'#fff','right')}
 if(chain&&!winning){label(streak+' CHAIN',12,40,17,'#ffeb62','left');box(12,46,chain*.55,3,'#ffde53')}
 if(boost)label('HYPER',W-14,62,16,'#ffec56','right');
 if(frame<132||(frame>=arrival-150&&frame<arrival)){
   const warn=frame>=arrival-150;
   c.globalAlpha=Math.min(1,(warn?arrival-frame:132-frame)/26);
   box(0,219,W,101,'#001338cf');
   label(warn?'!! WARNING !!':'STAGE '+num(stage)+' / 10',192,243,16,warn?'#ff7998':'#89eaff');
   label(warn?area.boss:area.name,192,281,31);
   label(warn?'空中要塞 接近':area.kana,192,305,14,'#ffe768');
   c.globalAlpha=1;
 }
}
function loop(now){
 if(state==='play'){lag+=Math.min(90,now-stamp);stamp=now;while(lag>=1000/60&&state==='play'){tick();lag-=1000/60}if(state==='play')draw()}
 requestAnimationFrame(loop)
}
title();requestAnimationFrame(loop);
