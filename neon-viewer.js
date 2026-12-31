(() => {
  const canvas = document.querySelector('#neon-view');
  const fallback = document.querySelector('#neon-fallback');
  const gl = canvas.getContext('webgl', {antialias:true, alpha:true, powerPreference:'high-performance'});
  if (!gl || !window.SCENE_MESH) {
    fallback.hidden = false;
    canvas.style.visibility = 'hidden';
    return;
  }
  const vertex = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    uniform vec2 uAngle;
    uniform float uAspect;
    uniform float uZoom;
    varying vec3 vNormal;
    varying vec3 vPosition;
    vec3 rotateScene(vec3 p) {
      float cx=cos(uAngle.x), sx=sin(uAngle.x);
      float cy=cos(uAngle.y), sy=sin(uAngle.y);
      p=vec3(p.x, cx*p.y-sx*p.z, sx*p.y+cx*p.z);
      return vec3(cy*p.x+sy*p.z, p.y, -sy*p.x+cy*p.z);
    }
    void main() {
      vec3 p=rotateScene(aPosition);
      vNormal=rotateScene(aNormal);
      vPosition=p;
      float w=11.5-p.z;
      float f=2.8*uZoom;
      gl_Position=vec4(p.x*f/uAspect,p.y*f,1.004*w-0.2004,w);
    }`;
  const fragment = `
    precision highp float;
    uniform vec3 uColor;
    varying vec3 vNormal;
    varying vec3 vPosition;
    void main() {
      vec3 n=normalize(vNormal);
      vec3 eye=normalize(vec3(0.0,0.0,11.5)-vPosition);
      if(dot(n,eye)<0.0) n=-n;
      vec3 key=normalize(vec3(-0.6,0.9,1.2));
      vec3 rim=normalize(vec3(0.8,0.3,-0.7));
      vec3 fill=normalize(vec3(-0.8,-0.6,0.4));
      float diffuse=max(dot(n,key),0.0);
      float edge=pow(1.0-max(dot(n,eye),0.0),2.6);
      float shine=pow(max(dot(n,normalize(key+eye)),0.0),42.0);
      float rimshine=pow(max(dot(n,normalize(rim+eye)),0.0),25.0);
      float stripe=pow(max(0.0,1.0-abs(n.y*1.6+n.x*0.4-0.35)),9.0);
      vec3 col=uColor*(0.18+0.75*diffuse);
      col+=vec3(0.45,0.72,1.0)*max(dot(n,rim),0.0)*0.35;
      col+=vec3(0.62,0.3,1.0)*max(dot(n,fill),0.0)*0.24;
      col+=vec3(0.9,0.91,1.0)*shine*0.95;
      col+=vec3(0.22,0.8,1.0)*rimshine*0.8;
      col+=vec3(0.75,0.62,1.0)*stripe*0.3;
      col+=vec3(0.45,0.32,0.9)*edge*0.28;
      gl_FragColor=vec4(pow(max(col,vec3(0.0)),vec3(1.0/2.2)),1.0);
    }`;
  function shader(type, source) {
    const s=gl.createShader(type);
    gl.shaderSource(s,source); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  let program;
  try {
    program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  } catch(error) {
    console.error(error); fallback.hidden=false; canvas.style.visibility='hidden'; return;
  }
  gl.useProgram(program);
  const attrP=gl.getAttribLocation(program,'aPosition');
  const attrN=gl.getAttribLocation(program,'aNormal');
  const angle=gl.getUniformLocation(program,'uAngle');
  const aspect=gl.getUniformLocation(program,'uAspect');
  const zoom=gl.getUniformLocation(program,'uZoom');
  const color=gl.getUniformLocation(program,'uColor');
  function buffer(values) {
    const b=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    return b;
  }
  const meshes=window.SCENE_MESH.map(m=>({
    p:buffer(m.positions), n:buffer(m.normals), color:m.color, count:m.positions.length/3
  }));
  gl.enableVertexAttribArray(attrP); gl.enableVertexAttribArray(attrN);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  const initial={x:0.08,y:-0.18};
  let x=initial.x,y=initial.y,tx=x,ty=y,drag=false,lastX=0,lastY=0,interacted=false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function reset() {tx=initial.x;ty=initial.y;interacted=false;}
  document.querySelector('#neon-reset').addEventListener('click',reset);
  canvas.addEventListener('pointerdown',e=>{
    drag=true;interacted=true;lastX=e.clientX;lastY=e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    ty+=(e.clientX-lastX)*0.008;
    tx=Math.max(-1.5,Math.min(1.5,tx+(e.clientY-lastY)*0.008));
    lastX=e.clientX;lastY=e.clientY;
  });
  function release(){drag=false;}
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('keydown',e=>{
    const steps={ArrowLeft:[0,-0.18],ArrowRight:[0,0.18],ArrowUp:[-0.18,0],ArrowDown:[0.18,0]};
    if(!steps[e.key])return;
    e.preventDefault();interacted=true;tx+=steps[e.key][0];ty+=steps[e.key][1];
  });
  let last=0,elapsed=0;
  function draw(t) {
    requestAnimationFrame(draw);
    if(document.hidden)return;
    const dt=last?Math.min((t-last)/1000,0.05):0;last=t;elapsed+=dt;
    const dpr=Math.min(devicePixelRatio||1,1.6);
    const w=Math.max(1,Math.round(canvas.clientWidth*dpr));
    const h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    const ease=1-Math.exp(-dt*12);
    x+=(tx-x)*ease;y+=(ty-y)*ease;
    const drift=motion.matches||interacted?0:Math.sin(elapsed*0.55)*0.08;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle,x,y+drift);
    gl.uniform1f(aspect,w/h);
    gl.uniform1f(zoom,Math.min(1,(w/h)/0.9));
    for(const m of meshes){
      gl.bindBuffer(gl.ARRAY_BUFFER,m.p);gl.vertexAttribPointer(attrP,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,m.n);gl.vertexAttribPointer(attrN,3,gl.FLOAT,false,0,0);
      gl.uniform3fv(color,m.color);gl.drawArrays(gl.TRIANGLES,0,m.count);
    }
  }
  requestAnimationFrame(draw);
})();
