
// 岸线 · 以屏幕高度 1000 为统一单位。远山、树线、村落和小塔由固定种子绘制。
function makeCanvas(w,h){
  let c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function landscape(w,h){
  let result=makeCanvas(w,h), g=result.getContext('2d',{alpha:false});
  let r=seeded(20270101),B=H*bank,scale=Math.min(1,W/1270),height=portrait?.75:1;
  g.scale(w/W,h/H);
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  function path(pts,color){
    g.fillStyle=color;g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fill();
  }
  function glow(x,y,dx,dy,color){
    g.save();g.translate(x,y);g.scale(dx,dy);let a=g.createRadialGradient(0,0,0,0,0,1);
    a.addColorStop(0,color);a.addColorStop(1,'transparent');rect(-1,-1,2,2,a);g.restore();
  }
  function light(x,y,s,cool=false,heat=1){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=heat;
    glow(x,y,s*11,s*8,cool?'#7299cf33':'#ff873938');
    glow(x,y,s*4,s*3,cool?'#98c7ff66':'#ff8b3f80');
    rect(x-s*.7,y-s*.6,1.4*s,1.1*s,cool?'#cceaff':'#ffe4ab');g.restore()
  }
  let sky=g.createLinearGradient(0,0,0,B);
  for(let [t,col] of [[0,'#010515'],[.4,'#071630'],[.7,'#112d50'],[.89,'#36577b'],[1,'#af8890']])sky.addColorStop(t,col);
  rect(0,0,W,H,sky);g.globalCompositeOperation='lighter';
  glow(W*.33,B*.84,W*.6,B*.7,'#23458156');glow(W*.73,B*.92,W*.5,B*.46,'#6e354441');
  // 薄云的八度噪声
  let mist=makeCanvas(Math.round(W*.38),Math.round(B*.38)),ctx=mist.getContext('2d');
  for(let i=0;i<7;i++){
    const c=makeCanvas((4<<i)+2,(8<<i)+2),q=c.getContext('2d'),data=q.createImageData(c.width,c.height);
    for(let k=0;k<data.data.length;k+=4){let v=r()*255;data.data.set([v,v,v,255],k)}
    q.putImageData(data,0,0);ctx.globalAlpha=i===0?1:.39*Math.pow(.72,i-1);ctx.drawImage(c,0,0,mist.width,mist.height)
  }
  let pic=ctx.getImageData(0,0,mist.width,mist.height);
  for(let i=0;i<pic.data.length;i+=4){
    let p=i/4,x=p%mist.width/mist.width,y=Math.floor(p/mist.width)/mist.height;
    let v=clamp((pic.data[i]-104)/130)*(.1+.9*y*y)*(.7+.3*Math.cos(x*10+y*13));
    pic.data.set([v*33,v*36,v*52,255],i)
  }
  ctx.putImageData(pic,0,0);g.drawImage(mist,0,0,W,B);
  for(let i=0;i<W*.78;i++){
    let x=r()*W,y=r()*B*.91,s=.38+Math.pow(r(),6)*1.35;
    g.globalAlpha=(.24+.7*r())*(1-y/B)**.75;
    if(s>1.33)glow(x,y,4,4,'#8ccfff5d');
    rect(x,y,s,s,r()>.25?'#a9c9f1':'#ffcf96');
    if(s>1.6){rect(x-2,y+.45,5.5,.4,'#cbe8f580');rect(x+.45,y-2,.4,5.5,'#d9f6ff7a')}
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  const ridges=[
    [134,118,129,105,101,76,109,130,143,112,100,91,75,91,118,109,111,138,128,119,160,151],
    [130,143,121,103,118,93,70,76,59,72,83,96,78,75,62,86,103,100,111,124,135,144],
    [92,81,91,80,61,56,67,69,55,47,33,41,56,65,74,57,54,67,74,67,92,97],
    [86,73,58,57,50,38,30,23,22,28,20,16,13,12,18,24,34,40,35,45,61,68],
    [39,31,26,18,12,7,3,2,2,2,3,3,4,6,11,19,25,31,37,28,27,29]
  ];
  let shore;
  for(let i=0;i<ridges.length;i++){
    let a=ridges[i],pts=[[0,B+2]],profile=[];
    let noise=Array.from({length:7},(_,j)=>Array.from({length:(42<<j)+2},()=>r()-.5));
    for(let k=0;k<=w;k++){
      let x=k/w,z=x*(a.length-1),m=Math.min(a.length-2,Math.floor(z)),d=a[m]+(a[m+1]-a[m])*(z-m);
      for(let j=0;j<7;j++){let v=x*(42<<j),n=Math.floor(v);
        d+=(noise[j][n]+(noise[j][n+1]-noise[j][n])*(v-n))*(i===4?6:21)*Math.pow(.54,j)
      }
      let y=B-Math.max(1,d*height);
      profile.push(y);pts.push([x*W,y])
    }
    pts.push([W,B+2]);let c=g.createLinearGradient(0,B-115,0,B);
    c.addColorStop(0,['#2e4766','#1a3555','#0c2440','#071b31','#020c19'][i]);c.addColorStop(1,['#6d6b80','#44526d','#2a405d','#112942','#041224'][i]);
    path(pts,c);
    if(i>=3){
      for(let k=0;k<W*(i===4?1.25:.74);k++){
        let x=r()*W,y=profile[Math.floor(x/W*w)]+1,s=(1+Math.pow(r(),3)*6)*height*(i===4?1.35:.75);
        if(y>B-6)continue;
        path([[x-s*.38,y+2],[x-.18*s,y-s*.6],[x,y-s],[x+s*.47,y+2]],c)
      }
    }
    shore=profile;
  }
  const landY=x=>shore[clamp(Math.floor(x*w/W),0,w)];
  // 右岸宝塔，暖檐与屋脊
  let tx=W*.852,ty=landY(tx)+4;
  g.save();g.translate(tx,ty);g.scale(.87*height,.87*height);
  const ink='#030c18';
  path([[-15,4],[-13,-11],[13,-11],[16,5]],ink);
  for(let k=0;k<5;k++){
    let y=-11-k*9,b=10-1.24*k;
    rect(-b,y,b*2,10,ink);
    for(let j=-2;j<=2;j++){
      rect(j*b*.36-.67,y+2,1.18,3.8,j%2?'#ffce77':'#ae5729');
      if(j%2)glow(j*b*.36,y+4,7,5,'#f18e3345')
    }
    let c=b*1.7;
    path([[-c-1,y-4],[-c+2,y-2],[-b+2,y-4],[0,y-9],[b-2,y-4],[c-2,y-2],[c+1,y-4],[c-1,y],[0,y+1.6],[-c+1,y]],ink);
    path([[-c,y-2],[-c+2,y-.8],[0,y+.5],[c-2,y-.8],[c,y-2],[c-1,y],[0,y+1.3],[-c+1,y]],'#f1a557');
    for(let j of [-1,1])light(j*(c-2),y,.86)
  }
  path([[-1.6,-55],[0,-67],[1.6,-55]],ink);light(0,-64,.92);g.restore();
  rect(0,B-2,W,H-B+2,'#040e1b');
  for(let [u,spread,n] of [[.026,.06,18],[.126,.045,35],[.226,.028,14],[.339,.03,8],[.469,.024,7],[.603,.047,11],[.703,.03,14],[.812,.04,28],[.902,.047,28],[.992,.026,14]]){
    for(let j=0;j<n*(.46+.54*scale);j++){
      let x=(u+(r()+r()-1)*spread*1.6)*W,y=B-2-r()**2*5;
      if(r()>.58)y=Math.min(y,landY(x)+r()*6);
      let s=(.57+r()**2*1.64)*(.6+.4*height);
      rect(x-s*2,y-s*1.6,4*s,s*2.8,ink);
      light(x,y,s,r()>.84,.38+.6*r());
      if(r()>.74)light(x+3*s,y,s*.7,false,.75);
    }
  }
  g.globalCompositeOperation='lighter';
  glow(.12*W,B-6,W*.1,19,'#ea904425');glow(.85*W,B-10,W*.09,29,'#d9753c21');
  g.globalCompositeOperation='source-over';
  return result;
}

// 以秒计时的解析运动方程。每颗星具有独立的初速、纵深、阻力、重力、寿命和拖尾长度。
const starVertex=`#version 300 es
precision highp float;
layout(location=0) in vec4 motion;
layout(location=1) in vec4 physics;
layout(location=2) in vec4 form;
layout(location=3) in vec4 paint;
uniform vec2 world;
uniform float now;
uniform float pix;
uniform bool heads;
uniform float sections;
out vec4 shade;
out vec2 v;
out float phase;
flat out float kind;
flat out float seed;
vec2 fly(float t){
  float reach=(1.-exp(-physics.z*t))/physics.z;
  vec2 d=motion.zw*reach+vec2(3.4,physics.y*.5)*t*t;
  float z=1./max(.55,1.-physics.x*reach*.00072);
  if(kind>4.5)d.x+=.77*sin(t*31.+seed)*sin(3.14159*t/form.x);
  return motion.xy+d*z;
}
void main(){
  float a=now-physics.w;
  kind=paint.w; seed=form.w;
  float ttl=form.x,tail=form.y;
  if(a<0.||a>ttl+(heads?0.:tail)){gl_Position=vec4(-3.,-3.,0.,1.);return;}
  float m=min(a,ttl);
  float l=float(gl_VertexID/2)/sections;
  float t=heads?m:m-l*min(m,tail-(a-m));
  float timeSince=a-t;
  float fade=1.-smoothstep(.53,1.03,t/ttl);
  if(kind>4.5)fade=1.;
  float flicker=.82+.18*sin(seed+t*23.);
  if(kind>2.5 && kind<4.5)flicker*=.06+1.5*pow(.5+.5*sin(t*(17.+mod(seed,17.))+seed),3.);
  if(kind<.5)flicker=.91+.09*cos(seed+t*34.);
  float k=clamp(1.-timeSince/tail,0.,1.);
  float w=form.z;
  vec2 p=fly(t);
  vec2 tangent=normalize(fly(t+.012)-p+vec2(.0001,0.));
  vec2 side=vec2(-tangent.y,tangent.x);
  vec3 tint=paint.rgb;
  float ash=(1.-k)*.62+smoothstep(.56,1.,t/ttl)*.53;
  tint=mix(tint,vec3(.98,.28,.047)*max(tint.r,tint.g),clamp(ash*(kind<.5||kind>3.5?1.:.38),0.,1.));
  if(heads){
    v=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
    float size=max(5.0*pix,w*(kind>4.5?7.2:4.65));
    p+=v*size;
    shade=vec4(tint,fade*flicker*(kind>4.5?2.4:1.));
  }else{
    float edge=float(gl_VertexID&1)*2.-1.;
    float width=w*(.66+.34*k);
    float radius=max(1.28*pix,width);
    p+=edge*side*radius;
    float power=k*k*(kind<.5?.85:1.);
    if(kind<.5)power=mix(k,k*k,.47);
    if(kind>4.5)power*=1.38;
    shade=vec4(tint,fade*flicker*power*min(1.,width/radius));
    v=vec2(edge,k);
  }
  phase=t;
  gl_Position=vec4(vec2(p.x,world.y-p.y)/world*2.-1.,0.,1.);
}`;
const starFragment=`#version 300 es
precision highp float;
in vec4 shade;
in vec2 v;
in float phase;
flat in float kind;
flat in float seed;
uniform bool heads;
uniform float now;
out vec4 frag;
float hash(float x){return fract(52.982*fract(x*.06711056+seed*.00583715));}
void main(){
  vec3 c=shade.rgb;
  float power=shade.a;
  if(heads){
    float r2=dot(v,v);
    float bright=exp(-r2*75.);
    float halo=exp(-r2*6.)*.153;
    float spike=0.;
    if(kind==3.||kind>4.5||mod(seed,6.)<.41){
      vec2 m=abs(v);
      spike=exp(-min(m.x,m.y)*37.-max(m.x,m.y)*2.45)*.8;
    }
    c=power*(c*(bright*1.32+halo+spike)+vec3(1.,.87,.68)*bright*bright*.52);
  }else{
    float q=abs(v.x);
    float core=exp(-q*q*6.);
    float grain=hash(floor(phase*105.+seed));
    float tw=sin(now*23.+grain*6.+seed);
    float sparkle=grain>.77?1.73+.62*tw:.19+grain*.68;
    float textureMix=kind==0.||kind==5.?.8:.46;
    float flecks=mix(1.,sparkle,(1.-pow(v.y,4.))*textureMix);
    c*=power*core*flecks;
  }
  frag=vec4(c,1.);
}`;

// 圆形散射光与随风扩散的烟团，分开处理闪光和余烟。
const fogVertex=`#version 300 es
precision highp float;
layout(location=0) in vec4 place;
layout(location=1) in vec4 color;
layout(location=2) in vec4 detail;
uniform vec2 world;
out vec2 st;
out vec4 tint;
out vec4 info;
void main(){
  st=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
  vec2 p=place.xy+place.zw*st;
  gl_Position=vec4(vec2(p.x,world.y-p.y)/world*2.-1.,0.,1.);
  tint=color;info=detail;
}`;
const fogFragment=`#version 300 es
precision highp float;
in vec2 st;
in vec4 tint;
in vec4 info;
uniform sampler2D noiseMap;
out vec4 frag;
void main(){
  float d=dot(st,st);
  if(d>1.)discard;
  float val=(1.-d)*(1.-d);
  if(info.x>.5){
    vec2 uv=st*.053+vec2(info.y,info.z*.0009);
    float f=texture(noiseMap,uv).r*.48+texture(noiseMap,uv*2.16+info.z*.001).g*.28+texture(noiseMap,uv*4.57).b*.15+texture(noiseMap,uv*10.7).r*.09;
    val*=smoothstep(.32,.74,f)*(.48+f);
  }else val*=exp(-d*2.45);
  frag=vec4(tint.rgb*val*tint.a,1.);
}`;
const quadVertex=`#version 300 es
precision highp float;
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const filterFragment=`#version 300 es
precision highp float;
uniform sampler2D inputMap;
uniform vec2 stepSize;
in vec2 uv;
out vec4 frag;
void main(){
  vec2 d=stepSize;
  vec3 c=texture(inputMap,uv).rgb*4.;
  c+=texture(inputMap,uv+d).rgb+texture(inputMap,uv-d).rgb;
  d.x=-d.x;
  c+=texture(inputMap,uv+d).rgb+texture(inputMap,uv-d).rgb;
  frag=vec4(c*.125,1.);
}`;

// 逐级缩小并扩散亮部，再按不同半径合成辉光。水面用与天空相同的实时影像采样。
const skyFragment=`#version 300 es
precision highp float;
uniform sampler2D coast,fire,bloomA,bloomB,bloomC,bloomD;
uniform float bank;
in vec2 uv;
out vec4 frag;
void main(){
  vec2 p=vec2(uv.x,1.-uv.y);
  if(p.y>bank+.003){frag=vec4(0.,0.,0.,1.);return;}
  vec3 bg=texture(coast,p).rgb;
  vec3 hot=texture(fire,uv).rgb;
  vec3 glow=texture(bloomA,uv).rgb*.61+texture(bloomB,uv).rgb*.72+texture(bloomC,uv).rgb*.84+texture(bloomD,uv).rgb*.69;
  vec3 exposure=hot*1.54+glow*1.21;
  float cutoff=smoothstep(bank-.15,bank-.005,p.y);
  exposure*=mix(1.,.17+.13*min(bg.b*3.,1.),cutoff);
  vec3 c=1.-(1.-bg)*exp(-exposure);
  frag=vec4(c,1.);
}`;
const waterFragment=`#version 300 es
precision highp float;
uniform sampler2D scene,noiseMap,lightMap;
uniform float bank,now,aspect;
in vec2 uv;
out vec4 frag;
vec3 river(vec2 p){
  float z=(p.y-bank)/(1.-bank);
  float perspective=log(1.+z*2.6)/1.28;
  float x=p.x*aspect;
  float t=now;
  // 远处波距密，近处波距疏。叠加不同方向的行波形成不规则的细浪。
  vec2 wave=vec2(x/(.54+.68*z),perspective);
  vec3 n1=texture(noiseMap,wave*vec2(.078,.82)+vec2(.0021*t,.014*t)).rgb-.5;
  vec3 n2=texture(noiseMap,wave*vec2(.033,.355)+vec2(-.0013*t,.009*t)).brg-.5;
  vec3 n3=texture(noiseMap,wave*vec2(.155,1.71)+vec2(.003*t,-.021*t)).gbr-.5;
  float roll=sin(wave.y*206.+t*2.2+n2.g*2.5+x*9.);
  float tilt=n1.r*.73+n2.r*.62+n3.r*.52+roll*.092;
  float side=n1.g*.72+n2.g*.41+n3.g*.28;
  float y=z*(.618+.115*z);
  float spread=.003+z*.24;
  float sampleDepth=abs(y+tilt*spread);
  float jitter=(.003+z*.032)/aspect;
  float yy=clamp(1.-bank+sampleDepth,1.-bank+.001,1.);
  vec2 center=vec2(p.x+side*jitter,yy);
  vec2 blur=vec2((.0008+.0035*z)/aspect,spread*.043);
  vec3 light=texture(scene,center).rgb*.31;
  light+=(texture(scene,center+blur).rgb+texture(scene,center-blur).rgb)*.19;
  blur.x*=-1.4; blur.y*=2.4;
  light+=(texture(scene,center+blur).rgb+texture(scene,center-blur).rgb)*.155;
  vec3 haze=texture(lightMap,vec2(center.x,1.-bank+y+tilt*.047)).rgb;
  // 近岸小灯在波峰处形成较窄的金色水痕
  float lamp=abs(n3.b+n2.b*.5+n1.b*.3);
  vec2 u=vec2(p.x+side*(.006+.04*z)/aspect,1.-bank+.003+lamp*.017);
  vec3 lamps=texture(scene,u).rgb;
  float flicker=.45+1.68*smoothstep(.46,.91,n1.b+.5+roll*.12);
  vec3 spec=max(lamps-vec3(.095,.115,.15),vec3(0.))*exp(-7.*z)*flicker;
  float ripple=clamp(.73+.24*n3.g+.4*n1.r+.25*n2.b+.1*roll,.28,1.26);
  vec3 body=vec3(.009,.03,.059)*(.6+z)+vec3(.024,.045,.068)*ripple;
  vec3 c=light*vec3(.94,.95,.97)*ripple*(1.-z*.32)+body*.53;
  float line=smoothstep(.18,.6,n1.g*.64+n3.r*.42+roll*.17+.21);
  vec3 firelight=max(light-vec3(.23,.263,.39),vec3(0.));
  c+=spec+haze*(.69+.98*ripple)*(.98-.38*z)+firelight*(.24+line*.61);
  // 压缩高光，保留江面反射的色彩
  float peak=max(c.r,max(c.g,c.b));
  return c/(1.+max(0.,peak-.39)*.64);
}
void main(){
  vec2 p=vec2(uv.x,1.-uv.y);
  vec3 c=p.y>bank?river(p):texture(scene,uv).rgb;
  float d=dot(p-.5,p-.5);
  c*=1.035-.52*d;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  frag=vec4(c+grain*.008,1.);
}`;

function makeRenderer(gl){
  const G=gl,high=!!G.getExtension('EXT_color_buffer_float');
  const programs=new Map(),dyn=G.createBuffer(),haze=G.createBuffer();
  let coast,fire,scene,filters=[],bounds=[],px;
  function program(vertex,fragment){
    let p=G.createProgram();
    for(let [shader,source] of [[G.VERTEX_SHADER,vertex],[G.FRAGMENT_SHADER,fragment]]){
      let s=G.createShader(shader);G.shaderSource(s,source);G.compileShader(s);
      if(!G.getShaderParameter(s,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(s));
      G.attachShader(p,s);G.deleteShader(s)
    }
    G.linkProgram(p);
    if(!G.getProgramParameter(p,G.LINK_STATUS))throw Error(G.getProgramInfoLog(p));
    let map={p};
    for(let i=0;i<G.getProgramParameter(p,G.ACTIVE_UNIFORMS);i++){
      let name=G.getActiveUniform(p,i).name;map[name]=G.getUniformLocation(p,name)
    }
    programs.set(p,map);return map;
  }
  let ribbons=program(starVertex,starFragment),fog=program(fogVertex,fogFragment),filter=program(quadVertex,filterFragment),combine=program(quadVertex,skyFragment),water=program(quadVertex,waterFragment);
  function layout(buffer,n){
    let vao=G.createVertexArray();G.bindVertexArray(vao);G.bindBuffer(G.ARRAY_BUFFER,buffer);
    for(let i=0;i<n;i++){G.enableVertexAttribArray(i);G.vertexAttribPointer(i,4,G.FLOAT,false,n*16,i*16);G.vertexAttribDivisor(i,1)}
    G.bindVertexArray(null);return vao;
  }
  const sparks=layout(dyn,4),air=layout(haze,3);
  function texture(repeat=false){
    let tx=G.createTexture();G.bindTexture(G.TEXTURE_2D,tx);
    for(let p of [G.TEXTURE_MAG_FILTER,G.TEXTURE_MIN_FILTER])G.texParameteri(G.TEXTURE_2D,p,G.LINEAR);
    for(let p of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,p,repeat?G.REPEAT:G.CLAMP_TO_EDGE);
    return tx;
  }
  const noise=texture(true),random=seeded(8791);
  G.texImage2D(G.TEXTURE_2D,0,G.RGBA8,256,256,0,G.RGBA,G.UNSIGNED_BYTE,Uint8Array.from({length:256*256*4},()=>random()*256));
  function target(w,h,hdr=true){
    let tx=texture(),fb=G.createFramebuffer(),use=high&&hdr;
    G.texImage2D(G.TEXTURE_2D,0,use?G.RGBA16F:G.RGBA8,w,h,0,G.RGBA,use?G.HALF_FLOAT:G.UNSIGNED_BYTE,null);
    G.bindFramebuffer(G.FRAMEBUFFER,fb);G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,G.TEXTURE_2D,tx,0);
    if(G.checkFramebufferStatus(G.FRAMEBUFFER)!==G.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplete');
    let item={tx,fb,w,h};bounds.push(item);return item;
  }
  function bind(out){
    G.bindFramebuffer(G.FRAMEBUFFER,out?out.fb:null);
    G.viewport(0,0,out?out.w:canvas.width,out?out.h:canvas.height)
  }
  function sampler(loc,tx,id){
    G.activeTexture(G.TEXTURE0+id);G.bindTexture(G.TEXTURE_2D,tx);G.uniform1i(loc,id)
  }
  function fit(bg){
    for(let b of bounds){G.deleteTexture(b.tx);G.deleteFramebuffer(b.fb)}bounds=[];
    if(coast)G.deleteTexture(coast);
    coast=texture();G.texImage2D(G.TEXTURE_2D,0,G.RGBA8,G.RGBA,G.UNSIGNED_BYTE,bg);
    let w=canvas.width,h=canvas.height;px=H/h;
    fire=target(w,h);scene=target(w,h,false);
    filters=[2,4,8,16,32].map(d=>[target(Math.ceil(w/d),Math.ceil(h/d)),target(Math.ceil(w/d),Math.ceil(h/d))])
  }
  function render(t,stars,fumes){
    bind(fire);G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT);
    G.enable(G.BLEND);G.blendFunc(G.ONE,G.ONE);
    if(fumes.length){
      G.useProgram(fog.p);G.bindVertexArray(air);G.bindBuffer(G.ARRAY_BUFFER,haze);
      G.bufferData(G.ARRAY_BUFFER,fumes,G.STREAM_DRAW);
      G.uniform2f(fog.world,W,H);sampler(fog.noiseMap,noise,0);
      G.drawArraysInstanced(G.TRIANGLE_STRIP,0,4,fumes.length/12);
    }
    if(stars.length){
      G.useProgram(ribbons.p);G.bindVertexArray(sparks);
      G.bindBuffer(G.ARRAY_BUFFER,dyn);G.bufferData(G.ARRAY_BUFFER,stars,G.STREAM_DRAW);
      G.uniform2f(ribbons.world,W,H);G.uniform1f(ribbons.now,t);G.uniform1f(ribbons.pix,px);
      let n=[11,17,24][quality];
      G.uniform1f(ribbons.sections,n);G.uniform1i(ribbons.heads,0);
      G.drawArraysInstanced(G.TRIANGLE_STRIP,0,2*(n+1),stars.length/16);
      G.uniform1i(ribbons.heads,1);G.drawArraysInstanced(G.TRIANGLE_STRIP,0,4,stars.length/16)
    }
    G.bindVertexArray(null);G.disable(G.BLEND);
    G.useProgram(filter.p);
    let src=fire;
    for(let [a,b] of filters){
      bind(a);sampler(filter.inputMap,src.tx,0);
      G.uniform2f(filter.stepSize,.94/src.w,.94/src.h);G.drawArrays(G.TRIANGLES,0,3);
      bind(b);sampler(filter.inputMap,a.tx,0);
      G.uniform2f(filter.stepSize,1.24/a.w,1.24/a.h);G.drawArrays(G.TRIANGLES,0,3);
      src=b;
    }
    bind(scene);G.useProgram(combine.p);
    sampler(combine.coast,coast,0);sampler(combine.fire,fire.tx,1);
    for(let [i,loc] of [combine.bloomA,combine.bloomB,combine.bloomC,combine.bloomD].entries())
      sampler(loc,filters[[0,1,2,4][i]][1].tx,2+i);
    G.uniform1f(combine.bank,bank);G.drawArrays(G.TRIANGLES,0,3);
    bind(null);G.useProgram(water.p);
    sampler(water.scene,scene.tx,0);sampler(water.noiseMap,noise,1);sampler(water.lightMap,filters[3][1].tx,2);
    G.uniform1f(water.bank,bank);G.uniform1f(water.now,t);G.uniform1f(water.aspect,W/H);
    G.drawArrays(G.TRIANGLES,0,3)
  }
  return {fit,render};
}
