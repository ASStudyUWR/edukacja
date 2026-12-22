"use strict";
const {PI,TAU,clamp,harmonic,normalizeTerms,angularWave,wellEnergy,wellWave,wellEnergyMean,vec,dot,cross,bloch,spinProbability,GAMMA_E,intensity,distribution,sampleBin,stationaryTransmission,Tunnel}=Q;
const $=id=>document.getElementById(id);
const $$=s=>[...document.querySelectorAll(s)];
const rad=x=>x*PI/180, fmt=(x,n=2)=>Number.isFinite(x)?(Math.abs(x)<.5*10**(-n)?0:x).toLocaleString("pl-PL",{minimumFractionDigits:n,maximumFractionDigits:n}):"—";
const pct=x=>fmt(100*x,1)+"%";
const C={bg:"#0d1724",grid:"#293a4f",muted:"#9aadc5",text:"#e9f2fb",cyan:"#5be3cf",blue:"#8ca9ff",violet:"#b2a1ff",amber:"#f7c778",pink:"#f39db5"};
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const contexts=new Map();
const stopped=(btn,enabled)=>{btn.disabled=!enabled};
function canvas(id){
    const c=$(id);if(!c)return null;
    const rect=c.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height);
    if(w<5||h<5)return null;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
    let ctx=contexts.get(c);if(!ctx){ctx=c.getContext("2d");contexts.set(c,ctx)}
    if(!ctx)return null;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=C.bg;ctx.fillRect(0,0,w,h);
    return {c,ctx,w,h};
}
function line(ctx,x1,y1,x2,y2,stroke=C.grid,width=1,dash=[]){
    ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);
}
function text(ctx,s,x,y,color=C.muted,align="left",size=11,weight=400){
    ctx.font=(weight>=600?"bold":"normal")+" "+size+"px Arial, sans-serif";ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=color;ctx.fillText(String(s),x,y);
}
function circle(ctx,x,y,r,color,outline,width=1){
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill();if(outline){ctx.strokeStyle=outline;ctx.lineWidth=width;ctx.stroke()}
}
function poly(ctx,points,color,width=1,dash=[]){
    if(!points.length)return;
    ctx.beginPath();ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin="round";ctx.lineCap="round";
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
}
function fillPoly(ctx,points,color){
    if(!points.length)return;
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function arrow(ctx,a,b,color,label){
    const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1)return;
    const ph=Math.atan2(dy,dx),h=Math.min(11,L*.38);
    line(ctx,a[0],a[1],b[0],b[1],color,2.4);
    fillPoly(ctx,[b,[b[0]-h*Math.cos(ph-.45),b[1]-h*Math.sin(ph-.45)],[b[0]-h*Math.cos(ph+.45),b[1]-h*Math.sin(ph+.45)]],color);
    if(label)text(ctx,label,b[0]+13*Math.cos(ph),b[1]+13*Math.sin(ph),color,"center",13,700);
}
function axes(ctx,rect,xmin,xmax,ymin,ymax,opts={}){
    const {x,y,w,h}=rect;
    const X=v=>x+(v-xmin)/(xmax-xmin)*w,Y=v=>y+h-(v-ymin)/(ymax-ymin)*h;
    const nx=opts.nx||5,ny=opts.ny||4;
    for(let i=0;i<=nx;i++){const v=xmin+(xmax-xmin)*i/nx,px=X(v);line(ctx,px,y,px,y+h,C.grid);text(ctx,fmt(v,opts.xd??1),px,y+h+14,C.muted,"center",10);}
    for(let i=0;i<=ny;i++){const v=ymin+(ymax-ymin)*i/ny,py=Y(v);line(ctx,x,py,x+w,py,C.grid);text(ctx,fmt(v,opts.yd??2),x-7,py,C.muted,"right",10);}
    line(ctx,x,y+h,x+w,y+h,"#536a84");line(ctx,x,y,x,y+h,"#536a84");
    if(ymin<0&&ymax>0)line(ctx,x,Y(0),x+w,Y(0),"#6e829d",1);
    if(opts.xlabel)text(ctx,opts.xlabel,x+w,y+h+27,C.muted,"right",10);
    if(opts.ylabel)text(ctx,opts.ylabel,x,y-10,C.muted,"left",11,600);
    const clip=()=>{ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()};
    return{X,Y,clip,unclip:()=>ctx.restore(),rect};
}
function range(parent,id,label,min,max,step,value,unit="",digits=1,callback=()=>{}){
    const d=document.createElement("div");d.className="control";
    d.innerHTML='<div class="control-line"><label for="'+id+'">'+label+'</label><output id="'+id+'Out" for="'+id+'"></output></div><input id="'+id+'" type="range"><div class="limits"><span>'+fmt(min,digits)+'</span><span>'+fmt(max,digits)+'</span></div>';
    parent.append(d);const el=$(id);Object.assign(el,{min:String(min),max:String(max),step:String(step),value:String(value)});
    const update=()=>{$(id+"Out").textContent=fmt(+el.value,digits)+(unit?" "+unit:"")};
    update();el.addEventListener("input",()=>{update();callback()});
    return{el,update,set(v){el.value=String(v);update()},get(){return +el.value}};
}
function termUI(parent,prefix,count,kind,onchange){
    const out=[];
    for(let j=0;j<count;j++){
        const d=document.createElement("div");d.className="term";
        const q=kind==="angular"?'<div class="term-grid"><div class="control"><label for="'+prefix+j+'l">ℓ</label><select id="'+prefix+j+'l"></select></div><div class="control"><label for="'+prefix+j+'m">m</label><select id="'+prefix+j+'m"></select></div></div>':'<div class="control"><label for="'+prefix+j+'n">Numer stanu n</label><select id="'+prefix+j+'n"></select></div>';
        d.innerHTML='<div class="term-title">Składnik '+(j+1)+'</div>'+q;parent.append(d);
        const first=$(prefix+j+(kind==="angular"?"l":"n")),second=kind==="angular"?$(prefix+j+"m"):null;
        const choose=(el,lo,hi,v)=>{el.replaceChildren();for(let x=lo;x<=hi;x++){const o=document.createElement("option");o.value=String(x);o.textContent=String(x);el.append(o)}el.value=String(clamp(v,lo,hi))};
        if(kind==="angular"){choose(first,0,6,j?2:3);choose(second,-Number(first.value),Number(first.value),j===0?2:0)}
        else choose(first,1,8,j+1);
        first.addEventListener("change",()=>{if(second)choose(second,-Number(first.value),Number(first.value),Number(second.value));onchange()});
        second?.addEventListener("change",onchange);
        const amp=range(d,prefix+j+"a","Amplituda |c|",0,1,.05,j===0?1:0,"",2,onchange);
        const ph=range(d,prefix+j+"p","Faza arg(c)",-180,180,5,0,"°",0,onchange);
        out.push({get(){return {...(kind==="angular"?{l:+first.value,m:+second.value}:{n:+first.value}),amp:amp.get(),phase:rad(ph.get())}},set(a,b,c,e){if(second){first.value=String(a);choose(second,-a,a,b);amp.set(c);ph.set(e)}else{first.value=String(a);amp.set(b);ph.set(c)}}});
    }
    return out;
}
const camera=(yaw=.58,pitch=.32,zoom=1)=>({yaw,pitch,zoom});
function projection(cam,cx,cy,scale){
    const a=Math.cos(cam.yaw),b=Math.sin(cam.yaw),c=Math.cos(cam.pitch),d=Math.sin(cam.pitch);
    return v=>{const x=a*v[0]-b*v[1],s=b*v[0]+a*v[1],y=c*v[2]-d*s,z=d*v[2]+c*s;return[cx+scale*x,cy-scale*y,z]};
}
function orbitControl(id,cam,dirty,auto){
    const el=$(id);let drag=null;
    el.addEventListener("pointerdown",e=>{drag=[e.clientX,e.clientY];el.setPointerCapture?.(e.pointerId);if(auto)auto.checked=false});
    el.addEventListener("pointermove",e=>{if(!drag)return;cam.yaw+=(e.clientX-drag[0])*.009;cam.pitch=clamp(cam.pitch+(e.clientY-drag[1])*.009,-1.45,1.45);drag=[e.clientX,e.clientY];dirty()});
    const end=()=>{drag=null};el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);el.addEventListener("lostpointercapture",end);
    el.addEventListener("wheel",e=>{e.preventDefault();cam.zoom=clamp(cam.zoom*Math.exp(-e.deltaY*.0011),.6,1.6);dirty()},{passive:false});
    el.tabIndex=0;
    el.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","-"].includes(e.key))return;e.preventDefault();if(auto)auto.checked=false;if(e.key==="ArrowLeft")cam.yaw-=.12;if(e.key==="ArrowRight")cam.yaw+=.12;if(e.key==="ArrowUp")cam.pitch=clamp(cam.pitch+.12,-1.45,1.45);if(e.key==="ArrowDown")cam.pitch=clamp(cam.pitch-.12,-1.45,1.45);if(e.key==="+")cam.zoom=clamp(cam.zoom*1.1,.6,1.6);if(e.key==="-")cam.zoom=clamp(cam.zoom/1.1,.6,1.6);dirty()});
}
function scalar(re,im,mode){return mode==="density"?re*re+im*im:mode==="real"?Math.abs(re):mode==="imag"?Math.abs(im):Math.hypot(re,im)}
function hueColor(re,im,mode,max,light=1){
    if(mode==="phase")return "hsl("+((Math.atan2(im,re)+PI)/TAU*360)+", 72%, "+clamp(51*light,18,76)+"%)";
    const k=clamp(scalar(re,im,mode)/Math.max(max,1e-12),0,1);
    const positive=mode==="real"?re>=0:im>=0;
    if(mode==="density")return "hsl("+(220-60*k)+", "+(45+30*k)+"%, "+clamp((17+49*k)*light,10,75)+"%)";
    return "hsl("+(positive?163:267)+", 70%, "+clamp((20+38*k)*light,12,76)+"%)";
}
function makeMesh(terms,basis,mode,nt=30,np=52){
    const sample=[];let max=0,maxAbs=0;
    for(let j=0;j<=nt;j++)for(let k=0;k<=np;k++){
        const th=PI*j/nt,ph=TAU*k/np,[re,im]=angularWave(terms,th,ph,basis),a=scalar(re,im,mode);
        max=Math.max(max,a);maxAbs=Math.max(maxAbs,Math.hypot(re,im));sample.push({dir:vec(th,ph),re,im,a});
    }
    if(max<1e-10)return {verts:[],faces:[],max,maxAbs};
    const verts=sample.map(p=>p.dir.map(v=>v*p.a/max)),faces=[];
    for(let j=0;j<nt;j++)for(let k=0;k<np;k++){
        const i=j*(np+1)+k,ids=[i,i+1,i+np+2,i+np+1],theta=PI*(j+.5)/nt,phi=TAU*(k+.5)/np,[re,im]=angularWave(terms,theta,phi,basis);
        const a=verts[ids[0]],b=verts[ids[1]],c=verts[ids[3]],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=cross(u,v),mag=Math.hypot(...n)||1;
        const norm=n.map(v=>v/mag),direction=vec(theta,phi);if(dot(norm,direction)<0)norm.forEach((v,i)=>norm[i]=-v);
        faces.push({ids,re,im,norm});
    }
    return {verts,faces,max,maxAbs};
}
function renderMesh(id,mesh,cam,mode,hero=false){
    const f=canvas(id);if(!f)return;const {ctx,w,h}=f;
    const cy=hero?h*.45:h*.49,cx=w/2,sz=Math.min(w*(hero?.36:.43),h*.40)*cam.zoom;
    const p=projection(cam,cx,cy,sz);
    // Geometry reference: equator and meridians, fixed unit radius.
    const wire=[];
    for(const ax of [0,1,2]){
        const pts=[];for(let i=0;i<=90;i++){const u=TAU*i/90,v=[Math.cos(u),Math.sin(u),0];if(ax===1)[v[1],v[2]]=[v[2],v[1]];if(ax===2)[v[0],v[2]]=[v[2],v[0]];pts.push(p(v).slice(0,2))}
        poly(ctx,pts,"#314963",.85,[3,5]);
    }
    if(!hero)for(const [v,s]of [[[1.22,0,0],"x"],[[0,1.22,0],"y"],[[0,0,1.22],"z"]]){const e=p(v);line(ctx,cx,cy,e[0],e[1],"#506782",1);text(ctx,s,e[0],e[1]-7,C.muted,"center",12);}
    if(!mesh.faces.length){text(ctx,"Wybrana składowa jest równa zeru",cx,cy,C.muted,"center",13);return}
    const pp=mesh.verts.map(p),view=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch)];
    const list=mesh.faces.map(face=>({face,z:face.ids.reduce((s,i)=>s+pp[i][2],0)/4})).sort((a,b)=>a.z-b.z);
    ctx.lineJoin="round";ctx.lineWidth=.55;
    for(const {face} of list){const shade=.67+.36*Math.abs(dot(face.norm,view)),color=hueColor(face.re,face.im,mode,mesh.max,shade);
        ctx.beginPath();face.ids.forEach((i,k)=>k?ctx.lineTo(pp[i][0],pp[i][1]):ctx.moveTo(pp[i][0],pp[i][1]));ctx.closePath();ctx.fillStyle=color;ctx.strokeStyle=color;ctx.fill();ctx.stroke();
    }
}
const heroCam=camera(.3,.45,1.02),heroMesh=makeMesh([{l:3,m:2,re:1,im:0}],"complex","phase",26,44);
const hm={cam:camera(.55,.28,1),mesh:null,terms:[],basis:"complex",mode:"phase",dirty:true,mapDirty:true};
let hmUI;
function refreshHarmonic(){
    hm.terms=normalizeTerms(hmUI.map(t=>t.get()),t=>t.l+","+t.m);hm.basis=$("harmBasis").value;hm.mode=$("harmMode").value;
    hm.mesh=makeMesh(hm.terms,hm.basis,hm.mode);hm.dirty=true;hm.mapDirty=true;
    $("harmNorm").textContent=hm.terms.length?"1,0000":"0,0000";
    $("harmCoeffs").textContent=hm.terms.length?hm.terms.map(q=>"("+fmt(q.re,3)+(q.im>=0?" + ":" − ")+fmt(Math.abs(q.im),3)+"i) · Y("+q.l+", "+q.m+")").join("  +  "):"Ψ = 0";
    $("harmStatus").textContent=hm.terms.length?(hm.mesh.max<1e-10?"Wybrana składowa znika identycznie.":"Współczynniki znormalizowane w wybranej bazie."):"Stan zerowy nie jest stanem kwantowym. Ustaw niezerową kombinację.";
    const legend=$("harmLegend");
    legend.innerHTML=hm.mode==="phase"?'<span>−π</span><i class="color-gradient"></i><span>π</span>':hm.mode==="density"?'<span>0</span><i class="color-gradient" style="background:linear-gradient(90deg,#122240,#56e3ba)"></i><span>maks.</span>':'<span style="color:#b2a1ff">−</span><i class="color-gradient" style="background:linear-gradient(90deg,#9970e6,#17243c,#5be3cf)"></i><span style="color:#5be3cf">+</span>';
}
hmUI=termUI($("harmTerms"),"hc",3,"angular",refreshHarmonic);
function harmReset(preset=false){
    $("harmBasis").value="complex";$("harmMode").value="phase";$("harmNodes").checked=true;
    hmUI[0].set(preset?2:3,preset?0:2,1,0);hmUI[1].set(2,2,preset?.85:0,65);hmUI[2].set(3,-1,preset?.4:0,-40);Object.assign(hm.cam,camera(.55,.28,1));refreshHarmonic();
}
$("harmPreset").addEventListener("click",()=>harmReset(true));$("harmReset").addEventListener("click",()=>harmReset());
$("harmBasis").addEventListener("change",refreshHarmonic);$("harmMode").addEventListener("change",refreshHarmonic);
$("harmNodes").addEventListener("change",()=>hm.mapDirty=true);
$("harmAuto").checked=!reduced;
$("harmZoomIn").addEventListener("click",()=>{hm.cam.zoom=clamp(hm.cam.zoom*1.12,.6,1.6);hm.dirty=true});
$("harmZoomOut").addEventListener("click",()=>{hm.cam.zoom=clamp(hm.cam.zoom/1.12,.6,1.6);hm.dirty=true});
orbitControl("harmCanvas",hm.cam,()=>hm.dirty=true,$("harmAuto"));
function harmMap(){
    const f=canvas("harmMap");if(!f)return;const {ctx,w,h}=f,x=35,y=12,pw=w-48,ph=h-42;
    const cols=144,rows=96;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const [re,im]=angularWave(hm.terms,(j+.5)/rows*PI,(i+.5)/cols*TAU,hm.basis),a=scalar(re,im,hm.mode);
        ctx.fillStyle=$("harmNodes").checked&&a<.045*Math.max(hm.mesh.max,1e-10)?"#10141e":hueColor(re,im,hm.mode,hm.mesh.max);
        ctx.fillRect(x+i*pw/cols,y+j*ph/rows,pw/cols+.5,ph/rows+.5);
    }
    for(let i=0;i<=4;i++)text(ctx,["0","π/2","π","3π/2","2π"][i],x+pw*i/4,y+ph+13,C.muted,"center",10);
    text(ctx,"0",x-6,y,C.muted,"right",10);text(ctx,"π/2",x-6,y+ph/2,C.muted,"right",10);text(ctx,"π",x-6,y+ph,C.muted,"right",10);text(ctx,"φ",x+pw,y+ph+26,C.muted,"right",11);text(ctx,"θ",9,12,C.muted,"left",11);
    hm.mapDirty=false;
}
refreshHarmonic();

// Tunelowanie — rzeczywista integracja w czasie.
const tu={running:false,solver:null,history:[],acc:0,dirty:true,ended:false};
const tc={},tudef={V:8,width:1.2,gap:2,k:3.2,mass:1,sigma:1.2};
function tunParams(){const p={};for(const k in tc)p[k]=tc[k].get();p.double=$("tunType").value==="double";return p}
function tunRead(){
    const s=tu.solver,q=s.probabilities();
    $("tunTime").textContent="t = "+fmt(s.t);$("tunR").textContent=pct(q.L);$("tunM").textContent=pct(q.M);$("tunT").textContent=pct(q.R);
    $("tunRBar").style.width=pct(q.L);$("tunMBar").style.width=pct(q.M);$("tunTBar").style.width=pct(q.R);
    $("tunNorm").textContent=fmt(q.norm,7);$("tunEnergy").textContent=fmt(s.initialEnergy,3);
    $("tunError").textContent="|Δnorma| = "+Math.abs(q.norm-1).toExponential(2)+" · Δx = "+fmt(s.dx,2)+" · Δt = "+fmt(s.dt,3);
    $("tunPlay").disabled=tu.running;$("tunPause").disabled=!tu.running;$("tunStep").disabled=tu.running||tu.ended;
    return q;
}
function tunReset(){
    tu.running=false;tu.ended=false;tu.acc=0;
    tu.solver=new Tunnel(tunParams());tu.history=[{t:0,...tu.solver.probabilities()}];tu.dirty=true;tu.spectrumDirty=true;
    $("tunStatus").textContent="Pakiet gotowy do ewolucji.";
    const gapParent=tc.gap.el.parentElement;gapParent.hidden=$("tunType").value!=="double";
    tunRead();
}
for(const [id,label,lo,hi,st,value,unit,digits] of [
    ["V","Wysokość V₀",0,16,.25,8,"",2],["width","Szerokość bariery",.3,2.5,.1,1.2,"",1],["gap","Odstęp między barierami",.5,4,.1,2,"",1],
    ["k","Liczba falowa k₀",1,6,.1,3.2,"",1],["mass","Masa m",.6,3,.1,1,"",1],["sigma","Szerokość pakietu σ",.7,2,.1,1.2,"",1]
])tc[id]=range($("tunSliders"),"tun_"+id,label,lo,hi,st,value,unit,digits,tunReset);
$("tunType").addEventListener("change",tunReset);
$("tunPlay").addEventListener("click",()=>{if(tu.ended)tunReset();tu.running=true;tu.acc=0;$("tunStatus").textContent="Ewolucja numeryczna";tunRead()});
$("tunPause").addEventListener("click",()=>{tu.running=false;$("tunStatus").textContent="Pauza";tunRead()});
$("tunReset").addEventListener("click",tunReset);
$("tunStep").addEventListener("click",()=>{if(!tu.ended){tunAdvance(12);if(!tu.ended)$("tunStatus").textContent="Krok 0,072";tu.dirty=true}});
$("tunDefaults").addEventListener("click",()=>{$("tunType").value="single";for(const k in tc)tc[k].set(tudef[k]);tunReset()});
$("tunPreset").addEventListener("click",()=>{$("tunType").value="double";for(const k in tc)tc[k].set(({...tudef,V:9,width:.8,gap:2.5,k:3.1,sigma:2})[k]);tunReset()});
function tunAdvance(n){
    for(let j=0;j<n;j++){
        tu.solver.step();
        if(tu.solver.t>=12){tu.running=false;tu.ended=true;$("tunStatus").textContent="Osiągnięto t = 12.";break}
        if(j%8===0){const q=tu.solver.probabilities();if(q.edge>.001){tu.running=false;tu.ended=true;$("tunStatus").textContent="Stop: pakiet zbliża się do brzegu siatki.";break}}
    }
    const q=tunRead(),s=tu.solver,last=tu.history[tu.history.length-1];
    if(s.t-last.t>.05||tu.ended)tu.history.push({t:s.t,...q});
    tu.dirty=true;
}
function tunDraw(){
    const f=canvas("tunCanvas");if(!f)return;const{ctx,w,h}=f,s=tu.solver;
    const p=s.probabilities(),full=p.edge>.00001||s.t>4.5;
    const lo=full?-42:-24,hi=-lo;
    let max=.45;for(let j=0;j<s.N;j++)max=Math.max(max,(s.r[j]**2+s.i[j]**2)*1.15);
    const rect={x:48,y:29,w:w-105,h:h-67},a=axes(ctx,rect,lo,hi,0,max,{xlabel:"x",ylabel:"|ψ|²",xd:0,yd:2,nx:w<450?4:6});
    const vcap=Math.max(1,s.p.V,s.initialEnergy)*1.15,V=v=>rect.y+rect.h-v/vcap*rect.h;
    for(let j=0;j<=4;j++){const v=vcap*j/4;text(ctx,fmt(v,1),rect.x+rect.w+6,V(v),C.amber,"left",10)}
    text(ctx,"V",rect.x+rect.w+6,rect.y-10,C.amber,"left",11,650);
    a.clip();ctx.fillStyle="#be92ff22";ctx.fillRect(a.X(s.left),rect.y,a.X(s.right)-a.X(s.left),rect.h);
    const points=[],verts=[];
    for(let j=0;j<s.N;j++){points.push([a.X(s.x[j]),a.Y(s.r[j]**2+s.i[j]**2)]);if(j&&s.V[j]!==s.V[j-1])verts.push([a.X(s.x[j]),V(s.V[j-1])]);verts.push([a.X(s.x[j]),V(s.V[j])])}
    fillPoly(ctx,[[a.X(s.min),a.Y(0)],...points,[a.X(s.max),a.Y(0)]],"#5be3cf25");poly(ctx,points,C.cyan,2.1);poly(ctx,verts,C.amber,1.8);
    line(ctx,rect.x,V(s.initialEnergy),rect.x+rect.w,V(s.initialEnergy),C.violet,1.1,[5,5]);a.unclip();
    text(ctx,"E₀",rect.x+rect.w-6,Math.max(rect.y+10,V(s.initialEnergy)-10),C.violet,"right",10,650);
    const g=canvas("tunHistory");if(g){
        const {ctx,w,h}=g,b=axes(ctx,{x:40,y:18,w:w-54,h:h-48},0,12,0,1,{xlabel:"t",yd:1,xd:0,nx:4});
        b.clip();for(const [key,col]of [["L",C.cyan],["M",C.pink],["R",C.blue]])poly(ctx,tu.history.map(p=>[b.X(p.t),b.Y(p[key])]),col,2);b.unclip();
    }
    if(tu.spectrumDirty){
        const g=canvas("tunSpectrum");if(g){
            const {ctx,w,h}=g,Emax=Math.max(1,s.p.V*1.4,s.initialEnergy*1.35),b=axes(ctx,{x:40,y:20,w:w-56,h:h-56},0,Emax,0,1,{xlabel:"E",ylabel:"T(E)",nx:5,yd:1});
            const data=[];for(let j=0;j<=1100;j++){const E=Emax*j/1100;data.push([b.X(E),b.Y(stationaryTransmission(E,s.p))]);}
            b.clip();poly(ctx,data,C.cyan,1.9);line(ctx,b.X(s.initialEnergy),b.Y(0),b.X(s.initialEnergy),b.Y(1),C.violet,1.3,[5,4]);b.unclip();
            $("tunPlane").textContent="T(E₀) = "+pct(stationaryTransmission(s.initialEnergy,s.p));tu.spectrumDirty=false;
        }
    }
    tu.dirty=false;
}
tunReset();

// Nieskończona studnia.
const we={running:false,t:0,terms:[],L:3,dirty:true};
let wc,wt;
function wellReadReset(){
    we.running=false;we.t=0;we.L=wc.get();we.terms=normalizeTerms(wt.map(t=>t.get()),t=>String(t.n));we.dirty=true;
    $("wellSeek").value="0";wellStatus();
}
function wellStatus(){
    $("wellPlay").disabled=we.running||!we.terms.length;$("wellPause").disabled=!we.running;
    $("wellTime").textContent="t = "+fmt(we.t);$("wellSeek").value=String(we.t);
}
wc=range($("wellSliders"),"well_L","Szerokość L",1,6,.1,3,"",1,wellReadReset);
wt=termUI($("wellTerms"),"wc",3,"well",wellReadReset);
function wellPreset(eigen){
    wt[0].set(eigen?2:1,1,0);wt[1].set(2,eigen?0:.8,35);wt[2].set(3,0,0);wellReadReset();
}
$("wellPreset").addEventListener("click",()=>wellPreset(false));$("wellEigen").addEventListener("click",()=>wellPreset(true));
$("wellPlay").addEventListener("click",()=>{if(!we.terms.length)return;if(we.t>=25)we.t=0;we.running=true;wellStatus()});
$("wellPause").addEventListener("click",()=>{we.running=false;wellStatus()});
$("wellReset").addEventListener("click",()=>{we.running=false;we.t=0;we.dirty=true;wellStatus()});
$("wellSeek").addEventListener("input",()=>{we.running=false;we.t=+$("wellSeek").value;we.dirty=true;wellStatus()});
for(const id of ["wellReal","wellImag","wellMean"])$(id).addEventListener("change",()=>we.dirty=true);
function wellDraw(){
    const f=canvas("wellCanvas");if(!f)return;const {ctx,w,h}=f;
    const N=480,L=we.L,arr=[];let norm=0,mean=0;
    for(let j=0;j<=N;j++){const x=L*j/N,[r,i]=wellWave(we.terms,L,x,we.t),rho=r*r+i*i,weight=(j===0||j===N?.5:1)*L/N;arr.push({x,r,i,rho});norm+=rho*weight;mean+=x*rho*weight;}
    const bound=Math.max(.4,Math.sqrt(2/L)*we.terms.reduce((s,q)=>s+Math.hypot(q.re,q.im),0))*1.12;
    const topH=(h-99)*.46,lowH=h-99-topH,left=55,pw=w-72;
    const a=axes(ctx,{x:left,y:30,w:pw,h:topH},0,L,-bound,bound,{ylabel:"Re ψ   /   Im ψ",nx:4,yd:2});
    const b=axes(ctx,{x:left,y:topH+63,w:pw,h:lowH},0,L,0,bound*bound,{ylabel:"|ψ|²",xlabel:"x",nx:4,yd:2});
    a.clip();if($("wellReal").checked)poly(ctx,arr.map(v=>[a.X(v.x),a.Y(v.r)]),C.cyan,2);
    if($("wellImag").checked)poly(ctx,arr.map(v=>[a.X(v.x),a.Y(v.i)]),C.violet,1.8,[5,3]);a.unclip();
    b.clip();const density=arr.map(v=>[b.X(v.x),b.Y(v.rho)]);fillPoly(ctx,[[b.X(0),b.Y(0)],...density,[b.X(L),b.Y(0)]],"#5be3cf27");poly(ctx,density,C.cyan,2.2);
    if($("wellMean").checked&&norm>0)line(ctx,b.X(mean),b.Y(0),b.X(mean),b.Y(bound*bound),C.amber,1.5,[4,3]);b.unclip();
    text(ctx,"Re",w-94,12,C.cyan,"left",10,650);text(ctx,"Im",w-61,12,C.violet,"left",10,650);if($("wellMean").checked)text(ctx,"⟨x⟩",w-28,topH+52,C.amber,"right",10);
    if(!we.terms.length)text(ctx,"Ustaw niezerową kombinację stanów",w/2,h/2,C.amber,"center",12);
    $("wellNorm").textContent=fmt(norm,5);$("wellEnergy").textContent=we.terms.length?fmt(wellEnergyMean(we.terms,L),3):"—";$("wellX").textContent=we.terms.length?fmt(mean,3):"—";
    const g=canvas("wellLevels");if(g){const{ctx,w,h}=g,max=Math.max(4,...we.terms.map(q=>q.n)),row=(h-28)/max;
        for(let n=1;n<=max;n++){const q=we.terms.find(q=>q.n===n),prob=q?q.re*q.re+q.im*q.im:0,y=14+(n-.5)*row;
            text(ctx,"n = "+n,15,y,C.muted,"left",11);
            text(ctx,"E = "+fmt(wellEnergy(n,L),2),w<400?55:82,y,C.text,"left",11);
            const bx=w<400?137:160,bw=Math.max(30,w-bx-70);
            ctx.fillStyle="#28384d";ctx.fillRect(bx,y-4,bw,8);ctx.fillStyle=C.cyan;ctx.fillRect(bx,y-4,bw*prob,8);
            text(ctx,pct(prob),w-14,y,C.muted,"right",11,650);}
    }
    wellStatus();we.dirty=false;
}
wellPreset(false);

// Spin w polu magnetycznym.
const sp={running:false,t:0,cam:camera(.65,.3,1),dirty:true,nP:0,nM:0};
const sc={},spdef={B:1.5,btheta:25,bphi:55,theta:75,phi:0};
function spinState(){
    const theta=rad(sc.theta.get()),phi=rad(sc.phi.get()),B=vec(rad(sc.btheta.get()),rad(sc.bphi.get()));
    const r0=vec(theta,phi),r=bloch(r0,B,sc.B.get(),sp.t),axis=$("spinAxis").value;
    const n=axis==="B"?B:axis==="x"?[1,0,0]:axis==="y"?[0,1,0]:[0,0,1];
    return {r0,r,B,n,P:spinProbability(r,n)};
}
function spinCounts(){ $("spinCountP").textContent=sp.nP.toLocaleString("pl-PL");$("spinCountM").textContent=sp.nM.toLocaleString("pl-PL") }
function clearSpin(){sp.nP=sp.nM=0;spinCounts();sp.dirty=true}
function spinReset(){sp.running=false;sp.t=0;clearSpin();spinStatus()}
function spinStatus(){
    $("spinPlay").disabled=sp.running;$("spinPause").disabled=!sp.running;
    $("spinSeek").value=String(sp.t);$("spinTime").textContent="t = "+fmt(sp.t)+" ns";
}
for(const [id,label,lo,hi,step,value,unit,digits]of [
    ["B","Indukcja |B|",.1,5,.1,1.5,"mT",1],["btheta","Kierunek pola θᴮ",0,180,1,25,"°",0],["bphi","Kierunek pola φᴮ",0,360,1,55,"°",0],
    ["theta","Stan początkowy θ₀",0,180,1,75,"°",0],["phi","Stan początkowy φ₀",0,360,1,0,"°",0]
])sc[id]=range($("spinSliders"),"spin_"+id,label,lo,hi,step,value,unit,digits,spinReset);
$("spinDefaults").addEventListener("click",()=>{for(const k in sc)sc[k].set(spdef[k]);$("spinAxis").value="z";Object.assign(sp.cam,camera(.65,.3,1));spinReset()});
$("spinAxis").addEventListener("change",clearSpin);
$("spinPlay").addEventListener("click",()=>{if(sp.t>=100)sp.t=0;clearSpin();sp.running=true;spinStatus()});
$("spinPause").addEventListener("click",()=>{sp.running=false;spinStatus()});
$("spinReset").addEventListener("click",spinReset);
$("spinSeek").addEventListener("input",()=>{sp.running=false;sp.t=+$("spinSeek").value;clearSpin();spinStatus()});
function spinMeasure(n){
    sp.running=false;spinStatus();const P=spinState().P;
    for(let i=0;i<n;i++)if(Math.random()<P)sp.nP++;else sp.nM++;
    spinCounts();sp.dirty=true;
}
$("spinOne").addEventListener("click",()=>spinMeasure(1));$("spinMany").addEventListener("click",()=>spinMeasure(100));$("spinClear").addEventListener("click",clearSpin);
orbitControl("spinCanvas",sp.cam,()=>sp.dirty=true,$("spinAuto"));
function spinDraw(){
    const f=canvas("spinCanvas");if(!f)return;const {ctx,w,h}=f,s=spinState(),cx=w/2,cy=h/2,sz=Math.min(w,h)*.365*sp.cam.zoom,p=projection(sp.cam,cx,cy,sz);
    // Sfera Blocha: przezroczysta powierzchnia ze współrzędnymi geograficznymi.
    const grad=ctx.createRadialGradient(cx-sz*.27,cy-sz*.3,sz*.08,cx,cy,sz);grad.addColorStop(0,"#29466688");grad.addColorStop(1,"#122337aa");
    circle(ctx,cx,cy,sz,grad,"#5a7794",1.3);
    for(let j=1;j<8;j++){const pts=[];for(let k=0;k<=80;k++)pts.push(p(vec(PI*j/8,TAU*k/80)).slice(0,2));poly(ctx,pts,"#38526e",.8);}
    for(let j=0;j<6;j++){const pts=[];for(let k=0;k<=80;k++)pts.push(p(vec(TAU*k/80,PI*j/6)).slice(0,2));poly(ctx,pts,"#38526e",.8);}
    for(const [v,lab]of [[[1.2,0,0],"x"],[[0,1.2,0],"y"],[[0,0,1.23],"|0⟩"],[[0,0,-1.23],"|1⟩"]]){const e=p(v);line(ctx,cx,cy,e[0],e[1],"#6c86a3",1,[4,4]);text(ctx,lab,e[0],e[1],C.muted,"center",12,650)}
    const cone=[];for(let j=0;j<=120;j++)cone.push(p(bloch(s.r0,s.B,sc.B.get(),j/120*TAU/(-GAMMA_E*sc.B.get()*1e-12))).slice(0,2));
    poly(ctx,cone,C.amber,1.8,[3,3]);
    const b=p(s.B.map(v=>v*1.13)),n=p(s.n.map(v=>v*1.06)),r=p(s.r);
    line(ctx,cx,cy,n[0],n[1],C.blue,1,[3,4]);arrow(ctx,[cx,cy],b,C.violet,"B");arrow(ctx,[cx,cy],r,C.cyan,"r");circle(ctx,r[0],r[1],4,C.cyan,"#fff",.8);
    $("spinFreq").textContent=fmt(Math.abs(GAMMA_E)*sc.B.get()*1e-3/TAU/1e6,2);$("spinPlus").textContent=pct(s.P);$("spinMinus").textContent=pct(1-s.P);
    const g=canvas("spinSG");if(g){
        const {ctx,w,h}=g,x0=22,y0=h/2,boxX=w*.32,bw=w*.17,edge=w*.74,top=h*.25,bot=h*.75;
        line(ctx,x0,y0,boxX,y0,C.muted,2,[4,4]);ctx.fillStyle="#293b57";ctx.fillRect(boxX,y0-37,bw,74);text(ctx,"B′",boxX+bw/2,y0,C.text,"center",13,700);
        const start=boxX+bw;poly(ctx,[[start,y0],[w*.58,y0],[edge,top]],C.cyan,2);poly(ctx,[[start,y0],[w*.58,y0],[edge,bot]],C.violet,2);
        circle(ctx,edge,top,5,C.cyan);circle(ctx,edge,bot,5,C.violet);text(ctx,"+ℏ/2",w-10,top-12,C.cyan,"right",11,650);text(ctx,pct(s.P),w-10,top+7,C.muted,"right",11);text(ctx,"−ℏ/2",w-10,bot-12,C.violet,"right",11,650);text(ctx,pct(1-s.P),w-10,bot+7,C.muted,"right",11);
    }
    spinStatus();sp.dirty=false;
}
spinReset();

// Dwie szczeliny: rozkład Fraunhofera i próbkowanie zdarzeń detekcji.
const sl={running:false,dirty:true,setupDirty:true,dist:null,p:null,points:[],counts:new Uint32Array(256),total:0,acc:0,phase:0,limit:12000};
const dc={},sldef={lambda:.12,width:15,distance:80,screen:20,phase:0,window:200};
function slitRead(){const p={};for(const k in dc)p[k]=dc[k].get();p.phase=rad(p.phase);return p}
function slitStatus(){
    $("slitCount").textContent=sl.total.toLocaleString("pl-PL")+" / "+sl.limit.toLocaleString("pl-PL")+" zdarzeń";$("slitPlay").disabled=sl.running||sl.total>=sl.limit;$("slitPause").disabled=!sl.running;$("slitMany").disabled=sl.total>=sl.limit;
    const p=sl.p;
    $("slitFringe").textContent=fmt((p.lambda/p.distance)*p.screen*1000,2);
    $("slitLambda").textContent=fmt(p.lambda,3);
    $("slitFresnel").textContent=fmt((p.distance+p.width)**2*1e-18/(p.lambda*1e-9*p.screen*1e-3),4);
}
function slitReset(){
    sl.running=false;sl.p=slitRead();sl.dist=distribution(sl.p,2048);sl.points=[];sl.counts.fill(0);sl.total=0;sl.acc=0;sl.dirty=sl.setupDirty=true;slitStatus();
}
for(const [id,label,lo,hi,step,value,unit,digits] of [
    ["lambda","Długość fali λ",.05,.25,.005,.12,"nm",3],["width","Szerokość szczeliny a",5,30,1,15,"nm",0],["distance","Odległość środków d",40,120,1,80,"nm",0],
    ["screen","Odległość ekranu D",10,50,1,20,"mm",0],["phase","Faza względna δ",-180,180,5,0,"°",0],["window","Półszerokość okna",20,500,5,200,"µm",0]
])dc[id]=range($("slitSliders"),"slit_"+id,label,lo,hi,step,value,unit,digits,slitReset);
function slitAdd(n){
    n=Math.min(n,sl.limit-sl.total);
    for(let k=0;k<n;k++){
        const b=sampleBin(sl.dist),f=(b+Math.random())/sl.dist.n;
        sl.points.push([f,Math.random()]);sl.counts[Math.min(255,Math.floor(f*256))]++;sl.total++;
    }
    if(sl.total>=sl.limit)sl.running=false;
    sl.dirty=true;slitStatus();
}
$("slitPlay").addEventListener("click",()=>{sl.running=true;sl.acc=0;slitStatus()});
$("slitPause").addEventListener("click",()=>{sl.running=false;slitStatus()});
$("slitMany").addEventListener("click",()=>slitAdd(500));$("slitClear").addEventListener("click",slitReset);
$("slitDefaults").addEventListener("click",()=>{for(const k in dc)dc[k].set(sldef[k]);slitReset()});
$("slitWave").checked=!reduced;$("slitWave").addEventListener("change",()=>sl.setupDirty=true);
function slitSetup(){
    const f=canvas("slitSetup");if(!f)return;const{ctx,w,h}=f,p=sl.p;
    const wall=w*.29,screen=w*.83,cy=h*.50,sep=h*(.20+.12*(p.distance-40)/80),a=h*(.021+.042*(p.width-5)/25);
    for(let k=0;k<9;k++){const x=8+(k*22+sl.phase*4)%Math.max(20,wall-20);line(ctx,x,14,x,h-14,"#30657a",1)}
    ctx.fillStyle="#566c85";ctx.fillRect(wall-3,10,6,cy-sep/2-a/2-10);ctx.fillRect(wall-3,cy-sep/2+a/2,6,sep-a);ctx.fillRect(wall-3,cy+sep/2+a/2,6,h-10-cy-sep/2-a/2);
    ctx.save();ctx.beginPath();ctx.rect(wall+2,0,screen-wall,h);ctx.clip();
    for(let j=0;j<2;j++){const y=cy+(j?1:-1)*sep/2;for(let k=0;k<22;k++){const r=k*18+(sl.phase*5+(j?0:p.phase/TAU*18)+18)%18;if(r<=0)continue;ctx.beginPath();ctx.arc(wall,y,r,-PI/2,PI/2);ctx.strokeStyle=j?"#b2a1ff6b":"#5be3cf79";ctx.lineWidth=1.1;ctx.stroke()}}
    ctx.restore();line(ctx,screen,10,screen,h-10,"#99aec4",1.5);
    for(let i=0;i<h-20;i++){const y=(i/(h-20)*2-1)*p.window,prob=intensity(y,p);ctx.fillStyle="rgba(91,227,207,"+(.08+.9*prob)+")";ctx.fillRect(screen+2,10+i,Math.min(w-screen-9,28)*prob+2,1.2)}
    text(ctx,"fala padająca",Math.max(10,wall/2),13,C.muted,"center",10);text(ctx,"S₁",wall+8,cy-sep/2-11,C.cyan,"left",11,650);text(ctx,"S₂",wall+8,cy+sep/2+11,C.violet,"left",11,650);
    text(ctx,"ekran",Math.min(w-8,screen+3),h-8,C.text,"right",10);
    sl.setupDirty=false;
}
function slitDraw(){
    const f=canvas("slitScreen");if(!f)return;const {ctx,w,h}=f;
    const x=35,y=12,pw=w-49,ph=h-36;ctx.fillStyle="#09121d";ctx.fillRect(x,y,pw,ph);
    ctx.fillStyle="#9fe4df94";const dsize=sl.total>5000?1.7:2.5;for(const [u,v]of sl.points)ctx.fillRect(x+u*pw-dsize/2,y+v*ph-dsize/2,dsize,dsize);
    for(let i=0;i<=4;i++)text(ctx,fmt((i/2-1)*sl.p.window,0),x+pw*i/4,y+ph+13,C.muted,"center",10);
    const g=canvas("slitPlot");if(g){
        const{ctx,w,h}=g,d=sl.dist,n=sl.counts.length,dx=2*sl.p.window/n;
        const nominal=d.total*d.dx,maxD=Math.max(1e-9,...d.weights.map(v=>v/nominal));
        let ymax=maxD*1.15;
        if(sl.total>0)for(let i=0;i<n;i++)ymax=Math.max(ymax,sl.counts[i]/sl.total/dx*1.12);
        const a=axes(ctx,{x:48,y:25,w:w-64,h:h-65},-sl.p.window,sl.p.window,0,ymax,{xlabel:"y [µm]",ylabel:"p(y) [1/µm]",xd:0,yd:3,nx:4});
        a.clip();if(sl.total){ctx.fillStyle="#8ca9ff65";for(let i=0;i<n;i++){const v=sl.counts[i]/sl.total/dx,x=a.X(-sl.p.window+i*dx),y=a.Y(v);ctx.fillRect(x,y,a.X(-sl.p.window+(i+1)*dx)-x,a.Y(0)-y);}}
        const theory=[];for(let i=0;i<=600;i++){const y=(i/300-1)*sl.p.window;theory.push([a.X(y),a.Y(intensity(y,sl.p)/nominal)])}poly(ctx,theory,C.cyan,2);a.unclip();
        text(ctx,"model",w-111,12,C.cyan,"left",10,650);text(ctx,"dane",w-53,12,C.blue,"left",10,650);
    }
    sl.dirty=false;
}
slitReset();

// Nawigacja, pełny ekran, aktualizowanie widocznych wykresów.
const modules=["harmoniki","tunel","studnia","spin","interferencja"];
let active="harmoniki",heroVisible=true;
function pauseAll(){if(tu.running){tu.running=false;$("tunStatus").textContent="Pauza (zmiana modułu)";tunRead()}we.running=false;wellStatus();sp.running=false;spinStatus();sl.running=false;slitStatus()}
function dirtyAll(){hm.dirty=hm.mapDirty=tu.dirty=tu.spectrumDirty=we.dirty=sp.dirty=sl.dirty=sl.setupDirty=true}
function selectModule(id,scroll=false){
    if(!modules.includes(id))return;
    if(id!==active)pauseAll();active=id;$("mobileNav").value=id;
    modules.forEach(m=>$(m).hidden=m!==id);
    $$("[data-module]").forEach(a=>{const on=a.dataset.module===id;a.classList.toggle("active",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
    dirtyAll();
    if(scroll)requestAnimationFrame(()=>{$(id).scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"})});
}
$$("[data-module]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();const id=a.dataset.module;history.pushState(null,"","#"+id);selectModule(id,true)}));
$("mobileNav").addEventListener("change",()=>{const id=$("mobileNav").value;history.pushState(null,"","#"+id);selectModule(id,true)});
$$("[data-controls]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.controls).querySelector(".control-card").scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"})));
$$(".return-plot").forEach(b=>b.addEventListener("click",()=>b.closest(".module").querySelector(".sim-content").scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"})));
$$("[data-go]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();const id=a.dataset.go;history.pushState(null,"","#"+id);selectModule(id,false);$("laboratorium").scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"})}));
function hashChanged(){const id=decodeURIComponent(location.hash.slice(1));if(modules.includes(id))selectModule(id,true)}
window.addEventListener("hashchange",hashChanged);window.addEventListener("popstate",hashChanged);
function exitExpanded(){for(const el of $$(".expanded"))el.classList.remove("expanded");document.body.classList.remove("modal-lock");$$(".fullscreen").forEach(b=>b.textContent="⛶ Pełny ekran");dirtyAll()}
$$(".fullscreen").forEach(b=>b.addEventListener("click",async()=>{
    const el=$(b.dataset.full);
    if(document.fullscreenElement){try{await document.exitFullscreen()}catch(err){}return}
    if(el.classList.contains("expanded")){exitExpanded();return}
    try{if(el.requestFullscreen){await el.requestFullscreen();return}}catch(err){}
    el.classList.add("expanded");document.body.classList.add("modal-lock");b.textContent="× Zamknij pełny ekran";dirtyAll();
}));
document.addEventListener("fullscreenchange",()=>{$$(".fullscreen").forEach(b=>b.textContent=document.fullscreenElement=== $(b.dataset.full)?"× Zamknij pełny ekran":"⛶ Pełny ekran");dirtyAll()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")exitExpanded()});
window.addEventListener("resize",dirtyAll);
if(typeof ResizeObserver!=="undefined"){const ro=new ResizeObserver(dirtyAll);$$("canvas").forEach(c=>ro.observe(c))}
if(typeof IntersectionObserver!=="undefined"){new IntersectionObserver(es=>{heroVisible=es[0].isIntersecting;if(heroVisible)lastHero=-1000}).observe($("heroCanvas"))}
let last=0,lastHero=-1000,lastHarm=-1000,lastSim=-1000,lastSetup=-1000;
function tick(now){
    const dt=last?Math.min(.08,(now-last)/1000):0;last=now;
    if(heroVisible&&now-lastHero>(reduced?1500:43)){if(!reduced)heroCam.yaw+=Math.min(.1,(now-lastHero)/1000)*.24;renderMesh("heroCanvas",heroMesh,heroCam,"phase",true);lastHero=now;}
    if(active==="harmoniki"){
        if($("harmAuto").checked){hm.cam.yaw+=dt*.32;if(now-lastHarm>38)hm.dirty=true}
        if(hm.dirty&&now-lastHarm>28){renderMesh("harmCanvas",hm.mesh,hm.cam,hm.mode);hm.dirty=false;lastHarm=now}
        if(hm.mapDirty)harmMap();
    }else if(active==="tunel"){
        if(tu.running){tu.acc+=dt*Number($("tunSpeed").value)*1.4;const n=Math.min(40,Math.floor(tu.acc/tu.solver.dt));if(n>0){tu.acc-=n*tu.solver.dt;tunAdvance(n)}}
        if(tu.dirty&&now-lastSim>25){tunDraw();lastSim=now}
    }else if(active==="studnia"){
        if(we.running){we.t=Math.min(25,we.t+dt*1.25);if(we.t>=25)we.running=false;we.dirty=true}
        if(we.dirty&&now-lastSim>25){wellDraw();lastSim=now}
    }else if(active==="spin"){
        if(sp.running){sp.t=Math.min(100,sp.t+dt*5);if(sp.t>=100)sp.running=false;sp.dirty=true}
        if($("spinAuto").checked){sp.cam.yaw+=dt*.35;sp.dirty=true}
        if(sp.dirty&&now-lastSim>25){spinDraw();lastSim=now}
    }else if(active==="interferencja"){
        if(sl.running){sl.acc+=dt*Number($("slitRate").value);const n=Math.floor(sl.acc);if(n){sl.acc-=n;slitAdd(n)}}
        if($("slitWave").checked){sl.phase=(sl.phase+dt*8)%360;if(now-lastSetup>42)sl.setupDirty=true}
        if(sl.setupDirty){slitSetup();lastSetup=now}
        if(sl.dirty&&now-lastSim>30){slitDraw();lastSim=now}
    }
    requestAnimationFrame(tick);
}
selectModule(modules.includes(location.hash.slice(1))?location.hash.slice(1):"harmoniki");
requestAnimationFrame(tick);
