
// 花火图谱。金柳、牡丹、菊花和星雨有各自的分层、余烬和闪烁。
const tones={
  gold:[1,.514,.106],honey:[1,.668,.239],amber:[1,.317,.058],champagne:[1,.796,.472],
  pearl:[.85,.915,1],ice:[.218,.573,1],aqua:[.118,.88,.895],jade:[.106,.945,.618],
  rose:[1,.101,.246],red:[1,.049,.062],apricot:[1,.304,.159],lilac:[.515,.273,1],pink:[1,.32,.582]
};
const palette={
  willow:['gold','honey','champagne'],brocade:['honey','amber','pearl'],
  peony:['rose','red','honey'],velvet:['pink','rose','ice'],iris:['lilac','ice','champagne'],
  frost:['ice','pearl','honey'],jade:['jade','aqua','gold'],snow:['pearl','ice','champagne'],
  chrys:['apricot','honey','pearl'],stars:['champagne','gold','pearl'],bluegold:['ice','gold','honey'],
  fountain:['gold','amber','champagne']
};
let particles=new Float32Array(16*26000),used=0,smoke=new Float32Array(12*900),mistCount=0;
let t=0,flights=[],pending=[],seq=0;
function particle(x,y,vx,vy,vz,g,d,birth,life,tail,size,seed,c,type){
  if(used>=particles.length)return;
  const j=used;
  particles[j]=x;particles[j+1]=y;particles[j+2]=vx;particles[j+3]=vy;
  particles[j+4]=vz;particles[j+5]=g;particles[j+6]=d;particles[j+7]=birth;
  particles[j+8]=life;particles[j+9]=tail;particles[j+10]=size;particles[j+11]=seed;
  particles[j+12]=c[0];particles[j+13]=c[1];particles[j+14]=c[2];particles[j+15]=type;
  used+=16
}
function veil(x,y,w,h,c,alpha,puff=0,seed=0,age=0){
  if(mistCount>=smoke.length||alpha<.00012)return;
  smoke.set([x,y,w,h,...c,alpha,puff,seed,age,0],mistCount);mistCount+=12
}
function rocket(event){
  let {x,y,at,radius,lead,seed}=event,r=seeded(seed+718),life=lead;
  let ground=H*bank-11;
  let start=clamp(x+(W*.5-x)*.14+(r()-.5)*W*.065,0,W);
  if(event.type==='fountain')start=event.base*W;
  let gravity=182,drag=.28;
  let total=(1-Math.exp(-drag*life))/drag;
  let dx=(x-start-3.4*life**2)/total,dy=(y-ground-.5*gravity*life*life)/total;
  let when=at-life,sz=clamp(radius/185,.68,1.15);
  particle(start,ground,dx,dy,0,gravity,drag,when,life,.54,2.3*sz,r()*900,tones.champagne,5);
  for(let i=0;i<Math.round(76*life*levels[quality].detail);i++){
    let a=r()*life,b=(1-Math.exp(-drag*a))/drag;
    let px=start+dx*b+3.4*a*a,py=ground+dy*b+.5*gravity*a*a;
    particle(px+(r()-.5)*2.2,py,(r()-.5)*15,(r()-.38)*20,0,70,2.1,when+a,.23+r()*.78,.08,.58+r()*.87,r()*2000,r()>.34?tones.gold:tones.amber,4)
  }
  event.launch={start,ground,dx,dy,gravity,drag};
  if(t-when<.19)audio.rise(start/W,life);
}
function burst(event){
  const {x,y,radius:R,at,type,seed}=event,r=seeded(seed);
  const colors=palette[type].map(c=>tones[c]);
  const density=levels[quality].detail;
  const size=clamp(Math.sqrt(R/173),.69,1.28);
  const mobile=clamp(W/1030,.64,1);
  let main=colors[0],inner=colors[1],spark=colors[2];
  if(t-at<.21)audio.boom(x/W,size,type==='willow'||type==='stars');
  // 等面积球面取样，透视缩短指向视线的轨迹。
  function sphere(n,rad,kind,c1,c2=c1,delay=0,spread=.08,age=1){
    n=Math.ceil(n*density*(.74+.26*size));
    const angle=r()*TAU;
    for(let i=0;i<n;i++){
      const dir=angle+i*2.39996323+(r()-.5)*.115,z=(i+r())/n*2-1,b=Math.sqrt(1-z*z);
      let speed=rad*(1-spread*r()),drag=1.54+r()*.37,gravity=32+r()*13;
      let life=1.65+r()*.64,tail=.55+r()*.18,thickness=1.12+r()*.90;
      if(kind===0){drag=1.29+r()*.34;life=2.53+r()*1.38;gravity=37+r()*14;tail=1.19+r()*.98;thickness=1.17+r()*1.25}
      if(kind===2){drag=1.93+r()*.26;life=1.42+r()*.95;tail=.22+r()*.36;thickness=1.56+r()*1.32;gravity=27+r()*10}
      if(kind===3){drag=1.85+r()*.77;life=1.97+r()*1.22;tail=.06+r()*.14;thickness=1.35+r()*2.05}
      if(kind===4){drag=2+r()*1.8;life=.34+r()*.74;tail=.12+r()*.18;thickness=.9+r()*.79}
      let length=speed*drag*1.047;
      let vx=Math.cos(dir)*b*length,vy=Math.sin(dir)*b*length-(kind===0?rad*.12:rad*.055),vz=z*length;
      let birth=at+delay+r()*.038;
      let c=r()>.3?c1:c2;
      life*=age;gravity*=mobile;
      particle(x,y,vx,vy,vz,gravity,drag,birth,life,tail,thickness*size,r()*2048,c,kind);
      if(kind<2){
        let count=kind===0?Math.floor((6+7*r())*density):Math.floor((2+r()*3)*density);
        for(let j=0;j<count;j++){
          let a=(.075+r()*.84)*life,travel=(1-Math.exp(-drag*a))/drag,scale=1/(1-vz*travel*.00072);
          let xx=x+(vx*travel+3.4*a*a)*scale,yy=y+(vy*travel+.5*gravity*a*a)*scale;
          let vx2=vx*Math.exp(-drag*a)*.17+(r()-.5)*10,vy2=vy*Math.exp(-drag*a)*.21+gravity*a*.44+(r()-.5)*10;
          particle(xx,yy,vx2,vy2,0,gravity+12,1.6,birth+a,(.18+r()*(kind===0?.92:.65))*age,.088+r()*.19,(.69+r()*1.13)*size,r()*2048,r()>.4?c:tones.gold,4)
        }
      }
    }
  }
  if(type==='fountain'){
    for(let i=0;i<35*density;i++){
      let d=(r()-.5)*1.26+(x/W-.5)*.78,vel=R*(1.53+r()*1.88);
      particle(x,y,Math.sin(d)*vel,-Math.cos(d)*vel,(r()-.5)*135,151,1.32,at+r()*.051,.69+r()*.61,.56,1.06+r()*.88,r()*2345,r()>.2?main:spark,1);
    }
  }else if(type==='willow'||type==='brocade'){
    sphere(type==='willow'?158:131,R,0,main,inner,0,.166);
    sphere(66,R*.69,0,inner,main,.065,.14,.85);
    sphere(78,R*.47,3,spark,inner,.22,.45,.93);
    sphere(47,R*.24,1,inner,spark,.09,.28,.83);
  }else if(type==='peony'||type==='velvet'||type==='iris'){
    sphere(239,R,2,main,inner,0,.108);
    sphere(104,R*.76,2,inner,main,.12,.09,.89);
    sphere(90,R*.49,1,spark,spark,.19,.09,.79);
    sphere(102,R*.97,3,main,inner,.06,.53,.78);
  }else if(type==='stars'){
    sphere(60,R*.89,1,main,inner,0,.19,.72);
    sphere(284,R,3,spark,main,.15,.47,1.12);
    sphere(66,R*.43,3,main,inner,.45,.28,.93);
  }else{
    sphere(145,R,1,main,inner,0,.084);
    sphere(96,R*.68,1,inner,main,.08,.16,.86);
    sphere(55,R*.39,2,spark,spark,.21,.16,.91);
    sphere(74,R,3,main,spark,.04,.13,.84);
  }
  sphere(type==='fountain'?15:82,R*.32,4,tones.gold,tones.champagne,0,.73);
  event.smoke=Array.from({length:quality===0?5:9},()=>[r()-.5,r()-.5,.18+r()*.54,r(),r()]);
  flights.push(event)
}
function schedule(at,u,v,rad,type,lead,base,seed){
  let size=view();
  // 竖屏同时收窄阵列和单朵花的尺寸，给触摸留下足够空间。
  if(portrait){v=.37+(v-.34)*.84;u=.5+(u-.5)*.95}
  let a=lead??(.65+(bank-v)*1.54);
  let event={at,x:u*W,y:v*H,radius:rad*size*(type==="fountain"?1:1.075),type,lead:a,seed:seed??(++seq*6547+27),base};
  pending.push(event);return event
}
function clearScene(){flights=[];pending=[];used=0;mistCount=0}
function physics(){
  let p=0;
  for(let i=0;i<used;i+=16){
    if(t-particles[i+7]>particles[i+8]+particles[i+9])continue;
    if(p!==i)particles.copyWithin(p,i,i+16);p+=16
  }
  used=p;mistCount=0;
  let carry=[];
  for(let e of pending){
    if(!e.launch&&e.lead>0&&t>=e.at-e.lead)rocket(e);
    if(t>=e.at){burst(e);continue}
    if(e.launch){
      let l=e.launch,a=t-e.at+e.lead,b=(1-Math.exp(-l.drag*a))/l.drag;
      let xx=l.start+l.dx*b+3.4*a*a,yy=l.ground+l.dy*b+.5*l.gravity*a*a;
      veil(xx,yy,19,24,tones.gold,.048);veil(xx,yy,4.5,6,tones.champagne,.48);
      veil(l.start,l.ground,45,22,tones.amber,.14*Math.exp(-a*4))
    }
    carry.push(e)
  }
  pending=carry;
  flights=flights.filter(e=>t-e.at<7.8);
  for(let e of flights){
    let a=t-e.at,R=e.radius,x=e.x,y=e.y;
    const c=tones[palette[e.type][0]],flash=Math.exp(-a*8),after=Math.exp(-a*1.55);
    if(e.type==='fountain'){
      veil(x,y,R*.49,R*.4,tones.honey,flash*.12);
      continue
    }
    let core=R*(.035+Math.min(a,.4)*.17);
    veil(x,y,core,core,tones.pearl,flash*1.6);
    veil(x,y,R*.29,R*.29,tones.champagne,flash*.45);
    veil(x,y,R*1.84,R*1.66,c,.043*flash+.051*after);
    veil(x,H*bank-103,R*2.64,R*1.39,c,.052*flash+.055*after);
    let lit=after*.042;
    for(let other of flights){
      let dt=t-other.at;
      if(other===e||dt>2.1)continue;
      lit+=.063*Math.exp(-dt*3.7-Math.hypot(x-other.x,y-other.y)/320)
    }
    let alpha=(.013+Math.min(lit,.138))*(1-Math.exp(-a*6))*(1-a/7.8);
    let tint=[.55+c[0]*.64,.6+c[1]*.56,.68+c[2]*.49];
    for(let [dx,dy,s,f,k] of e.smoke){
      let span=R*(.2+Math.min(a,2)*.57);
      let w=R*(s*.58+.14*a);
      veil(x+dx*span+8*a,y+dy*span-a*(3+5*f),w,w*(.69+k*.46),tint,alpha,1,k,a)
    }
  }
}

// 全部声音来自运行时生成的噪声、滤波、包络和回声。只有按下声音键才创建音频设备。
const audio=(()=>{
  let context,master,noise,rumble,on=false;
  function init(){
    context=new (window.AudioContext||window.webkitAudioContext)();
    const c=context,limiter=c.createDynamicsCompressor();
    limiter.threshold.value=-15;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.3;
    master=c.createGain();master.gain.value=0;master.connect(limiter).connect(c.destination);
    const buffer=c.createBuffer(1,Math.round(c.sampleRate*4),c.sampleRate);
    const data=buffer.getChannelData(0),r=seeded(55213);
    for(let i=0;i<data.length;i++)data[i]=r()*2-1;
    noise=buffer;
    let fx=c.createBuffer(1,Math.round(c.sampleRate*3.3),c.sampleRate);
    let a=fx.getChannelData(0),slow=0,thump=0;
    for(let i=0;i<a.length;i++){
      let s=i/c.sampleRate;
      slow+=(r()*2-1-slow)*.095;thump+=(slow-thump)*.034;
      let b=Math.sin(TAU*(32*s+6.7*(1-Math.exp(-s*10))));
      a[i]=(b*.34*Math.exp(-6.7*s)+(data[i]*.35+slow*.55)*Math.exp(-21*s)+thump*2.75*Math.exp(-2*s))*(1-Math.exp(-1100*s))
    }
    rumble=fx;
  }
  function sample(buf,when,side,level,rate,duration,frequency,endFreq,attack){
    let c=context,source=c.createBufferSource(),g=c.createGain(),pan=c.createStereoPanner();
    source.buffer=buf;source.playbackRate.value=rate;pan.pan.value=clamp((side-.5)*1.36,-.9,.9);
    let start=c.currentTime+when;
    if(frequency){
      let f=c.createBiquadFilter();f.type='bandpass';f.Q.value=.9;
      f.frequency.setValueAtTime(frequency,start);f.frequency.exponentialRampToValueAtTime(endFreq,start+duration);
      source.connect(f).connect(g)
    }else source.connect(g);
    g.gain.setValueAtTime(.00001,start);g.gain.linearRampToValueAtTime(level,start+attack);
    g.gain.exponentialRampToValueAtTime(.00001,start+duration);
    g.connect(pan).connect(master);
    source.start(start,buf===noise?Math.random()*.5:0);source.stop(start+duration+.05);
  }
  return{
    get enabled(){return on},
    async toggle(){
      if(!context)init();
      if(context.state!=='running')await context.resume();
      on=!on;this.mute(false);return on
    },
    mute(value){if(context)master.gain.setTargetAtTime(value||!on?0:.52,context.currentTime,.032)},
    rise(x,len){
      if(!on)return;
      sample(noise,.05,x,.65,.92,.93,270,70,.015);
      sample(noise,.04,x,.092,.97,len+.18,2600,510,.17*len)
    },
    boom(x,size,crackle){
      if(!on)return;
      let d=.14+.12*Math.random(),rate=(.9+Math.random()*.33)/size;
      sample(rumble,d,x,.95*size,rate,3.15,0,0,.003);
      sample(noise,d,x,.41,.96,.47,1900,630,.004);
      for(let i=0;i<3;i++)sample(rumble,d+.29+i*.34+Math.random()*.14,1-x,.24/(1+i),rate*.8,2.5,0,0,.055);
      for(let i=0;i<(crackle?23:7);i++){
        let p=Math.random();
        sample(noise,d+.26+p*(crackle?2.22:.78),x+Math.random()*.25-.125,.038+Math.random()*.093,1,.11+Math.random()*.15,3700,900,.002)
      }
    }
  }
})();

// 每条谱面记录为 [绽放秒数, 横向位置, 高度, 半径, 花型, 可选升空时间, 可选发射位置]。
const DURATION=127;
const acts=[[0,'序章','江月初升'],[25,'二幕','花潮渐起'],[56,'三幕','星河交响'],[93,'终幕','万缕流金']];
const ambient=[
  [1.32,.444,.268,224,'willow'],[1.71,.703,.332,155,'peony'],[2.03,.225,.427,125,'frost'],
  [3.37,.56,.47,95,'stars'],[5.87,.77,.358,145,'brocade'],[6.44,.31,.292,206,'iris'],
  [7.27,.52,.416,108,'jade'],[9.57,.46,.267,197,'bluegold'],[10.34,.658,.424,118,'chrys'],
  [12.59,.23,.36,150,'peony'],[12.92,.715,.304,200,'willow'],[14.27,.42,.445,96,'stars'],
  [16.43,.476,.274,204,'chrys'],[17.02,.264,.41,116,'jade'],[17.61,.735,.36,127,'frost'],
  [20.54,.586,.314,188,'velvet'],[21.21,.36,.367,143,'snow'],[22.59,.738,.433,101,'brocade'],
  [24.63,.47,.256,213,'willow'],[25.19,.266,.405,118,'chrys'],[26.03,.72,.368,144,'iris'],
  [28.53,.348,.32,170,'jade'],[29.13,.626,.3,162,'bluegold'],[30.21,.495,.463,86,'stars'],
  [32.65,.548,.277,208,'brocade'],[33.32,.277,.416,122,'peony'],[34.13,.777,.406,114,'snow']
];
function choreography(){
  const score=[],add=(...cue)=>score.push(cue);
  function pair(sec,u,v,r,type,lag=0){add(sec,u,v,r,type);add(sec+lag,1-u,v,r,type)}
  function fan(sec,n,width,r,step=.103){
    for(let i=0;i<n;i++){
      let k=i/(n-1)*2-1;
      add(sec+Math.abs(k)*step*(n-1)/2,.5+width*k,.503+.087*k*k,r,'fountain',.68,.5+k*width*.49)
    }
  }
  // 序章 · 间隔较长，给余烬留白
  pair(0,.224,.333,159,'brocade',0);pair(1.44,.334,.485,88,'stars',.17);
  add(4.85,.503,.272,230,'willow');
  add(8.57,.697,.35,144,'snow');add(9.42,.351,.37,132,'bluegold');
  add(12.97,.475,.265,215,'peony');add(14.24,.65,.447,97,'stars');
  pair(17.83,.272,.364,146,'jade',.61);add(20.31,.526,.273,196,'brocade');
  pair(22.59,.333,.486,81,'snow',.31);fan(24.72,7,.33,52,.15);
  // 花潮 · 对称问答与掠过江面的扇形扇火
  add(25.43,.505,.304,218,'chrys');pair(27.37,.243,.364,134,'peony',.39);
  add(29.76,.44,.283,201,'iris');add(30.46,.652,.388,128,'frost');
  for(let i=0;i<5;i++)add(32.56+i*.49,.209+.145*i,.432-Math.sin(Math.PI*i/4)*.146,103+i*10,['jade','frost','velvet','peony','brocade'][i]);
  add(36.72,.485,.266,210,'willow');pair(37.16,.237,.457,104,'stars',.28);
  fan(40.61,7,.37,68);pair(41.42,.315,.305,169,'bluegold',.37);
  add(43.82,.5,.395,148,'peony');pair(46.06,.26,.36,139,'chrys',.14);
  add(47.01,.519,.258,204,'velvet');pair(48.52,.36,.475,85,'snow');
  for(let j=0;j<4;j++)add(51.1+j*.57,.76-.168*j,.4-.043*j,120+j*12,['frost','iris','jade','brocade'][j]);
  fan(54.68,9,.41,65,.12);
  // 星河 · 内外两圈交错延时展开
  pair(56.13,.28,.377,144,'peony',.09);add(56.56,.5,.237,192,'willow');
  pair(58.75,.383,.466,96,'stars',.35);
  pair(61.41,.341,.298,182,'jade',.54);add(62.83,.507,.424,131,'frost');
  pair(65.2,.222,.437,112,'iris',.3);add(65.74,.518,.273,232,'bluegold');
  pair(67.54,.37,.38,119,'snow',.19);
  for(let i=0;i<7;i++)add(70.02+i*.31,.167+i*.111,.468-.152*Math.sin(i*.524),96+i*3,i%2?'velvet':'chrys');
  add(73.18,.491,.25,207,'willow');pair(74.49,.241,.367,127,'stars');
  fan(77.16,7,.39,88);pair(78.12,.327,.334,154,'peony',.34);
  add(79.18,.548,.257,202,'iris');pair(80.4,.23,.462,87,'frost');
  pair(83.24,.3,.27,166,'brocade',.19);add(84.1,.49,.375,145,'peony');
  fan(86.31,9,.394,65);add(86.82,.507,.258,218,'snow');pair(87.55,.267,.377,125,'jade',.33);
  add(89.15,.424,.427,104,'stars');add(90.51,.625,.34,139,'stars');
  // 最后一幕，用金色垂柳从江心铺向两岸，再停下来等余辉落尽
  add(93.25,.5,.237,219,'willow');pair(94.41,.27,.448,103,'chrys',.21);
  pair(97.25,.325,.301,173,'brocade',.61);
  fan(99.76,7,.35,72);add(100.46,.507,.285,212,'willow');
  pair(101.32,.213,.399,129,'stars',.05);
  for(let i=0;i<3;i++)pair(104.36+i*.53,.18+i*.103,.401-.057*i,109+18*i,i%2?'stars':'brocade',.12);
  add(106.59,.496,.227,190,'willow');
  fan(108.9,9,.435,83);pair(109.87,.291,.293,166,'willow',.16);
  add(110.74,.493,.329,164,'stars');
  pair(112.84,.365,.381,136,'brocade',.54);
  fan(114.62,11,.423,88,.093);
  pair(115.35,.184,.423,119,'stars');pair(115.86,.319,.305,168,'willow');
  add(116.43,.502,.213,197,'brocade');
  pair(117.58,.217,.345,144,'brocade');pair(117.92,.69,.434,104,'stars');
  add(118.24,.5,.272,236,'willow');fan(118.78,9,.38,66,.08);
  return score
}
const score=choreography();
function queue(list,offset=0){
  for(let [s,x,y,r,k,lead,base] of list)schedule(s+offset,x,y,r,k,s===0?0:lead,base)
}
