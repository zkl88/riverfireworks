
// 无法使用 WebGL 2 时的 Canvas 兼容绘制，沿用同一套粒子和演出时间轴。
function makeCanvasRenderer(){
  const g=canvas.getContext('2d',{alpha:false}),cache=new Map();
  let bg;
  function color(c){
    let key=c.join();
    if(!cache.has(key))cache.set(key,'rgb('+c.map(x=>Math.round(x*255)).join(',')+')');
    return cache.get(key)
  }
  function render(now,data,mist){
    const w=canvas.width,h=canvas.height;
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.drawImage(bg,0,0);
    g.scale(w/W,h/H);g.globalCompositeOperation='lighter';
    for(let i=0;i<mist.length;i+=12){
      let [x,y,dx,dy,r,gg,b,op]=mist.subarray(i,i+8);
      let grad=g.createRadialGradient(x,y,0,x,y,dx);
      grad.addColorStop(0,'rgb('+[r,gg,b].map(z=>Math.floor(z*255)).join(',')+')');grad.addColorStop(1,'transparent');
      g.globalAlpha=clamp(op);g.fillStyle=grad;g.fillRect(x-dx,y-dx,dx*2,dx*2)
    }
    g.lineCap='round';
    for(let i=0;i<data.length;i+=16){
      let a=now-data[i+7],life=data[i+8],tail=data[i+9],size=data[i+10];
      if(a<0||a>life+tail)continue;
      let top=Math.min(life,a),kind=data[i+15];
      if(kind===4&&i%48!==0)continue;
      let c=color([data[i+12],data[i+13],data[i+14]]);
      g.strokeStyle=c;g.fillStyle=c;g.lineWidth=size*.82;
      g.globalAlpha=clamp((1-top/life)*1.65+.07)*(kind===3||kind===4?.51+.46*Math.sin(a*26+data[i+11]):.8);
      g.beginPath();
      let x,y;
      for(let j=0;j<=5;j++){
        let q=top-(top-Math.max(a-tail,0))*(1-j/5),d=data[i+6],f=(1-Math.exp(-q*d))/d,s=1/(1-data[i+4]*f*.00072);
        x=data[i]+(data[i+2]*f+3.4*q*q)*s;y=data[i+1]+(data[i+3]*f+.5*data[i+5]*q*q)*s;g.lineTo(x,y);
      }
      g.stroke();g.fillRect(x-size*.6,y-size*.6,size*1.2,size*1.2)
    }
    g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;
    let y0=Math.floor(bank*h);g.fillStyle='#061526';g.fillRect(0,y0,w,h-y0);g.globalAlpha=.62;
    for(let j=0;j<h-y0;j+=2){
      let p=j/(h-y0),a=j*42.15+now,dx=p*(Math.sin(a)+Math.sin(a*2.56))*11;
      g.drawImage(canvas,0,y0-3-j*(1.76+.46*Math.cos(a)),w,3,dx,y0+j,w,2)
    }
  }
  return {fit:img=>bg=img,render}
}

// 观演控制与北京时间。UTC 16:00 即次日北京时间零点，不依赖设备时区。
const target=Date.UTC(2026,11,31,16,0,0);
let stage='ambient',paused=false,played=false,seenMidnight=false,finalTen=false,initial=true;
let lastClock='',lastMove=performance.now(),last=lastMove,lastTap=-5,tipUntil=lastMove+8000,slide=0,resizePending=0;
let renderer,gl,round=0,forcedHidden=false;
const buttonPlay=$('#play'),btnPause=$('#pause'),btnMode=$('#mode'),btnFull=$('#full'),btnSound=$('#sound'),menu=$('#levels');
const glyphs={
  play:'<path fill="currentColor" d="M6 4.4v15.2l13-7.6z"/>',pause:'<path stroke-width="3.5" d="M8 5v14m8-14v14"/>',
  replay:'<path d="M4 9a8.6 8.6 0 1 1-.4 5.2M4 3.5V9h5.5"/>',
  touch:'<path d="M9 9a4 4 0 1 1 7-2M10.3 16V6.6a1.7 1.7 0 0 1 3.4 0v5l5.4 1.3q2 .6 1.6 3l-.9 4q-.4 1.6-2 1.6h-6q-1.1 0-2.2-1.2l-4.2-5a1.6 1.6 0 0 1 2.2-2.2z"/>',
  auto:'<path d="M3 12h18M12 3v18M5.5 5.5l13 13m-13 0 13-13" stroke-dasharray="5 8 5"/><circle cx="12" cy="12" r="2"/>',
  off:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  on:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10.4 10.4 0 0 1 0 14"/>',
  full:'<path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5"/>',
  small:'<path d="M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5"/>'
};
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+glyphs[id]+'</svg>'}
for(let i=0;i<20;i++){
  let n=i%2;
  $('#logo').innerHTML+='<g transform="rotate('+(i*18)+' 26 26)"><path d="M26 '+(n?12:7)+'V'+(n?19:21)+'"/><circle cx="26" cy="'+(n?8:3.3)+'" r="'+(n?.65:1)+'" fill="currentColor" stroke="none"/></g>'
}
$('#logo').innerHTML+='<path d="M26 21 27.3 24.7 31 26 27.3 27.3 26 31 24.7 27.3 21 26 24.7 24.7Z" fill="currentColor" stroke="none"/>';
function label(b,id,txt,key){b.innerHTML=icon(id);b.title=txt+' ('+key+')';b.setAttribute('aria-label',txt)}
function bar(){
  let show=stage==='show',manual=stage==='manual';
  $('#clock').hidden=show;$('#showing').hidden=!show;btnPause.hidden=!show;
  label(btnPause,paused?'play':'pause',paused?'继续':'暂停','空格');
  btnMode.innerHTML=icon(manual?'auto':'touch')+(manual?'自动表演':'手动发射');
  btnMode.setAttribute('aria-pressed',String(manual));
  buttonPlay.innerHTML=icon(played?'replay':'play')+(played?'重播全场':'试放全场');
  label(btnSound,audio.enabled?'on':'off',audio.enabled?'关闭音效':'开启音效','S');
  btnSound.setAttribute('aria-pressed',String(audio.enabled));
  label(btnFull,document.fullscreenElement?'small':'full',document.fullscreenElement?'退出全屏':'全屏','F');
  updateAct()
}
let timer;
function toast(text){
  let el=$('#toast');el.textContent=text;el.style.opacity='1';clearTimeout(timer);
  timer=setTimeout(()=>el.style.opacity='0',2200)
}
function wake(){forcedHidden=false;lastMove=performance.now();document.body.classList.remove('clear')}
function idle(ms){
  let quiet=ms-lastMove>(stage==='show'||document.fullscreenElement?3100:13000);
  let hide=finalTen||forcedHidden||(!paused&&menu.hidden&&quiet&&!document.activeElement.matches(':focus-visible'));
  document.body.classList.toggle('clear',hide);
  $('#hint').style.opacity=stage!=='show'&&ms<tipUntil?'1':'0';
}
function begin(mode,offset=0){
  close();
  stage=mode;t=offset;paused=false;lastTap=-5;slide=0;seq=0;round=0;
  clearScene();audio.mute(document.hidden);last=performance.now();
  if(mode==='show'){played=true;queue(score)}
  else if(mode==='ambient'){queue(ambient);queue(nextRound(),36)}
  tipUntil=last+(mode==='manual'?5500:0);
  bar();wake();poetry()
}
function nextRound(){
  round++;
  const flowers=['willow','brocade','peony','velvet','iris','frost','jade','snow','chrys','stars','bluegold'];
  return ambient.map(([s,x,y,r,k],i)=>{
    let type=i%6===0?'willow':flowers[(flowers.indexOf(k)+round*3)%flowers.length];
    return [s,round%2===1?1-x:x,y+Math.sin(i+round)*.023,r*(1+.061*Math.cos(i*4+round)),type]
  })
}
function cycle(){
  if(stage==='ambient'&&t>=36){
    t-=36;
    for(let j=7;j<used;j+=16)particles[j]-=36;
    for(let e of [...pending,...flights])e.at-=36;
    lastTap-=36;queue(nextRound(),36);
  }
  if(stage==='show'&&t>=DURATION){begin('ambient');toast('演出结束 · 可随时重播')}
}
function switchStage(){
  if(finalTen)return;
  if(stage==='manual'){begin('ambient');toast('自动表演')}
  else{begin('manual');toast('手动发射 · 轻点夜空')}
}
function play(){if(!finalTen)begin('show')}
function pause(){
  if(stage!=='show'||finalTen)return;
  paused=!paused;audio.mute(paused);last=performance.now();bar();wake()
}
function close(){menu.hidden=true;$('#quality').setAttribute('aria-expanded','false')}
function selectQuality(i){
  quality=i;let name=menu.children[i].textContent;
  $('#quality span').textContent=name;$('#quality').setAttribute('aria-label','画质 · '+name);
  [...menu.children].forEach((v,k)=>v.setAttribute('aria-pressed',String(i===k)));
  close();resize();wake();toast(name+'画质')
}
async function volume(){
  try{let on=await audio.toggle();audio.mute(paused);bar();toast(on?'烟花音效已开启':'已静音')}
  catch{toast('当前浏览器无法使用音效')}
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else toast('可在浏览器菜单选择全屏')
  }catch{toast('请用浏览器全屏功能')}
}
btnMode.onclick=switchStage;buttonPlay.onclick=play;btnPause.onclick=pause;btnSound.onclick=volume;btnFull.onclick=fullscreen;
$('#quality').onclick=()=>{menu.hidden=!menu.hidden;$('#quality').setAttribute('aria-expanded',String(!menu.hidden));wake()};
[...menu.children].forEach((v,i)=>v.onclick=()=>selectQuality(i));
document.addEventListener('fullscreenchange',()=>{bar();wake()});
document.addEventListener('pointermove',wake,{passive:true});
document.addEventListener('pointerdown',e=>{wake();if(!e.target.closest('.options'))close()});
document.addEventListener('focusin',wake);
document.addEventListener('click',e=>{if(e.detail>0)e.target.closest('button')?.blur()});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  let wasHidden=document.body.classList.contains('clear');wake();
  if(e.code==='Escape')close();
  let actions={KeyR:play,KeyS:volume,KeyF:fullscreen,KeyQ:()=>selectQuality((quality+1)%3),KeyM:switchStage,KeyH:()=>{close();document.activeElement.blur();forcedHidden=!wasHidden}};
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();stage==='show'?pause():play()}
  else if(actions[e.code]){e.preventDefault();actions[e.code]()}
});
function tap(e){
  if(e.button!==0||finalTen||t-lastTap<.15)return;
  if(paused){toast('继续演出后可发射烟花');return}
  let u=e.clientX/innerWidth,v=e.clientY/innerHeight;
  if(v>bank-.023){toast('请点在江面上方的夜空');return}
  let lead=.5+(bank-v)*.99;
  let types=['willow','peony','frost','jade','chrys','iris','brocade','velvet','stars'];
  let k=types[slide++%types.length];
  let r=clamp((bank-v)*H*.57,81,191);
  let a=schedule(t+lead,u,v,r,k,lead);
  a.x=u*W;a.y=v*H;
  lastTap=t;tipUntil=0
}
function digits(n){return String(Math.floor(n)).padStart(2,'0')}
function minutes(sec){return digits(sec/60)+':'+digits(sec%60)}
function updateAct(){
  if(stage!=='show')return;
  let [,i,title]=acts.filter(a=>t>=a[0]).at(-1);
  let val='<i>'+i+'</i>'+title;
  if($('#act').innerHTML!==val)$('#act').innerHTML=val;
  $('#track i').style.transform='scaleX('+clamp(t/DURATION)+')';
  let label=minutes(t)+' / '+minutes(DURATION);
  if($('#duration').textContent!==label)$('#duration').textContent=label
}
let verseId='';
function words(main,caption,number=false){
  if(main+caption===verseId)return;
  verseId=main+caption;
  let box=$('#poem');
  box.classList.toggle('visible',!!main);
  box.classList.toggle('number',number);
  if(main){$('#big').textContent=main;$('#wish').textContent=caption}
}
function poetry(){
  if(finalTen)return;
  if(stage==='show'&&t<3.92)words('2027','新年快乐');
  else if(stage==='show'&&t>122.24)words('2027','愿你岁岁欢喜');
  else words('','')
}
function timeCheck(){
  let wall=Date.now(),left=target-wall;
  if(!seenMidnight&&left<=0){
    let go=!initial||left>-DURATION*1000;
    seenMidnight=true;finalTen=false;
    if(go){begin('show');lastMove=-20000}
  }
  initial=false;
  if(!seenMidnight&&left>0&&left<=10000){
    if(!finalTen){finalTen=true;close();begin('manual');audio.mute(true);$('#toast').style.opacity='0'}
    words(String(Math.ceil(left/1000)),'跨年倒计时',true)
  }else if(finalTen&&left>10000){finalTen=false;begin('ambient')}
  let before=left>0,sec=before?Math.ceil(left/1000):Math.floor((wall/1000+28800)%86400);
  let key=before+'-'+sec;
  if(key===lastClock)return;
  lastClock=key;
  $('#clockLabel').textContent=before?'距 2027 年':'新年快乐';
  let days=Math.floor(sec/86400);
  $('#count').innerHTML=(days?days+'<small>天</small>':'')+digits(sec/3600%24)+'<b>:</b>'+digits(sec/60%60)+'<b>:</b>'+digits(sec%60);
}
function resize(){
  let w=innerWidth,h=innerHeight;
  if(!w||!h)return;
  let prevW=W,prevBank=bank;
  portrait=w/h<.92;
  W=H*w/h;bank=portrait?.692:.722;
  let q=levels[quality],d=Math.min(q.dpr,devicePixelRatio||1,Math.sqrt(q.pixels/(w*h)));
  if(!gl)d=Math.min(d,Math.sqrt(980000/(w*h)));
  canvas.width=Math.max(8,Math.round(w*d));canvas.height=Math.max(8,Math.round(h*d));
  needsPaint=true;
  renderer.fit(landscape(canvas.width,canvas.height));
  if(W!==prevW||prevBank!==bank){
    let scale=W/prevW,ratio=Math.min(1,W/1080)/Math.min(1,prevW/1080);
    for(let e of [...pending,...flights]){
      e.x*=scale;e.radius*=ratio;
      if(e.launch){e.launch.start*=scale;e.launch.dx*=scale}
    }
    for(let i=0;i<used;i+=16){particles[i]*=scale;particles[i+2]*=scale}
  }
}
function initGraphics(){
  gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  try{
    if(!gl)throw Error('WebGL 2 unavailable');
    renderer=makeRenderer(gl);resize();
  }catch(err){
    console.warn('Canvas 2D',err.message);
    let other=canvas.cloneNode();canvas.replaceWith(other);canvas=other;gl=null;renderer=makeCanvasRenderer();resize()
  }
  canvas.addEventListener('pointerdown',tap);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('正在恢复图形显示')});
  canvas.addEventListener('webglcontextrestored',()=>{renderer=makeRenderer(gl);resize()})
}
let previousDraw=-100,needsPaint=true;
function frame(ms){
  let interval=quality===0||(!used&&stage==='manual')?1000/30:quality===1?1000/60:1000/120;
  if(ms-previousDraw<interval-.95){requestAnimationFrame(frame);return}
  previousDraw=ms;
  if(resizePending&&ms>=resizePending){resizePending=0;resize()}
  let delta=Math.max(0,Math.min((ms-last)*.001,.18));last=ms;
  if(!paused&&!finalTen&&!document.hidden)t+=delta;
  timeCheck();cycle();physics();poetry();updateAct();idle(ms);
  if(!paused||needsPaint)renderer.render(t,particles.subarray(0,used),smoke.subarray(0,mistCount));
  needsPaint=false;
  requestAnimationFrame(frame)
}
window.addEventListener('resize',()=>resizePending=performance.now()+95);
document.addEventListener('visibilitychange',()=>{
  last=performance.now();timeCheck();audio.mute(paused||document.hidden||finalTen)
});
initGraphics();begin('ambient',2.46);tipUntil=performance.now()+8000;timeCheck();
setInterval(timeCheck,200);
requestAnimationFrame(frame);
})();
</script>
</body>
</html>
