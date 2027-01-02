/* A small toon renderer: cup, coffee and koi. Pass 1 draws flat shades with a part number in alpha; pass 2 inks the edges between parts. */
function Cup(canvas){
 const gl=canvas.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:false}); if(!gl)return null;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o},prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);return new Proxy({p},{get:(o,k)=>k==="p"?o.p:k[0]==="a"?gl.getAttribLocation(o.p,k):(o[k]??=gl.getUniformLocation(o.p,k))})};
 const A=prog(`attribute vec3 aP,aN;attribute float aK;uniform mat4 uV,uM;uniform vec4 uRing;uniform vec3 uSwim;uniform float uFish;varying vec3 vN,vO,vW;varying float vK;
 void main(){vec3 p=aP,n=aN;vO=aP;vK=aK;
  if(uFish>.5){float t=max(0.,(1.15-p.x)/2.6);p.z+=sin(uSwim.x-t*3.6)*t*t*.42*uSwim.y;float s=uRing.w,a=uRing.y+p.x*s/uRing.x,r=uRing.x-p.z*s,c=cos(a),d=sin(a);vec3 T=vec3(-d,0.,c),R=vec3(c,0.,d);p=R*r+vec3(0.,uRing.z+p.y*s,0.);n=T*n.x+vec3(0.,n.y,0.)-R*n.z;}
  vec4 w=uM*vec4(p,1.);vW=w.xyz;vN=mat3(uM)*n;gl_Position=uV*w;}`,
 `precision highp float;varying vec3 vN,vO,vW;varying float vK;uniform vec3 uC[6];uniform float uFish,uId,uVar,uTime;uniform vec3 uEye;
 float blob(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return dot(d,d)+.12*sin(p.x*9.+c.y*20.)+.1*sin(p.y*14.);}
 void main(){vec3 n=normalize(vN);if(!gl_FrontFacing&&vK>6.5)n=-n;vec3 L=normalize(vec3(-.45,.8,.5)),E=normalize(uEye-vW);vec3 c;float k=vK,id=uId;
  if(uFish>.5){vec3 body=uVar>1.5?uC[2]:uVar>.5?uC[0]:uC[2],spot=uVar>1.5?uC[1]:uVar>.5?uC[2]:uC[0];
   if(k<.5){c=body;vec2 q=vec2(vO.x,vO.z*1.2+vO.y*.25);if(vO.y>-.1&&(blob(q,vec2(.72,.04),vec2(.27,.2))<1.||blob(q,vec2(.1,-.05),vec2(.3,.2))<1.||blob(q,vec2(-.55,.03),vec2(.18,.14))<1.))c=spot;}
   else if(k<1.5)c=uC[1];else c=uC[3];id+=k<.5?0.:k<1.5?1.:2.;
   if(k>.5&&k<1.5){float ray=abs(fract(atan(vO.z+.001,vO.x+(vO.x<-.8?.7:-.3))*5.)-.5);if(ray<.07)c=mix(c,uC[3],.35);}
  }else if(k<7.5){c=uC[4];/* cup outside */if(vO.y>.3&&vO.y<.62){float a=atan(vO.z,vO.x)*9./3.14159;float w=.46+.07*sin(a*3.14159);c=vO.y<w?uC[1]:uC[0];}if(vO.y<.06)c=uC[1];}
  else if(k<8.5)c=mix(uC[4],uC[3],.06);else if(k<9.5){c=uC[4];float r=length(vO.xz);if(r>1.36&&r<1.47)c=uC[0];if(r<.74)c=mix(uC[4],uC[3],.08);id+=0.;}
  else if(k<10.5){float r=length(vO.xz),a=atan(vO.z,vO.x);float w=sin(a*2.+r*11.-uTime*.4)+.35*sin(a*5.-r*7.);c=mix(vec3(.36,.215,.13),vec3(.52,.34,.215),step(.55,w));if(r>.885)c=vec3(.70,.50,.33);}
  else c=uC[4];
  float l=dot(n,L),b=l>.42?1.:l>-.05?.9:.78;if(k>9.5&&k<10.5)b=1.;if(uFish>.5)b=l>.1?1.:.87;c=mix(uC[3],c,b);if(uFish<.5&&k<9.5&&pow(max(dot(n,normalize(L+E)),0.),60.)>.55)c=mix(c,vec3(1.),.75);
  if(uFish>.5&&k<.5&&pow(max(dot(n,normalize(L+E)),0.),40.)>.6)c=mix(c,vec3(1.),.6);
  gl_FragColor=vec4(c,id/255.);}`);
 const B=prog(`attribute vec2 aP;varying vec2 u;void main(){u=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`,
 `precision highp float;varying vec2 u;uniform sampler2D uT;uniform vec2 uS;uniform vec3 uI;uniform float uLine,uSS;
 vec4 one(vec2 p){vec4 c=texture2D(uT,p);float e=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;e=max(e,step(.002,abs(texture2D(uT,p+vec2(cos(a),sin(a))*uLine/uS).a-c.a)));}return e>.5?vec4(uI,1.):c.a<.001?vec4(0.):vec4(c.rgb,1.);}
 void main(){if(uSS<1.5){gl_FragColor=one(u);return;}vec2 d=.5/uS;vec4 c=(one(u+vec2(d.x,d.y))+one(u+vec2(-d.x,d.y))+one(u+vec2(d.x,-d.y))+one(u-d))*.25;gl_FragColor=c;}`);
 /* ---- Shapes ---- */
 const mesh=()=>({v:[],i:[]}),add=(m,p,n,k)=>(m.v.push(...p,...n,k),m.v.length/7-1);
 function grid(m,nu,nv,f,k){const s=m.v.length/7;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=f(u,v),e=1e-3,a=f(Math.min(1,u+e),v),a0=f(Math.max(0,u-e),v),b=f(u,v+e),b0=f(u,v-e),U=[0,1,2].map(q=>a[q]-a0[q]),V=[0,1,2].map(q=>b[q]-b0[q]);let n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);add(m,p,n,typeof k==="function"?k(u):k)}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=s+i*(nv+1)+j,b=a+nv+1;m.i.push(a,b,a+1,a+1,b,b+1)}}
 const line=P=>u=>{const x=u*(P.length-1),i=Math.min(P.length-2,x|0),t=x-i,g=q=>P[Math.max(0,Math.min(P.length-1,q))];return [0,1].map(c=>{const a=g(i-1)[c],b=g(i)[c],d=g(i+1)[c],e=g(i+2)[c];return .5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t)})};
 const lathe=(m,P,k)=>{const c=line(P);grid(m,40,72,(u,v)=>{const [r,y]=c(u),a=-v*6.28318;return [Math.max(0,r)*Math.cos(a),y,Math.max(0,r)*Math.sin(a)]},k)};
 const cup=mesh(),inn=mesh(),sau=mesh(),cof=mesh(),han=mesh(),fish=mesh();
 lathe(cup,Array.from({length:30},(_,i)=>{const t=i/29;return [.52+.53*Math.sin(t*1.5708)**.9,1.44*t]}),7); lathe(inn,[[1.05,1.44],[1.03,1.465],[1.0,1.45],[.975,1.35],[.95,1.2],[.85,.8],[0,.3]],8); lathe(sau,[[0,-.06],[.7,-.06],[1.25,0],[1.6,.12],[1.66,.17],[1.6,.19],[1.3,.09],[.75,.0],[0,.0]],9);
 grid(cof,8,72,(u,v)=>{const a=-v*6.28318;return [u*.945*Math.cos(a),1.2,u*.945*Math.sin(a)]},10); for(let i=0;i<cof.v.length;i+=7){cof.v[i+3]=0;cof.v[i+4]=1;cof.v[i+5]=0}
 {const c=line([[1.02,1.17],[1.28,1.25],[1.55,1.1],[1.56,.82],[1.3,.58],[.85,.47]]);grid(han,40,16,(u,v)=>{const p=c(u),q=c(Math.min(1,u+.01)),o=c(Math.max(0,u-.01)),tx=q[0]-o[0],ty=q[1]-o[1],l=Math.hypot(tx,ty)||1,a=v*6.28318,w=.085*Math.cos(a),z=.11*Math.sin(a);return [p[0]-ty/l*w,p[1]+tx/l*w,z]},11)}
 const wide=line([[1.15,0],[1.12,.12],[1.02,.22],[.84,.3],[.6,.335],[.3,.31],[0,.245],[-.3,.175],[-.6,.11],[-.85,.07],[-1.02,.045]]);
 grid(fish,48,20,(u,v)=>{const [x,w]=wide(u),a=v*6.28318;return [x,Math.sin(a)*w*.92,Math.cos(a)*Math.max(.001,w)]},0);
 function fin(P,y,k){/* a fan of thin triangles around its middle, lifted by y(x,z) */const c=P.reduce((s,p)=>[s[0]+p[0]/P.length,s[1]+p[1]/P.length],[0,0]),s=fish.v.length/7,n=P.length,R=6;for(let r=0;r<=R;r++)for(const p of P){const x=c[0]+(p[0]-c[0])*r/R,z=c[1]+(p[1]-c[1])*r/R;add(fish,y(x,z),[0,1,0],k)}for(let r=0;r<R;r++)for(let i=0;i<n;i++){const j=(i+1)%n,a=s+r*n;fish.i.push(a+i,a+n+i,a+j,a+j,a+n+i,a+n+j)}}
 const curve=(P,n=6)=>{const o=[];for(let i=0;i<P.length;i++){const g=q=>P[(q+P.length)%P.length],[a,b,d,e]=[g(i-1),g(i),g(i+1),g(i+2)];for(let j=0;j<n;j++){const t=j/n;o.push([0,1].map(c=>.5*(2*b[c]+(d[c]-a[c])*t+(2*a[c]-5*b[c]+4*d[c]-e[c])*t*t+(3*b[c]-a[c]-3*d[c]+e[c])*t*t*t)))}}return o};
 for(const s of [1,-1]){fin(curve([[.62,.24],[.5,.62],[.18,.88],[-.06,.84],[.12,.5],[.3,.26]]).map(p=>[p[0],p[1]*s]),(x,z)=>[x,-.06-.22*(Math.abs(z)-.25),z],1);fin(curve([[-.22,.13],[-.34,.34],[-.58,.42],[-.52,.24],[-.42,.1]]).map(p=>[p[0],p[1]*s]),(x,z)=>[x,-.08-.1*Math.abs(z),z],1)}
 fin(curve([[-.93,0],[-1.2,.16],[-1.72,.44],[-1.62,.2],[-1.38,0],[-1.62,-.2],[-1.72,-.44],[-1.2,-.16]]),(x,z)=>[x,z*.55,z*.8],1);
 fin(curve([[.5,.26],[.28,.56],[-.02,.5],[-.3,.3],[-.42,.14],[0,.2]]),(x,z)=>[x,z,.06*(z-.2)],1);
 for(const s of [1,-1])grid(fish,10,12,(u,v)=>{const a=u*3.14159,b=v*6.28318,r=.05;return [.87+r*Math.cos(a),.12+r*Math.sin(a)*Math.cos(b),s*(.255+r*.7*Math.sin(a)*Math.sin(b)*s)]},2);
 for(const s of [1,-1]){const c=line([[1.1,.08],[1.22,.16],[1.3,.27],[1.32,.38]]);grid(fish,10,6,(u,v)=>{const p=c(u),a=v*6.28318,w=.016*(1.2-u);return [p[0]+w*Math.cos(a),-.05-.06*u+w*Math.sin(a),s*p[1]]},2)}
 const up=m=>{const b=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.i),gl.STATIC_DRAW);return {b,i,n:m.i.length}};
 const M={cup:up(cup),inn:up(inn),sau:up(sau),cof:up(cof),han:up(han),fish:up(fish)},quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const tex=gl.createTexture(),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();let W=0,H=0;
 const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nor=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
 const rot=(x,y,z)=>{const [a,b,c,d,e,f]=[Math.cos(x),Math.sin(x),Math.cos(y),Math.sin(y),Math.cos(z),Math.sin(z)];return mul(mul(new Float32Array([1,0,0,0,0,a,b,0,0,-b,a,0,0,0,0,1]),new Float32Array([c,0,-d,0,0,1,0,0,d,0,c,0,0,0,0,1])),new Float32Array([e,f,0,0,-f,e,0,0,0,0,1,0,0,0,0,1]))};
 const at=(m,p)=>{m=new Float32Array(m);m[12]=p[0];m[13]=p[1];m[14]=p[2];return m};
 /* s: eye, look, fov, shift [x,y], turn, koi [{r,a,y,s,ph,tilt:[x,y,z],pos,v}], colors [a,b,c,ink,china], time */
 return function(s){
  const ss=s.ss||2,w=canvas.width*ss,h=canvas.height*ss;if(w!==W||h!==H){W=w;H=h;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(A.p);
  const f=1/Math.tan(s.fov*.00872665),n=.5,F=40,asp=w/h,P=new Float32Array([f/asp,0,0,0,0,f,0,0,-s.shift[0],-s.shift[1],(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0]),z=nor(sub(s.eye,s.look)),x=nor(cross(s.up||[0,1,0],z)),y=cross(z,x),V=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,s.eye),-dot(y,s.eye),-dot(z,s.eye),1]);
  gl.uniformMatrix4fv(A.uV,false,mul(P,V));gl.uniform3fv(A.uEye,s.eye);gl.uniform1f(A.uTime,s.time||0);const C=s.colors.map(q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16)/255));gl.uniform3fv(A["uC[0]"],C.concat([C[0]]).slice(0,6).flat());
  const put=(m,id)=>{gl.uniform1f(A.uId,id);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i);[[A.aP,3,0],[A.aN,3,12],[A.aK,1,24]].forEach(([l,c,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,gl.FLOAT,false,28,o)});gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)};
  gl.uniform1f(A.uFish,0);gl.uniformMatrix4fv(A.uM,false,rot(0,s.turn||0,0));put(M.sau,10);put(M.cup,20);put(M.inn,30);put(M.han,40);put(M.cof,50);
  gl.uniform1f(A.uFish,1);s.koi.forEach((k,i)=>{gl.uniform4f(A.uRing,k.r,k.a,k.y,k.s);gl.uniform3f(A.uSwim,k.ph,k.bend??1,0);gl.uniform1f(A.uVar,k.v||0);gl.uniformMatrix4fv(A.uM,false,at(rot(...(k.tilt||[0,0,0])),k.pos||[0,0,0]));put(M.fish,70+i*10)});
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.useProgram(B.p);for(let i=0;i<4;i++)gl.disableVertexAttribArray(i);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(B.aP);gl.vertexAttribPointer(B.aP,2,gl.FLOAT,false,0,0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform2f(B.uS,w,h);gl.uniform3fv(B.uI,C[3]);gl.uniform1f(B.uLine,s.line||3);gl.uniform1f(B.uSS,ss);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(B.aP);
 }}

/* ---- The opening of the home page: a cup of coffee and six koi that move with scrolling. Styles in main.scss, markup in _includes/story.html ---- */
(function () {
  var story = document.getElementById("story"), main = document.getElementById("main"), root = document.documentElement;
  if (!story || !main) { return; }
  var canvas = story.querySelector("canvas"), draw = null, calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  try { draw = Cup(canvas); } catch (e) { draw = null; }
  if (!draw) { canvas.hidden = true; }

  /* The place in the page where the cup comes to rest */
  var rest = document.createElement("div"), content = main.querySelector(".page__content"), page = main.querySelector(".page"); rest.className = "cup-rest"; rest.setAttribute("aria-hidden", "true");
  content.insertBefore(rest, content.firstChild);

  root.style.setProperty("--gap", getComputedStyle(main).marginTop);

  /* ---- Scenes. Each koi: r ring size, a place on the ring, y height, s size, v markings. Angles join up so nobody swims backwards ---- */
  var T = Math.PI * 2, IN = function (a) { return { r: 0.45, a: a, y: 0.85, s: 0.2 }; }, GO = function (a) { return { r: 5, a: a, y: 1.2, s: 0 }; }, MARKS = [0, 1, 0, 2, 2, 1];
  function scenes(tall) {
    return [
      { eye: [0, 2.3, 8.2], look: [0, 0.75, 0], fov: tall ? 56 : 31, shift: tall ? [0, -0.16] : [0.46, -0.02], turn: -0.35, spin: 0.3, koi: [{ r: 1.95, a: 0, y: 0.5, s: 0.5 }, { r: 1.95, a: T / 3, y: 1.2, s: 0.5 }, { r: 1.95, a: T * 2 / 3, y: 1.75, s: 0.5 }, IN(T / 2), IN(T * 0.66), IN(T * 0.83)] },
      { eye: [0, 5, 6.4], look: [0, 0.85, 0], fov: tall ? 60 : 33, shift: [0, -0.04], turn: -0.7, spin: 0.3, koi: [{ r: 1.6, a: 0, y: 1.6, s: 0.46 }, { r: 1.6, a: T / 4, y: 1.5, s: 0.46 }, { r: 1.6, a: T / 2, y: 1.65, s: 0.46 }, { r: 1.6, a: T * 0.75, y: 1.55, s: 0.46 }, { r: 0.48, a: T * 0.7, y: 1.235, s: 0.26 }, IN(T * 0.83)] },
      { eye: [0, 7.6, 1.1], look: [0, 1.1, 0], fov: tall ? 34 : 20.5, shift: [0, -0.03], turn: -0.8, spin: 0.35, koi: [{ r: 0.56, a: 0, y: 1.235, s: 0.31 }, IN(T / 6), { r: 0.56, a: T / 3, y: 1.235, s: 0.31 }, IN(T / 2), { r: 0.56, a: T * 2 / 3, y: 1.235, s: 0.31 }, IN(T * 0.83)] },
      { eye: [0, 9.6, 1.2], look: [0, 0.6, 0], fov: tall ? 78 : 41, shift: [0, tall ? 0 : -0.05], turn: -0.8, spin: 0.3, koi: [0, 1, 2, 3, 4, 5].map(function (i) { return { r: 2.25, a: T * i / 6, y: 1, s: 0.6 }; }) },
      { eye: [0, 4.6, 8], look: [0, 0.75, 0], fov: 0, shift: [0, 0], turn: -0.5, spin: 0.3, koi: [GO(0), { r: 1.5, a: T / 6, y: 1.75, s: 0.46 }, GO(T / 3), GO(T / 2), { r: 0.48, a: T * 2 / 3, y: 1.235, s: 0.26 }, GO(T * 0.83)] }
    ];
  }
  var LEGS = [1, 1, 1, 1.6], tall = false, set = [], still = false, head = 0, W = 0, H = 0, colors = [], t = 0, goal = 0, spin = 1.1, clock = 0, last = 0, going = false, sharp = 1, slow = 0;
  function mix(a, b, f) { return a + (b - a) * f; }
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function ease(x) { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }

  function measure() {
    W = window.innerWidth; H = window.innerHeight; tall = W / H < 0.8; set = scenes(tall); still = calm.matches || !draw || H < 460;
    head = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
    root.style.setProperty("--head", head + "px"); root.classList.toggle("story-still", still); root.classList.add("story-ready");
    var ratio = Math.min(window.devicePixelRatio || 1, 2) * sharp; canvas.width = Math.round(W * ratio); canvas.height = Math.round(canvas.clientHeight * ratio);
  }
  function paint() { var c = getComputedStyle(root); colors = ["--koi-a", "--koi-b", "--koi-c", "--koi-o", "--cup"].map(function (n) { return c.getPropertyValue(n).trim(); }); }

  /* Scrolling to scene number. Each leg starts and ends slowly, so every scene rests for a moment; the last one hands over to the page */
  function where() {
    if (still) { return 0; }
    var y = window.scrollY / H, i = 0;
    while (i < 4 && y > LEGS[i]) { y -= LEGS[i]; i++; }
    return i > 3 ? 4 : i + (i === 3 ? ease((y / LEGS[3] - 0.14) / 0.86) : ease((y / LEGS[i] - 0.16) / 0.72));
  }

  /* ---- Words, cards and numbers come and go around their scene, one after another ---- */
  var parts = Array.prototype.map.call(story.querySelectorAll("section"), function (sec, n) { return { el: sec, n: n, items: Array.prototype.slice.call(sec.querySelectorAll("[data-in]")) }; });
  function words() {
    parts.forEach(function (p) {
      var d = t - p.n, near = Math.abs(d) < 0.5;
      p.el.style.visibility = near ? "visible" : "hidden";
      if (!near) { return; }
      p.items.forEach(function (e, i) {
        var n = p.items.length, f = d < 0 ? ease((d + 0.44 - i / n * 0.2) / 0.2) : 1 - ease((d - (p.n === 3 ? 0.01 : 0.07) - i / n * 0.05) / (p.n === 3 ? 0.1 : 0.2)), how = e.getAttribute("data-in"), off = (1 - f) * (d < 0 ? 1 : -1);
        if (p.n === 0 && d <= 0) { f = 1; off = 0; }
        e.style.opacity = f.toFixed(3); e.style.pointerEvents = f > 0.6 ? "" : "none";
        e.style.transform = how === "pop" ? "translateY(" + (Math.sin(clock * 1.3 + i * 1.7) * 4).toFixed(1) + "px) scale(" + (0.5 + 0.5 * f).toFixed(3) + ")" : how === "left" || how === "right" ? "translateX(" + ((how === "left" ? -1 : 1) * (1 - f) * 90).toFixed(1) + "px) rotate(" + ((how === "left" ? -1 : 1) * (1 - f) * 6).toFixed(2) + "deg)" : "translateY(" + (off * 40).toFixed(1) + "px)";
        var b = e.querySelector("[data-to]"); if (b) { b.textContent = Math.round(+b.getAttribute("data-to") * (d < 0 ? ease((d + 0.42 - i / n * 0.15) / 0.36) : 1)); }
      });
    });
    root.classList.toggle("story-on", still ? window.scrollY < H * 0.6 : t < 3.75);
    /* The page appears once the cup is out of its way */
    page.style.opacity = still ? "" : ease((t - 3.74) / 0.2).toFixed(3);
  }

  function frame(dt) {
    var i = Math.min(3, Math.floor(t)), f = t - i, A = set[i], B = set[i + 1], box = rest.getBoundingClientRect(), view = canvas.clientHeight;
    spin += dt * mix(A.spin, B.spin, f);
    function rested(s) {
      if (s.fov) { return { fov: Math.tan(s.fov * Math.PI / 360), shift: s.shift }; }
      /* Fit the cup to its resting place in the page */
      var far = Math.hypot(s.eye[0] - s.look[0], s.eye[1] - s.look[1], s.eye[2] - s.look[2]), unit = Math.min(box.width / 4.5, box.height / 3.1);
      return { fov: view / (2 * far * unit), shift: [(box.left + box.width / 2) / W * 2 - 1, 1 - (box.top + box.height / 2) / view * 2] };
    }
    var a = rested(A), b = rested(B), lens = Math.exp(mix(Math.log(a.fov), Math.log(b.fov), f));
    draw({
      eye: A.eye.map(function (x, k) { return mix(x, B.eye[k], f); }), look: A.look.map(function (x, k) { return mix(x, B.look[k], f); }), fov: Math.atan(lens) * 360 / Math.PI,
      shift: [mix(a.shift[0], b.shift[0], f), mix(a.shift[1], b.shift[1], f)], turn: mix(A.turn, B.turn, f) - t * 0.05, time: clock * 1.5 + t * 9, colors: colors,
      ss: canvas.width / W > 1.4 ? 1 : 2, line: 1.5 * canvas.width / W * (canvas.width / W > 1.4 ? 1 : 2) * (tall ? 0.85 : 1),
      koi: A.koi.map(function (k, n) {
        var m = B.koi[n], wait = clamp(f * 1.25 - n * 0.05), g = wait * wait * (3 - 2 * wait), over = (k.r < 1) !== (m.r < 1) ? Math.sin(g * Math.PI) * 0.75 : 0;
        return { r: mix(k.r, m.r, g), a: mix(k.a, m.a, g) + spin + t * 1.3, y: mix(k.y, m.y, g) + over + (k.r > 1 && m.r > 1 ? Math.sin(clock * 0.9 + n * 2) * 0.05 : 0), s: mix(k.s, m.s, g), ph: clock * 3.4 + n * 1.9 + t * 7, v: MARKS[n] };
      }).filter(function (k) { return k.s > 0.02; })
    });
  }

  function step(now) {
    var dt = Math.min(0.05, (now - last) / 1000), real = now - last; last = now; clock += dt; goal = where();
    t += (goal - t) * Math.min(1, dt * 8); if (Math.abs(goal - t) < 0.0005) { t = goal; }
    /* Out of sight: stop drawing until the visitor scrolls back */
    if (canvas.getBoundingClientRect().bottom < 0) { going = false; words(); return; }
    words(); frame(dt);
    /* A slow device gets a slightly softer picture instead of a stutter */
    if (root.classList.contains("look-fading")) { slow = 0; }
    slow = real > 26 && real < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    /* Resizing empties the picture, so draw it again at once */
    if (slow > 24 && sharp > 0.5) { sharp *= 0.75; slow = 0; measure(); frame(0); }
    requestAnimationFrame(step);
  }
  function wake() { if (!going && draw && !calm.matches) { going = true; last = performance.now(); requestAnimationFrame(step); } }
  function setup() { measure(); paint(); goal = t = where(); words(); if (draw && canvas.width) { frame(0); } wake(); }

  story.hidden = false; setup(); root.classList.remove("story-wait");
  window.addEventListener("scroll", function () { if (still) { words(); } wake(); }, { passive: true }); window.addEventListener("resize", function () { if (window.innerWidth !== W || Math.abs(window.innerHeight - H) > 120) { setup(); } });
  calm.addEventListener("change", setup); window.addEventListener("load", function () { paint(); if (!going && draw) { frame(0); } });
  new MutationObserver(function () { paint(); if (!going && draw) { frame(0); } }).observe(root, { attributes: true, attributeFilter: ["data-theme", "data-palette"] });
})();
