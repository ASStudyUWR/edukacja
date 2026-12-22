/* QuantumLab — modele matematyczne, niezależne od warstwy graficznej. */
(function(root){
"use strict";
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const factorial=n=>{let v=1;for(let i=2;i<=n;i++)v*=i;return v};
function legendre(l,m,x){
    x=clamp(x,-1,1); let p=1;
    for(let i=1;i<=m;i++)p*=-(2*i-1)*Math.sqrt(Math.max(0,1-x*x));
    if(l===m)return p;
    let q=(2*m+1)*x*p;
    if(l===m+1)return q;
    for(let n=m+2;n<=l;n++){const r=((2*n-1)*x*q-(n+m-1)*p)/(n-m);p=q;q=r;}
    return q;
}
function harmonic(l,m,theta,phi,basis="complex"){
    const k=Math.abs(m), c=Math.sqrt((2*l+1)/(4*PI)*factorial(l-k)/factorial(l+k))*legendre(l,k,Math.cos(theta));
    const re=c*Math.cos(k*phi), im=c*Math.sin(k*phi);
    if(basis==="real")return [m===0?re:Math.SQRT2*(m>0?re:im),0];
    return m>=0?[re,im]:[(k%2?-1:1)*re,(k%2?1:-1)*im];
}
// Ortonormalna baza; składniki o tym samym indeksie łączymy przed normowaniem.
function normalizeTerms(terms,key){
    const map=new Map();
    for(const t of terms){const k=key(t);let v=map.get(k);if(!v){v={...t,re:0,im:0};map.set(k,v)}v.re+=t.amp*Math.cos(t.phase);v.im+=t.amp*Math.sin(t.phase);}
    const raw=[...map.values()],norm=Math.sqrt(raw.reduce((s,t)=>s+t.re*t.re+t.im*t.im,0));
    if(norm<1e-10)return [];
    return raw.filter(t=>Math.hypot(t.re,t.im)>1e-12).map(t=>({...t,re:t.re/norm,im:t.im/norm}));
}
function angularWave(terms,theta,phi,basis){
    let re=0,im=0;
    for(const t of terms){const [a,b]=harmonic(t.l,t.m,theta,phi,basis);re+=t.re*a-t.im*b;im+=t.re*b+t.im*a;}
    return [re,im];
}
function wellEnergy(n,L){return n*n*PI*PI/(2*L*L)}
function wellWave(terms,L,x,t){
    if(x<=0||x>=L)return [0,0];
    let re=0,im=0;
    for(const q of terms){const E=wellEnergy(q.n,L),a=Math.sqrt(2/L)*Math.sin(q.n*PI*x/L),c=Math.cos(E*t),s=Math.sin(E*t);re+=a*(q.re*c+q.im*s);im+=a*(q.im*c-q.re*s);}
    return [re,im];
}
function wellEnergyMean(terms,L){return terms.reduce((a,t)=>a+(t.re*t.re+t.im*t.im)*wellEnergy(t.n,L),0)}
const vec=(theta,phi)=>[Math.sin(theta)*Math.cos(phi),Math.sin(theta)*Math.sin(phi),Math.cos(theta)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Elektron: γ_e < 0; H = -γ_e B·S, zatem d r/dt = (-γ_e B) × r.
const GAMMA_E=-1.76085962784e11;
function bloch(initial,axis,BmT,tNs){
    const a=-GAMMA_E*BmT*1e-3*tNs*1e-9,c=Math.cos(a),s=Math.sin(a),q=dot(initial,axis),u=cross(axis,initial);
    return initial.map((r,i)=>r*c+u[i]*s+axis[i]*q*(1-c));
}
function spinProbability(r,axis){return clamp((1+dot(r,axis))/2,0,1)}
function sinc(x){return Math.abs(x)<1e-8?1:Math.sin(x)/x}
function intensity(yUm,p){
    const lambda=p.lambda*1e-9,a=p.width*1e-9,d=p.distance*1e-9,D=p.screen*1e-3,y=yUm*1e-6;
    const sinTheta=y/Math.hypot(D,y);
    return sinc(PI*a*sinTheta/lambda)**2*Math.cos(PI*d*sinTheta/lambda+p.phase/2)**2;
}
function distribution(p,n=400){
    const lo=-p.window,dx=2*p.window/n,weights=[],cdf=[];let total=0;
    for(let i=0;i<n;i++){const w=intensity(lo+(i+.5)*dx,p);weights.push(w);total+=w;cdf.push(total)}
    return {lo,dx,weights,cdf,total,n};
}
function sampleBin(d,r=Math.random()){
    let a=0,b=d.n-1;const target=r*d.total;
    while(a<b){const m=(a+b)>>1;if(d.cdf[m]<target)a=m+1;else b=m}return a;
}
// Transmisja stacjonarnej fali płaskiej przez prostokątne odcinki potencjału.
function stationaryTransmission(E,p){
    if(E<=0)return p.V===0?1:0;
    const k=Math.sqrt(2*p.mass*E);
    function transfer(V,L){
        const q2=2*p.mass*(E-V);
        if(Math.abs(q2)<1e-10)return [1,L,0,1];
        const q=Math.sqrt(Math.abs(q2));
        if(q2>0){const c=Math.cos(q*L),s=Math.sin(q*L);return [c,s/q,-q*s,c]}
        const c=Math.cosh(q*L),s=Math.sinh(q*L);return [c,s/q,q*s,c];
    }
    function mul(a,b){return [a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3]]}
    const M=transfer(p.V,p.width),t=p.double?mul(M,mul(transfer(0,p.gap),M)):M;
    return clamp(4/((t[0]+t[3])**2+(k*t[1]-t[2]/k)**2),0,1);
}
// Crank–Nicolson dla H = -(1/2m) ∂²_x + V(x), ℏ=1, warunki Dirichleta na końcach siatki.
class Tunnel {
    constructor(p){
        this.p={...p};this.N=1201;this.min=-42;this.max=42;this.dx=(this.max-this.min)/(this.N-1);this.dt=.006;
        this.x=Float64Array.from({length:this.N},(_,i)=>this.min+i*this.dx);
        this.V=new Float64Array(this.N);this.r=new Float64Array(this.N);this.i=new Float64Array(this.N);
        this.dr=new Float64Array(this.N);this.di=new Float64Array(this.N);
        this.ir=new Float64Array(this.N);this.ii=new Float64Array(this.N);this.cr=new Float64Array(this.N);this.ci=new Float64Array(this.N);
        this.t=0;
        this.left=p.double?-p.gap/2-p.width:-p.width/2;this.right=-this.left;
        for(let j=1;j<this.N-1;j++){
            const x=this.x[j],a=Math.exp(-((x+12)**2)/(4*p.sigma*p.sigma));
            this.r[j]=a*Math.cos(p.k*x);this.i[j]=a*Math.sin(p.k*x);
            this.V[j]=p.double?((Math.abs(x)>=p.gap/2&&Math.abs(x)<=p.gap/2+p.width)?p.V:0):(Math.abs(x)<=p.width/2?p.V:0);
        }
        let norm=0;for(let j=1;j<this.N-1;j++)norm+=(this.r[j]**2+this.i[j]**2)*this.dx;
        norm=Math.sqrt(norm);for(let j=1;j<this.N-1;j++){this.r[j]/=norm;this.i[j]/=norm;}
        this.off=-1/(2*p.mass*this.dx*this.dx);this.q=this.dt*this.off/2;this.diag=1/(p.mass*this.dx*this.dx);
        // A off-diagonal=i*q, A diagonal=1+i*dt*Hjj/2.
        for(let j=1;j<this.N-1;j++){
            const a=1+this.q*this.ci[j-1],b=this.dt*(this.diag+this.V[j])/2-this.q*this.cr[j-1],den=a*a+b*b;
            this.ir[j]=a/den;this.ii[j]=-b/den;
            this.cr[j]=-this.q*this.ii[j];this.ci[j]=this.q*this.ir[j];
        }
        this.initialEnergy=this.energy();
    }
    energy(){
        let E=0;
        for(let j=1;j<this.N;j++){
            E+=((this.r[j]-this.r[j-1])**2+(this.i[j]-this.i[j-1])**2)/(2*this.p.mass*this.dx);
            E+=this.V[j]*(this.r[j]**2+this.i[j]**2)*this.dx;
        }
        return E;
    }
    step(){
        const N=this.N,r=this.r,i=this.i,dr=this.dr,di=this.di,q=this.q;
        for(let j=1;j<N-1;j++){
            const d=this.dt*(this.diag+this.V[j])/2;
            let a=r[j]+d*i[j]+q*(i[j-1]+i[j+1])+q*di[j-1];
            let b=i[j]-d*r[j]-q*(r[j-1]+r[j+1])-q*dr[j-1];
            dr[j]=a*this.ir[j]-b*this.ii[j];di[j]=a*this.ii[j]+b*this.ir[j];
        }
        for(let j=N-2;j>=1;j--){
            r[j]=dr[j]-(this.cr[j]*r[j+1]-this.ci[j]*i[j+1]);
            i[j]=di[j]-(this.cr[j]*i[j+1]+this.ci[j]*r[j+1]);
        }
        this.t+=this.dt;
    }
    probabilities(){
        let L=0,M=0,R=0,edge=0;
        for(let j=1;j<this.N-1;j++){const v=(this.r[j]**2+this.i[j]**2)*this.dx,x=this.x[j];if(x<this.left)L+=v;else if(x>this.right)R+=v;else M+=v;if(Math.abs(x)>36)edge+=v;}
        return {L,M,R,norm:L+M+R,edge};
    }
}
const api={PI,TAU,clamp,legendre,harmonic,normalizeTerms,angularWave,wellEnergy,wellWave,wellEnergyMean,vec,dot,cross,bloch,spinProbability,GAMMA_E,sinc,intensity,distribution,sampleBin,stationaryTransmission,Tunnel};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.Q=api;
})(typeof globalThis!=="undefined"?globalThis:this);
