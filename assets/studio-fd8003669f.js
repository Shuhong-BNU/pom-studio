const D=JSON.parse(new TextDecoder().decode(cache.data));
const encoded=cache.stage;
const evidence=cache.evidence;
const rawIDs=cache.rawIDs;
'use strict'
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)]
const TAU=Math.PI*2,rad=Math.PI/180, min=Math.min,max=Math.max, abs=Math.abs, round=Math.round, clamp=(x,a,b)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t
const zero=n=>String(n).padStart(2,'0'),idName=i=>zero(i+1)
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), midpoint=(a,b,t=.5)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
function bytes(s){if(s instanceof Uint8Array)return s;let data=atob(s),v=new Uint8Array(data.length);for(let i=0;i<v.length;i++)v[i]=data.charCodeAt(i);return v}
const packed=new Int16Array(bytes(encoded).buffer),TOTAL=124.10,BASE=5.72,LAST=2959,PEOPLE=Array.from({length:14},(_,i)=>i)
function fmt(t,short=false){const c=round(max(0,t)*100);return zero(Math.floor(c/6000))+':'+zero(Math.floor(c/100)%60)+(short?'':'.'+zero(c%100))}
const frame=t=>clamp(round((t-BASE)*25),0,LAST)
const planned=new Int16Array(bytes(cache.planned).buffer),adapted=bytes(cache.adapted)
function locationAt(f,i,raw){
 let p=(f*14+i)*2
 return S.ideal?[planned[p]*.1,planned[p+1]*.1]:[raw[3],raw[4]]
}
function sample(f,i){const o=(f*14+i)*45;return packed.subarray(o,o+45)}
function poseAt(t,i,observed=false){
 if(t<BASE-.001)return null
 const u=clamp((t-BASE)*25,0,LAST),f=round(u),a=sample(f,i),b=sample(f+(f>u?-1:f<u?1:0),i)
 if(!a[0]||(!S.assist&&!observed&&a[0]>2))return null
 const w=b[0]&&b[0]!=7&&a[0]!=7?abs(u-f):0,get=j=>mix(a[j],b[j],w)
 const p={i,time:t,k:a[0],cx:get(1),cy:get(2),X:get(3),Z:get(4),ground:get(5),size:get(6),yaw:a[7],level:a[8],flags:a[9],energy:a[10],q:a[11],mask:a[44],points:[],raw:a}
 if(S.ideal&&!observed){
  let j=(f*14+i)*2,l=j+(f>u?-28:f<u?28:0),k=j*1.5
  p.ideal=true;p.X=mix(planned[j],planned[l],w)*.1;p.Z=mix(planned[j+1],planned[l+1],w)*.1
  p.event=D.changes.arms[adapted[k]-1];p.power=adapted[k+1]/255;p.feet=adapted[k+2]
  if(t>=121.04&&i===6){if(!S.assist)return null;p.k=7;p.yaw=999;p.level=0}
  if(S.roles&&p.k===7&&S.assist){
   const idx=f*14+i,r=D.roles.poses[idx]
   if(r){
    p.role=r;p.k=8;p.level=0;p.power=1;p.event=D.roles.groups[r[0]];p.feet=r[1]
    p.adjacent=D.roles.poses[idx+(f>u?-14:14)];p.interp=Math.abs(u-f)
   }
  }
  if(p.event&&p.power>.90){p.yaw=p.event.angle;if(p.feet===1||p.feet===2||p.feet===6)p.level=0;if(p.feet===5)p.level=1;if(p.feet===7){const u=Math.abs(Math.cos((t-88.92)*Math.PI/.8));p.level=u>.66?7:0}}
 }
 if(p.k===7)return p
 if(p.role){
  let fig=M.pose(p)
  p.points=fig.points.map(v=>[p.cx+v[0]*p.size/16.4,p.ground-v[1]*p.size/16.4])
  return p
 }
 for(let j=0;j<15;j++){
  let l=14+j*2
  p.points[j]=j>=13&&!a[l]?null:[(j>=13&&!b[l]?a[l]:get(l))/2,(j>=13&&!b[l]?a[l+1]:get(l+1))/2]
 }
 return p
}
function scene(t,obs=false){return PEOPLE.map(i=>poseAt(t,i,obs))}
const names=['无定位','姿态检测','光流辅助','侧翻描画','滚翻示意','低位描画','短时补间','遮挡示意','同组示范']
const levels=['站立','低位','俯身','跨跳','托举上层','侧手翻','滚翻','抬腿']
const faceNames=['正面','右前','向右','右后','背面','左后','向左','左前']
function facing(p){return !p||p.yaw===999?'朝向不明':p.yaw===998?'低头':faceNames[(round(p.yaw/45)+8)%8]}
function arm(p,l){
 if(!p||p.k===7||p.k===4||p.k===5||p.mask&(1<<(5+l)))return '待核'
 const a=p.points[1+l],b=p.points[5+l],h=(a[1]-b[1])/p.size
 const e=p.points[3+l],v=(len(a,e)+len(b,e))/max(1,len(a,b))
 if(v>1.29&&abs(h)<.21)return '屈臂'
 return h>.247?'高举':h>.09?'斜上':h<-.26?'下垂':h<-.135?'斜下':len(a,b)/p.size>.226?'平伸':'屈臂'
}
const S={roles:false,ideal:true,ghost:false,mode:'body',view:'solo',id:5,nums:true,trace:false,balls:false,assist:true,az:-.12,el:.42,zoom:1,x:0,y:0,compare:false,beatView:'one',t:17.72,bpm:150,origin:6.52,loop:null,mark:null}
function surface(canvas,ratio=clamp(window.devicePixelRatio||1,1.75,2.3)){
 let w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return null
 let W=round(w*ratio),H=round(h*ratio)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 let c=canvas.getContext('2d');c.setTransform(W/w,0,0,H/h,0,0);c.clearRect(0,0,w,h)
 c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle'
 return {c,w,h}
}
function txt(c,x,y,s,size,col,weight=500,align='center'){
 c.fillStyle=col;c.font=weight+' '+size+'px "PingFang SC",system-ui,sans-serif';c.textAlign=align;c.fillText(s,x,y)
}
function line(c,a,b,color,l=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=l;c.stroke()}
function circle(c,x,y,r,fill,stroke,l=1){
 c.beginPath();c.arc(x,y,max(.01,r),0,TAU)
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
}
function box(c,x,y,w,h,r,b,stroke=null,l=1){
 c.beginPath();c.roundRect(x,y,w,h,r)
 if(b){c.fillStyle=b;c.fill()}if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}
}
function polygon(c,arr,fill,stroke,l=1){c.beginPath();arr.forEach((v,j)=>j?c.lineTo(...v):c.moveTo(...v));c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}}
function arrow(c,x,y,dx,dy,r,col){
 const n=Math.hypot(dx,dy)||1;dx/=n;dy/=n
 const a=r+max(4,r*.6)
 polygon(c,[[x+dx*a,y+dy*a],[x+(dx-dy*.37)*r,y+(dy+dx*.37)*r],[x+(dx+dy*.37)*r,y+(dy-dx*.37)*r]],col)
}
function marker(c,p,x,y,r,{chosen=false,light=false,num=true,sphere=false,az=0,el=1.57,showDir=true}={}){
 let ghost=p.k===7,warn=p.k>1,col=chosen?(light?'#c34c17':'#ffad72'):(light?'#126755':'#9aefd6')
 c.save()
 if(p.role)circle(c,x,y,r+2,null,light?'#bd6513':'#ffca59',2)
 if(chosen){circle(c,x,y,r+3,null,light?'#ea996d':'#ffc398',1.1)}
 if(showDir&&abs(p.yaw)<800){
  let a=p.yaw*rad+az
  arrow(c,x,y,Math.sin(a),Math.cos(a)*max(.5,Math.sin(el)),r+1.1,col)
 }
 let fill=col
 if(sphere&&!ghost){let g=c.createRadialGradient(x-r*.35,y-r*.42,r*.06,x,y,r*1.14)
  g.addColorStop(0,chosen?'#ffebc4':'#edfff3');g.addColorStop(.56,col);g.addColorStop(1,chosen?'#ac4d12':'#277563');fill=g}
 if(warn&&r>4)c.setLineDash([2.5,2])
 circle(c,x,y,r,ghost?(light?'#f7faf8':'#203138'):fill,ghost?col:warn?(light?'#b18b54':'#ffe3af'):(light?'#ffffff':'#0d3f3b'),ghost?1.4:1)
 c.setLineDash([])
 if(num&&r>4.3)txt(c,x,y+.35,idName(p.i),r*1.01,ghost?col:light?'white':'#102c29',740)
 if(showDir&&p.yaw===998)circle(c,x,y+r+3,1.7,col)
 if(showDir&&p.yaw===999&&!ghost&&num)txt(c,x+r+3,y-r*.86,'?',max(8,r*.77),col,700)
 c.restore()
}
function pom(c,a,r,light=false){
 if(!a)return
 c.save();c.translate(...a)
 if(r<2.8){circle(c,0,0,r,light?'#269256':'#b4ec78');c.restore();return}
 const points=[]
 for(let i=0;i<32;i++){let ang=i*TAU/32,d=(i%2?.63:.94+.09*Math.cos(i*3.3))*r;points.push([Math.cos(ang)*d,Math.sin(ang)*d])}
 polygon(c,points,light?'#159565':'#aeef68',light?'#0e8450':'#d5ffab',max(.45,r*.112))
 for(let i=0;i<8;i++){let u=i*.785+.12;line(c,[Math.cos(u)*r*.28,Math.sin(u)*r*.28],[Math.cos(u)*r*.71,Math.sin(u)*r*.71],light?'#79d4a1':'#67b551',r*.105)}
 c.restore()
}
// Common, normalized body. Only the two image axes are measured. Depth is a pose cue for the orbit view.
function joints(p){
 if(p.ideal&&p.k!==7){let f=M.pose(p);if(f)return f.points.map((a,j)=>j>=13&&!p.points[j]?null:a.map(v=>v*8.235))}

 let k=p.points,sc=132/p.size
 let a=k.map(v=>v?[(v[0]-p.cx)*sc,(p.ground-v[1])*sc,0]:null)
 let yaw=p.yaw<800?p.yaw*rad:0,sn=Math.sin(yaw),cs=Math.cos(yaw)
 const lift=p.level===4||p.level===3||p.level===5
 let floor=min(a[11][1],a[12][1])
 const adjust=(!lift&&p.level!==6&&floor>-14&&floor<12)?-floor:0
 a.forEach(x=>{if(x)x[1]+=adjust+3.3})
 let midS=midpoint(a[1],a[2]),midH=midpoint(a[7],a[8])
 const head=a[0];let neck=len(head,midS)
 if(neck>24){a[0]=midpoint(midS,head,22/neck);a[0][2]=0}
 // Bound implausible limb outliers. Retain foreshortening.
 for(const [j,m,lim] of [[7,9,38],[8,10,38],[9,11,38],[10,12,38],[1,3,29],[2,4,29],[3,5,30],[4,6,30]]){
  let d=len(a[j],a[m])
  if(d>lim){a[m]=midpoint(a[j],a[m],lim/d);a[m][2]=0}
 }
 const bend=clamp(1-len(midS,midH)/37,0,1)
 let zoff=p.level===2||p.level===1?bend*26:0
 a[0][2]=zoff+cs*4;a[0][0]-=sn*2
 for(let j=0;j<2;j++){
  let z=j?-1:1
  a[j+1][2]=zoff-sn*z*11.6;a[j+7][2]=-sn*z*6.7
  let el=a[3+j],hand=a[5+j],shoulder=a[j+1],hip=a[j+7],knee=a[j+9],foot=a[j+11]
  el[2]=shoulder[2]+cs*clamp(22-len(el,shoulder),0,16)*.86
  hand[2]=el[2]+cs*clamp(21-len(hand,el),0,18)
  knee[2]=hip[2]+cs*clamp(31-len(hip,knee),0,24)
  foot[2]=knee[2]-cs*clamp(31-len(knee,foot),0,25)
  if(a[j+13]){
   if(len(a[j+13],hand)>21)a[j+13]=null
   else a[j+13][2]=hand[2]+2*cs
  }
 }
 return a
}
function bones(c,a,u,selected=false,light=false){
 const ink=selected?(light?'#b74b1e':'#ffb579'):(light?'#155043':'#effff9'),joint=light?'#e9faf4':'#102934'
 const mid=midpoint(a[1],a[2]),base=midpoint(a[7],a[8])
 let segs=[[a[0],mid],[mid,base],[a[1],a[2]],[a[7],a[8]]]
 for(const [i,j] of [[1,3],[3,5],[2,4],[4,6],[7,9],[9,11],[8,10],[10,12]])segs.push([a[i],a[j]])
 if(!light)for(const [x,y] of segs)line(c,x,y,'#0c2027',max(2,u*5))
 for(const [x,y] of segs)line(c,x,y,ink,max(1.35,u*3.2))
 for(let j=1;j<=12;j++)circle(c,...a[j],max(1.3,u*2.8),joint,ink,max(1,u*1.2))
 circle(c,...a[0],u*8.5,ink,light?'#17594e':'#143631',.84)
}
function capsule(c,p,q,r,s,fill){
 let l=len(p,q)||1,x=(q[1]-p[1])/l,y=-(q[0]-p[0])/l
 polygon(c,[[p[0]+r*x,p[1]+r*y],[q[0]+s*x,q[1]+s*y],[q[0]-s*x,q[1]-s*y],[p[0]-r*x,p[1]-r*y]],fill)
 circle(c,...p,r,fill);circle(c,...q,s,fill)
}
function outline(c,p,a,u,sel=false,light=false,az=0){
 const ink=sel?(light?'#ab4715':'#ffb178'):(light?'#135141':'#f0f9f6')
 const body=sel?(light?'#fce7d3':'#613e30'):(light?'#e1f1e8':'#203c40')
 const lineW=max(1.03,1.79*u),mid=midpoint(a[1],a[2]),hp=midpoint(a[7],a[8]),head=a[0]
 const yaw=p.yaw>800?0:p.yaw*rad+az,dir=Math.sin(yaw),forward=Math.cos(yaw),front=dir>.1?0:1
 let len0=len(mid,hp),dx=(hp[1]-mid[1])/(len0||1),dy=-(hp[0]-mid[0])/(len0||1)
 if(len0<4*u){dx=1;dy=0}
 function side(t,d){let pt=midpoint(mid,hp,t);return [pt[0]+u*dx*d,pt[1]+u*dy*d]}
 function trunk(color,m){
  const sw=clamp(len(a[1],a[2])/(2*u)+1,6,13),waist=6.9,hip=9.6
  let v=m/u;c.beginPath();c.moveTo(...side(.02,-sw-v))
  c.quadraticCurveTo(...side(-.10,0),...side(.02,sw+v))
  c.bezierCurveTo(...side(.31,sw+1+v),...side(.48,waist-1+v),...side(.645,waist+v))
  c.lineTo(...side(1.11,hip+v+1));c.quadraticCurveTo(...side(1.20,0),...side(1.11,-hip-v-1))
  c.lineTo(...side(.645,-waist-v));c.bezierCurveTo(...side(.48,-waist+1-v),...side(.30,-sw-1-v),...side(.02,-sw-v));c.closePath()
  c.fillStyle=color;c.fill()
 }
 function limb(i,leg,col,m){
  const l=leg?7:1,x=a[l+i],y=a[l+i+2],z=a[l+i+4]
  const r=leg?[5.4,3.7,2.1]:[3.65,2.75,1.75]
  capsule(c,x,y,r[0]*u+m,r[1]*u+m,col)
  capsule(c,y,z,r[1]*u+m,r[2]*u+m,col)
  if(leg){
   const toe=[z[0]+u*(abs(dir)<.35?(i?-5:5):dir*7),z[1]+u*(p.level===5?-2:2.7)]
   capsule(c,z,toe,2.15*u+m,1.8*u+m,col)
  }else circle(c,...z,u*2.48+m,col)
 }
 function headShape(col,m){
  capsule(c,mid,head,3.8*u+m,3.05*u+m,col)
  c.save();c.translate(...head)
  c.rotate(Math.atan2(head[0]-mid[0],mid[1]-head[1]))
  c.fillStyle=col;c.beginPath();c.ellipse(0,0,7.2*u+m,8.85*u+m,0,0,TAU);c.fill()
  circle(c,-dir*5.9*u,-7.8*u,3.15*u+m,col)
  if(abs(dir)>.57)polygon(c,[[dir*6*u,-2*u],[dir*(9.4*u+m),1.1*u],[dir*6*u,3*u]],col)
  c.restore()
 }
 // Draw the far limb, torso and near limb separately to keep crossed arms legible.
 for(const j of [front,1-front]){limb(j,true,ink,lineW);limb(j,true,body,0)}
 limb(front,false,ink,lineW);limb(front,false,body,0)
 trunk(ink,lineW);headShape(ink,lineW);trunk(body,0);headShape(body,0)
 if(len0>11*u){
  line(c,side(.65,-7),side(.65,7),ink,max(.7,u*.98))
  const collar=side(forward>0?.19:.075,0)
  line(c,side(.02,-5),collar,ink,max(.65,u*.85));line(c,collar,side(.02,5),ink,max(.65,u*.85))
 }
 limb(1-front,false,ink,lineW);limb(1-front,false,body,0)
 if(u>.52&&forward>-.22&&p.yaw<800)line(c,[head[0]+(4*dir-1.4)*u,head[1]],[head[0]+(4*dir+1.4)*u,head[1]-.35*u],ink,.8*u)
}
function bodyDraw(c,p,a,u,mode,selected=false,light=false,az=0){
 if(mode==='stick')bones(c,a,u,selected,light)
 else outline(c,p,a,u,selected,light,az)
 if(S.balls)for(let i=0;i<2;i++)pom(c,a[13+i],u*8.15,light)
}
function fitted(c,p,x,y,w,h,mode='line',light=false,sel=false,steady=false){
 if(!p||p.k===7){
  if(w>44)txt(c,x+w/2,y+h/2,p?'遮挡':'缺测',min(12,w*.19),light?'#889c94':'#a1beb9')
  return
 }
 if(mode==='body'){avatarMini(c,p,x,y,w,h,true,light);return}
 if(mode==='dot'){
  marker(c,p,x+w/2,y+h*.5,min(w,h)*.212,{light,chosen:sel,sphere:!light});return
 }
 let q=joints(p),arr=q.filter(Boolean)
 let xs=arr.map(a=>a[0]),ys=arr.map(a=>a[1]),l=min(...xs)-12,r=max(...xs)+12,t=max(...ys)+13,b=min(...ys)-7
 let u=min((w-4)/max(steady?126:85,r-l),(h-3)/max(steady?161:128,t-b))
 let cx=x+w/2-(l+r)/2*u,cy=y+h/2+(t+b)/2*u
 const a=q.map(v=>v?[cx+v[0]*u,cy-v[1]*u]:null)
 bodyDraw(c,p,a,u,mode,sel,light)
}
function plate(c,w,h){
 let bg=c.createRadialGradient(w*.44,h*.46,0,w*.52,h*.45,w*.67)
 bg.addColorStop(0,'#20403e');bg.addColorStop(.68,'#12282d');bg.addColorStop(1,'#0d1d23');c.fillStyle=bg;c.fillRect(0,0,w,h)
}
function camera(w,h,view,mini=false){
 let top=view==='top',front=view==='front',orb=view==='orbit'
 let az=orb?S.az:0,el=orb?S.el:top?Math.PI/2:0,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el)
 let ux=w/(top?1170:1210),uz=(h-(mini?12:64))/(top?805:abs(se)*730+abs(ce)*205)
 let scale=mini?1:S.zoom
 let sx=scale*(orb?min(ux*1.07,uz*1.11):top?ux:min(ux,uz)),sz=top?uz:sx
 let cx=w*.5+(mini?0:S.x),cy=h*.51+(mini?0:S.y)
 function project(x,y,z){
  let xx=ca*x+sa*(z+48),zz=ca*(z+48)-sa*x
  if(front)return[cx+x*sx,cy+((72-y)+.142*(z+48))*sx]
  return [cx+xx*sx,cy+se*zz*sz-ce*(y-68)*sx]
 }
 return {project,az,el,sx,sz,top,front,orb,depth:(x,z)=>ca*z-sa*x}
}
function grid(c,cam,w,h,light=false){
 let {project:F,front,top,sx}=cam
 const g=light?'#dce9e1':'#98dcc519',edge=light?'#cbded4':'#addccb47'
 if(front){
  for(let x=-550;x<=550;x+=100)line(c,F(x,0,-390),F(x,0,300),g,.8)
  for(let z=-350;z<=300;z+=100)line(c,F(-545,0,z),F(545,0,z),g,.8)
  line(c,F(-565,0,-395),F(565,0,-395),edge,1.1)
  line(c,F(-565,0,308),F(565,0,308),edge,1.1)
  return
 }
 let floor=[F(-550,0,-412),F(550,0,-412),F(550,0,316),F(-550,0,316)]
 polygon(c,floor,light?'#f3f8f5':'#132f311c',edge,1)
 for(let x=-500;x<=500;x+=100)line(c,F(x,0,-412),F(x,0,316),x===0?edge:g,x===0?1.1:.8)
 for(let z=-348;z<=270;z+=100)line(c,F(-550,0,z),F(550,0,z),z===-48?edge:g,z===-48?1.1:.8)
 if(!light){
  for(let x=-500;x<=500;x+=100)for(let z=-348;z<=270;z+=100)circle(c,...F(x,0,z),1,'#a4dac536')
  const a=F(-100,0,316),b=F(100,0,316);line(c,a,b,'#bceae09c',2)
  const text=F(0,0,350)
  if(text[1]>45&&text[1]<h-44&&w>490)txt(c,...text,'观  众  席',10,'#8db3aa',500)
 }
}
function traces(c,cam,t,people,mini=false){
 let from=max(0,frame(t)-45),to=frame(t)
 for(const i of people){
  let last=null,sel=i===S.id
  for(let f=from;f<=to;f++){
   let a=sample(f,i)
   if(!a[0]||a[0]>2||(a[9]&6)){last=null;continue}
   let [u,v]=locationAt(f,i,a),b=cam.project(u,0,v)
   if(last&&len(last,b)<max(11,cam.sx*42)){
    c.globalAlpha=(sel?.95:.56)*(.18+.82*(f-from)/max(1,to-from))
    line(c,last,b,sel?(mini?'#d85b20':'#ffb582'):(mini?'#289272':'#9bdfbc'),sel?2.6:1.35)
   }
   last=b
  }
 }
 c.globalAlpha=1
}
let hit={},mapHit={}
function mapDraw(canvas,people,t,view,small=false){
 let sc=surface(canvas);if(!sc)return
 let {c,w,h}=sc,cam=camera(w,h,view,small),{project:F,sx,sz,az,el,top,orb,front}=cam
 let spots=small?(mapHit={}):(hit={})
 if(!small)plate(c,w,h)
 if(view==='solo'){if(inStudio())studioFrame(c,w,h,people[S.id]);else soloFrame(c,w,h,people[S.id]);return}
 if(view==='grid'){if(S.mode==='body')studioGrid(c,w,h,people,spots);else tiles(c,w,h,people,spots);return}
 grid(c,cam,w,h,small)
 if(top&&S.ideal&&S.ghost){
  for(let p of people){
   if(!p||p.k===7)continue
   let raw=poseAt(t,p.i,true)
   if(!raw||raw.k===7)continue
   let from=F(raw.X,0,raw.Z),to=F(p.X,0,p.Z)
   if(len(from,to)<2)continue
   line(c,from,to,small?'#bf6622a0':'#ffbd83b0',1.55)
   circle(c,...from,small?4:7,null,small?'#ba5928':'#ffb478',1.65)
  }
 }
 if(S.walk&&!small)routeOverlay(c,cam,t,small)
 else if(S.trace)traces(c,cam,t,PEOPLE,small)
 let sort=people.filter(Boolean).sort((a,b)=>cam.depth(a.X,a.Z)-cam.depth(b.X,b.Z))
 const dot=small?top:S.mode==='dot'
 const radius=small?clamp(sx*27,5.7,10.3):clamp(sx*20,8,23)
 let labels=[];const anchors=[],actors=[],dirMarks=[]
 if(!small&&!top){
  for(let p of sort){
   if(p.k===7||(p.flags&4))continue
   const b=F(p.X,0,p.Z);c.beginPath();c.ellipse(...b,max(4,23*sx),max(1.25,6.5*sx),0,0,TAU)
   c.fillStyle=p.i===S.id?'#ffb1784a':'#061b1cb8';c.fill()
  }
 }
 for(let p of sort){
  let chosen=p.i===S.id,point=F(p.X,0,p.Z),a0=point
  let hidden=p.k===7,ghost=p.k>1
  if(dot||hidden){
   let ht=top?0:clamp((p.ground-p.cy)*132/p.size,13,180)
   let pt=F(p.X,ht,p.Z)
   if(!top){
    c.save();c.setLineDash([3,4]);line(c,point,pt,chosen?'#ffc68eaa':'#a4c7c873',1);c.restore()
    if(!(p.flags&4))circle(c,...point,2.5,'#93c6b7')
    if(orb&&!hidden){
     let r=radius*.96
     c.beginPath();c.ellipse(pt[0],pt[1]+r*.84,1.37*r,r*.52,0,0,TAU);c.fillStyle=chosen?'#a85930':'#397369';c.fill()
    }
   }
   let rr=hidden?max(5.7,radius*.80):radius
   if(dot&&top){
    const raw=pt
    if(anchors.some(b=>len(pt,b)<rr*2.05)){
     let best=1e5
     for(let n=1;n<=7;n++)for(let j=0;j<12;j++){
      let a=j*TAU/12,ct=[raw[0]+Math.cos(a)*rr*.52*n,raw[1]+Math.sin(a)*rr*.52*n]
      if(ct[0]<rr||ct[1]<rr||ct[0]>w-rr||ct[1]>h-rr)continue
      let cost=rr*.52*n+anchors.reduce((a,b)=>a+max(0,2.18*rr-len(ct,b))*6,0)
      if(cost<best){best=cost;pt=ct}
     }
     if(len(raw,pt)>rr){line(c,raw,pt,small?'#69867a':'#b5dcd2',.9);circle(c,...raw,1.5,small?'#68847b':'#cde5df')}
    }
    anchors.push(pt)
   }
   marker(c,p,...pt,rr,{chosen,light:small,num:S.nums,sphere:orb,az,el,showDir:true})
   spots[p.i]=[...pt,max(12,radius+5)]
   if(top&&p.level===4&&!hidden){circle(c,...pt,rr+4,null,small?'#d99428':'#ffdc92',1.55)}
   continue
  }
  let wax=!small&&S.mode==='body',item=wax?teamActor(p,F,cam):null
  let j=item?null:joints(p),a=item?item.fig.points.map(item.cam.project):j.map(q=>q?F(p.X+q[0],q[1],p.Z+q[2]):null)
  if(item)actors.push(item)
  if(top&&!item){
   // A top camera sees the relative depth cues, including limbs that would otherwise lie on one axis.
   a=j.map(q=>q?[point[0]+q[0]*sx,point[1]+q[2]*max(sz,.53*sx)-q[1]*sx*.112]:null)
  }
  if(chosen&&!small){
   const [x,y]=point
   if(!(p.flags&4)){c.beginPath();c.ellipse(x,y,27*sx,max(3.2,(top?18:8)*sx),0,0,TAU);c.lineWidth=1.45;c.strokeStyle='#ffaf76';c.stroke()}
  }
  let bodyMid=midpoint(midpoint(a[1],a[2]),midpoint(a[7],a[8]))
  spots[p.i]=[...bodyMid,max(15,sx*34),a]
  c.save();if(ghost)c.globalAlpha=p.k===6?.53:.82
  if(!item)bodyDraw(c,p,a,sx,small?'stick':S.mode,chosen,small,az)
  c.restore()
  if(top&&p.yaw<800)dirMarks.push([c,...point,Math.sin(p.yaw*rad),Math.cos(p.yaw*rad),max(10,sx*23),chosen?'#ffbc8c':'#b1efd3'])
  if((S.nums&&!small)||chosen||(p.role&&!small)){
   let arr=a.filter(Boolean)
   let y=top?point[1]+max(16,sx*25):max(...arr.map(v=>v[1]))+max(10,15*sx)
   let x=point[0]
   if(p.level===4&&!top)y=min(...arr.map(v=>v[1]))-12
   labels.push({x,y,p,chosen,ghost})
  }
 }
 if(actors.length){
  M.render(c,w,h,actors,{quality:paused()?1:.81})
  for(let item of actors)ballLayer(c,item.fig,item.cam)
 }
 for(let args of dirMarks)arrow(...args)
 let used=[]
 for(let {x,y,p,chosen,ghost} of labels.sort((a,b)=>b.chosen-a.chosen)){
  let fs=small?8:clamp(round(sx*14),9,12),bw=fs*(p.role?3.55:2.14),bh=fs*1.47
  y=clamp(y,small?6:31,h-(small?5:24))
  for(let tries=0;tries<4&&used.some(b=>abs(x-b[0])<bw+1&&abs(y-b[1])<bh);tries++)y+=bh+2
  if(y>h-5)y=h-8
  used.push([x,y])
  c.save();if(ghost)c.setLineDash([2,2])
  box(c,x-bw/2,y-bh/2,bw,bh,5,chosen?(small?'#ffddc3':'#ffaf76'):small?'#ffffffed':'#092027da',ghost?(small?'#bc784a':'#efcc92'):null,1)
  c.restore()
  txt(c,x,y+.3,idName(p.i)+(p.role?' 补':''),fs,p.role&&!chosen?(small?'#95401c':'#ffca65'):chosen?'#351b0c':small?'#286454':'#d1e6e3',650)
  spots[p.i].label=[x,y]
 }
}
function tiles(c,w,h,people,spots){
 const cols=w<540?5:7,rows=Math.ceil(14/cols),cw=(w-16)/cols,ch=(h-84)/rows
 for(let i=0;i<14;i++){
  let x=8+(i%cols)*cw,y=42+Math.floor(i/cols)*ch,sel=i===S.id
  box(c,x+2,y+2,cw-4,ch-4,9,sel?'#534037':'#ffffff08',sel?'#ffb688':'#ffffff1c')
  txt(c,x+10,y+14,idName(i)+(people[i]?.role?' 补':''),10,people[i]?.role?'#ffdc76':sel?'#ffbe84':'#cce4db',680,'left')
  let p=people[i]
  if(p&&p.k!==7)fitted(c,p,x+4,y+5,cw-8,ch-14,S.mode,false,sel,true)
  else txt(c,x+cw/2,y+ch/2,p?'遮挡':'缺测',10,'#adc5bf')
  spots[i]=[x+cw/2,y+ch/2,Math.min(cw,ch)*.52]
 }
}
function tinyMap(c,people,w,h,focus=true,chosen=S.id){
 for(let p of people.filter(Boolean)){
  let x=w*.5+p.X*w/1160,y=h*.5+(p.Z+50)*h/845
  let r=clamp(w/40,1.6,4.1)
  marker(c,p,x,y,r,{chosen:focus&&p.i===chosen,light:true,num:false,showDir:false})
 }
}
function routeOverlay(c,cam,t,small){
 if(!S.walk||!S.loop)return
 const a=frame(S.loop.lo),b=frame(S.loop.hi),now=frame(t)
 for(const i of [...PEOPLE.filter(v=>v!==S.id),S.id]){
  let last=null,sel=i===S.id,clr=sel?(small?'#b94d1f':'#ffae74'):(small?'#2a826b':'#a4ecce')
  c.save()
  for(let j=a;j<=b;j++){
   let p=sample(j,i)
   if(p[0]===0||p[0]>2||(p[9]&6)){last=null;continue}
   let [u,v]=locationAt(j,i,p),pt=cam.project(u,0,v)
   if(j===a||j===b){
    c.globalAlpha=sel?.98:.65
    if(j===a)box(c,pt[0]-3,pt[1]-3,6,6,1,clr)
    else circle(c,...pt,sel?5:3.3,null,clr,sel?1.9:1)
   }
   if(last&&len(last,pt)<max(14,cam.sx*45)){
    c.globalAlpha=(sel?.97:.5)*(j<=now?1:.45)
    line(c,last,pt,clr,sel?(small?2:3):1.28)
   }
   last=pt
  }
  c.restore()
 }
}
function soloFrame(c,w,h,p){
 const pad=9,y0=49,boxw=w*.5-pad-3,boxh=h-99
 box(c,pad,y0,boxw,boxh,12,'#ffffff09','#b3e4d71b')
 box(c,w*.5+3,y0,boxw,boxh,12,'#0b1c21')
 fitted(c,p,pad+2,y0+2,boxw-4,boxh-4,S.mode,false,true,true)
 if(p&&video.readyState>=2&&!fail){
  let span=clamp(p.size*1.63,164,330),scale=min(boxw/span,boxh/(span*.95))
  let sh=min(360,boxh/scale),sw=min(1280,boxw/scale),height=sh*scale,width=sw*scale
  let sy=clamp(p.cy-sh/2,0,360-sh),sx=clamp(p.cx-sw/2,0,1280-sw)
  let x=w*.5+3+(boxw-width)/2,y=y0+(boxh-height)/2
  c.save();c.beginPath();c.roundRect(w*.5+3,y0,boxw,boxh,12);c.clip()
  c.drawImage(video,sx,sy,sw,sh,x,y,width,height)
  const rx=(p.cx-sx)*scale+x,ry=(p.cy-sy)*scale+y
  let rr=p.size*.3*scale
  for(let u of [-1,1])for(let v of [-1,1]){
   const a=[rx+rr*u,ry+rr*v*1.65];line(c,a,[a[0]-u*9,a[1]],'#fff0d1',1.7);line(c,a,[a[0],a[1]-v*9],'#fff0d1',1.7)
  }
  c.restore()
 }else txt(c,w*.75,h/2,p?'等待原片':'未定位',12,'#b5cbc5')
 box(c,pad+7,y0+7,39,20,6,'#ffb079');txt(c,pad+26,y0+17,idName(S.id)+' 号',11,'#49250f',700)
 box(c,w*.5+10,y0+7,38,20,6,'#0a1f22b5');txt(c,w*.5+29,y0+17,'原片',11,'white')
}

// One rig, two mesh densities. Pose rotations come from the local time series and are interpolated before skinning.
const mannequin=(()=>{
 const rig={"names":["hips","waist","spine","rib","neck","neck2","head","clavL","upperL","foreL","twistL","handL","thighL","shinL","footL","clavR","upperR","foreR","twistR","handR","thighR","shinR","footR"],"parents":[-1,0,1,2,3,4,5,3,7,8,9,9,0,12,13,3,15,16,17,17,0,20,21],"H":[[0.0,0.05748,0.1672],[0.0,1.06434,0.17656],[0.0,2.20253,0.18714],[0.0,3.3845,0.19812],[0.0,4.93,0.126],[0.0,5.82,0.3],[0.0,6.32,0.37],[0.22,4.49,0.21],[1.54921,4.43513,0.20788],[3.1279,2.72169,0.24614],[3.1279,2.72169,0.24614],[4.22918,1.50545,1.60878],[0.92122,0.05748,0.1672],[1.32667,-3.56909,0.47875],[1.5982,-7.51127,0.27353],[-0.22,4.49,0.21],[-1.54921,4.43513,0.20788],[-3.1279,2.72169,0.24614],[-3.1279,2.72169,0.24614],[-4.22918,1.50545,1.60878],[-0.92122,0.05748,0.1672],[-1.32667,-3.56909,0.47875],[-1.5982,-7.51127,0.27353]],"T":[[0.0,1.06434,0.17656],[0.0,2.20253,0.18714],[0.0,3.3845,0.19812],[0.0,4.43513,0.20788],[0.0,5.82,0.3],[0.0,6.32,0.37],[0.0,7.76,0.365],[1.54921,4.43513,0.20788],[3.1279,2.72169,0.24614],[4.22918,1.50545,1.60878],[4.22918,1.50545,1.60878],[4.61944,1.02628,2.25614],[1.32667,-3.56909,0.47875],[1.5982,-7.51127,0.27353],[1.63173,-7.79091,0.80209],[-1.54921,4.43513,0.20788],[-3.1279,2.72169,0.24614],[-4.22918,1.50545,1.60878],[-4.22918,1.50545,1.60878],[-4.61944,1.02628,2.25614],[-1.32667,-3.56909,0.47875],[-1.5982,-7.51127,0.27353],[-1.63173,-7.79091,0.80209]]}, mbytes=bytes(cache.woman),sourceMotion=new Uint32Array(bytes(cache.sourceMotion).buffer),idealMotion=new Uint32Array(bytes(cache.idealMotion).buffer),mens=bytes(cache.man)
 const {names,parents,H,T}=rig, K=names.length
 const ui={lens:'whole',angle:0,tilt:0,zoom:1,pan:[0,0],mirror:true,split:true,muscle:'form',cue:true,guide:false,sex:'woman',clothes:false,paint:false,scope:'solo',detail:'armL',trail:false}
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const normalized=a=>mul(a,1/(Math.hypot(...a)||1))
 const delta=H.map((v,i)=>i?sub(v,H[parents[i]]):v)
 function rotate(q,v){let a=cross(q,v);return add(v,mul(add(mul(a,q[3]),cross(q,a)),2))}
 function readQ(x){
  let j=x>>>30,v=[0,0,0,0],ss=0
  for(let i=0;i<4;i++)if(i!==j){
   const r=((x&1023)/1023-.5)*Math.SQRT2;v[i]=r;ss+=r*r;x>>>=10
  }
  v[j]=Math.sqrt(max(0,1-ss));return v
 }
 function qmix(a,b,f){
  const s=(dot(a,b)+a[3]*b[3])<0?-1:1,v=a.map((x,j)=>mix(x,b[j]*s,f))
  let u=1/Math.hypot(...v);return [v[0]*u,v[1]*u,v[2]*u,v[3]*u]
 }
 function pose(p){
  if(!p||p.k===7||!p.k)return null
  if(p.figure)return p.figure
  if(p.role){
   let d=p.role,e=p.adjacent,w=e&&e[0]===d[0]?p.interp:0
   const q=w?d[3].map((q,i)=>qmix(q,e[3][i],w)):d[3]
   const root=w?d[2].map((a,i)=>mix(a,e[2][i],w)):d[2]
   return FK(p,q,root)
  }
  let u=clamp(((p.time??S.t)-BASE)*25,0,LAST),f=round(u)
  const offset=(k)=>(k*14+p.i)*(K+1)
  let a=offset(f),b=offset(f+(u>f?1:-1)),v=abs(u-f)
  let motion=p.ideal?idealMotion:sourceMotion
  if(!motion[a])return null
  if(u===f||!motion[b]||b<0||b>=motion.length)v=0
  const floor=mix(motion[a]&65535,motion[b]&65535,v)/1200
  const Q=[]
  for(let i=0;i<K;i++){
   const x=readQ(motion[a+1+i]),q=v?qmix(x,readQ(motion[b+1+i]),v):x
   Q.push(q)
  }
  if(p.ideal&&window.match4)window.match4.apply(p,Q)
  return FK(p,Q,[0,floor,0],[motion[a]>>>16&255,motion[a]>>>24])
 }
 function FK(p,Q,root,flags=[0,0]){
  let J=[],skin=new Float32Array(K*8),ends=[],floor=root[1]
  for(let i=0;i<K;i++){
   let q=Q[i]
   const j=i?add(J[parents[i]],rotate(Q[parents[i]],delta[i])):root
   J.push(j)
   const t=sub(j,rotate(q,H[i]))
   const d=mul(add(mul(t,q[3]),cross(t,q)),.5)
   skin.set(q,8*i);skin.set(d,8*i+4);skin[8*i+7]=-dot(t,q)*.5
   ends.push(add(j,rotate(q,sub(T[i],H[i]))))
  }
  function skinPoint(i,v){return add(J[i],rotate(Q[i],sub(v,H[i])))}
  const phase=p.time??S.t,spread=p.drill?p.open||0:[3,4,8,9,12,13,14].includes(p.i+1)?clamp(min((phase-57.07)/.30,(58.34-phase)/.30),0,1):0
  let tips=[11,19].map((i,j)=>skinPoint(i,[(j?-1:1)*mix(4.53,4.63,spread),mix(.974,.84,spread),mix(2.16,2.34,spread)]))
  const shoes=[14,22].flatMap((i,j)=>[skinPoint(i,[(j?-1:1)*1.63,-8.19,.1]),skinPoint(i,[(j?-1:1)*1.66,-8.12,1.70])])
  const bend=[8,16].map(i=>clamp((1-dot(normalized(sub(J[i+1],J[i])),normalized(sub(J[i+3],J[i+1]))))*.56,0,1))
  const points=[skinPoint(6,[0,6.62,.76]),...Array.from([8,16,9,17,11,19,12,20,13,21,14,22],j=>J[j]),...tips]
  return p.figure={p,floor,Q,J,skin,ends,points,bend,tips,shoes,skinPoint,spread,flags}
 }
 // Camera uses a fixed handedness for lighting. Horizontal reflection is applied after rotation.
 function camera({cx,cy,scale,az=0,el=0,flip=false,origin=[0,0,0],z0=0,world=false,sz=scale,front=false}){
  const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el),sgn=flip?-1:1
  const right=mul([ca,0,sa],sgn),up=front?[0,1,-.142]:[sa*se,ce,-se*ca],eye=[-sa*ce,se,ca*ce]
  const x0=cx-dot(right,origin)*scale,y0=cy+dot(up,origin)*sz
  function project(v){return [x0+dot(right,v)*scale,y0-dot(up,v)*sz]}
  const dr=(world?184:40)
  return {x0,y0,cx,cy,project,scale,az,el,right,up,eye,z0,sz,dr,flip,origin}
 }
 
 function unpack(offset,mbytes){
  const ar=new DataView(mbytes.buffer)
  const nv=ar.getUint32(offset,true),ni=ar.getUint32(offset+4,true),start=offset+8,e=start+nv*36
  let p=mbytes.subarray(start,e)
  const idx=new Uint16Array(mbytes.buffer,e,ni)
  return {nv,ni,p,idx,end:e+ni*2}
 }
 let hi=unpack(0,mbytes),lo=unpack(hi.end,mbytes),maleHigh=unpack(0,mens),maleLow=unpack(maleHigh.end,mens)
 const glCanvas=document.createElement('canvas')
 let gl=null,error='',shader,ssao,fb,sceneTex,zTex,vp={},active=false,W,Ht
 const vc="#version 300 es\nprecision highp float;\nlayout(location=0) in vec3 pos;\nlayout(location=1) in vec4 normal;\nlayout(location=2) in vec4 bIds;\nlayout(location=3) in vec4 bWt;\nlayout(location=4) in vec4 influence;\nlayout(location=5) in vec4 suit;\nlayout(location=6) in vec3 opening;\nlayout(location=7) in vec4 palm;\nuniform float spread;\nuniform vec3 style;\nuniform vec4 bones[46];\nuniform vec4 camX,camY,camZ;\nuniform mat3 rot;\nuniform vec3 tune;\nout vec3 normV,local,viewV;\nout vec4 muscles,cloth;\nout float cavity;\nvec3 rotate(vec4 r,vec3 x){return x+2.*cross(r.xyz,cross(r.xyz,x)+r.w*x);}\nvec3 position(vec4 q, vec4 d, vec3 p){\n return rotate(q,p)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));\n}\nvoid main(){\n vec3 p=pos/3300.+spread*opening/5000.;\n local=p;muscles=influence;cloth=suit;\n vec3 normal0=normalize(mix(normal.xyz,palm.xyz,spread));\n ivec4 i=ivec4(bIds)*2;\n vec4 primary=bones[i.x],qr=primary*bWt.x,qd=bones[i.x+1]*bWt.x;\n // Dual-quaternion skinning keeps wrist rotations and shoulder volume continuous.\n for(int j=1;j<4;j++){\n  vec4 q=bones[i[j]];\n  float w=(dot(q,primary)<0.?-1.:1.)*bWt[j];\n  qr+=q*w;qd+=bones[i[j]+1]*w;\n }\n float l=inversesqrt(dot(qr,qr));\n qr*=l;qd*=l;\n float bend=p.x>0.?tune.x:tune.y;\n float flesh=dot(influence.xy,vec2(bend*.012,(1.-bend)*.004));\n float hem=smoothstep(.79,.98,p.y)*smoothstep(-1.18,-1.06,-p.y)*.009*(1.-suit.z);\n p+=normal0*(flesh+hem*style.x);\n vec3 pt=rotate(qr,p)+2.*(qr.w*qd.xyz-qd.w*qr.xyz+cross(qr.xyz,qd.xyz));\n // Pose-dependent axilla correction in thorax coordinates. DQS alone\n // expands the lower edge of the deltoid as the clavicle rotates upwards.\n if(abs(p.x)>.48 && abs(p.x)<3.35 && p.y>1.35 && p.y<5.84){\n  vec4 rib=bones[6],invR=vec4(-rib.xyz,rib.w);\n  float side=sign(p.x);\n  vec3 upper=rotate(invR,rotate(bones[p.x>0.?16:32],vec3(side*.67750,-.73529,.01642)));\n  float lift=smoothstep(.01,.99,upper.y);\n  float mask=smoothstep(.48,1.21,abs(p.x))*smoothstep(1.35,2.88,p.y)*(1.-smoothstep(5.02,5.84,p.y));\n  vec3 linear=vec3(0.);\n  for(int s=0;s<4;s++)linear+=position(bones[i[s]],bones[i[s]+1],p)*bWt[s];\n  pt=mix(pt,linear/max(.001,dot(bWt,vec4(1.))),mask*(.09+.35*lift));\n  vec3 box=rotate(invR,pt-position(rib,bones[7],vec3(0.)));\n  float bulge=smoothstep(1.64,3.86,box.y)*(1.-smoothstep(4.45,5.93,box.y));\n  float lobe=smoothstep(.68,2.26,abs(box.x))*bulge*mask*lift;\n  pt+=rotate(rib,vec3(-side*(.475-.105*max(0.,upper.x*side)),.128,-.106*(box.z-.17))*lobe);\n }\n viewV=rot*pt;\n normV=rot*rotate(qr,normal0);cavity=normal.w;\n vec4 world=vec4(pt,1.);\n gl_Position=vec4(dot(camX,world),dot(camY,world),dot(camZ,world),1.);\n}\n"
 const fc="#version 300 es\nprecision highp float;\nin vec3 normV,local,viewV;\nin vec4 muscles,cloth;\nin float cavity;\nuniform vec3 style,tune;\nuniform float isolate,markers;\nout vec4 cOut;\nfloat sat(float a){return clamp(a,0.,1.);}\nfloat stroke(float s,float d){return 1.-smoothstep(max(0.,d-fwidth(s)*.67),d+fwidth(s)*.67,abs(s));}\nfloat band(float x,float width,float f){return 1.-smoothstep(width,width+f,abs(x));}\nfloat gauss(float z){return exp(-z*z);}\nvoid main(){\n vec3 p=local;\n vec3 N=normalize(normV),nd=normalize(cross(dFdx(viewV),dFdy(viewV)));\n if(nd.z<0.)nd=-nd;\n if(N.z<-.28)N=-N;\n N=normalize(mix(N,nd,style.z*(.082+.18*smoothstep(2.,4.3,local.y)*(1.-smoothstep(4.6,5.88,local.y)))));\n float x=abs(p.x),y=p.y,z=p.z;\n float arm=smoothstep(.36,.84,cloth.z),leg=smoothstep(.24,.82,cloth.w);\n float torso=(1.-arm)*(1.-leg);\n vec3 albedo=vec3(.994,.99,.978);\n vec3 accent=(p.x>0.?vec3(.13,.75,.688):vec3(1.,.574,.268));\n // Woven matte sportswear, tonal binding, very narrow piping along a curved raglan sleeve.\n float seam=0.,fill=0.;\n float az=dot(vec3(x,y,z)-vec3(1.5492,4.4351,.2079),vec3(.6775,-.7353,.0164));\n float fore=dot(vec3(x,y,z)-vec3(3.128,2.722,.246),vec3(.517,-.570,.640));\n // Smooth matte surfaces keep the silhouette and the twist of the wrist readable.\n if(abs(isolate)>.1){\n  if(p.x*isolate<0.||cloth.z<.315)discard;\n  if(abs(isolate)>1.5&&fore<-.17)discard;\n }\n float waist=y-1.17-.05*x*x-.027*z;\n float collar=y-5.03+.53*max(z,0.)+.07*abs(z)-.254*x*x;\n float hem=y+1.82+.137*(x-1.1)+.047*z;\n float cuff=fore-1.871;\n float cuffMask=arm*smoothstep(2.7,3.4,x)*band(cuff,.12,.022);\n if(style.x>.5){\n  float neck=1.-smoothstep(-.008,.018,collar);\n  float sleeve=1.-smoothstep(1.02,1.051,az);\n  float tee=mix(neck,sleeve,arm)*smoothstep(1.73,1.80,y);\n  float shortLeg=(1.-smoothstep(.01,.068,waist))*(1.-arm)*smoothstep(-.025,.01,hem);\n  float piping=stroke(collar,.046)*(1.-arm)*(1.-smoothstep(.55,1.1,x))+\n   stroke(az-.985,.045)*arm+stroke(y-1.89,.09)*(1.-arm);\n  vec3 fabric=mix(vec3(.24,.633,.685),vec3(.32,.733,.758),smoothstep(2.21,4.46,y));\n  fabric=mix(fabric,vec3(.115,.388,.439),.69*smoothstep(.87,1.4,x)*(1.-arm)*(1.-smoothstep(3.42,3.99,y)));\n  fabric=mix(fabric,vec3(.805,.966,.943),.65*sat(piping));\n  albedo=mix(albedo,fabric,tee);\n  float belt=smoothstep(-.36,-.28,waist);\n  vec3 pants=mix(vec3(.174,.247,.338),vec3(.114,.189,.258),belt);\n  pants=mix(pants,vec3(.425,.759,.773),.82*stroke(z-.08-.12*sin(2.12*y),.03)*smoothstep(1.25,1.53,x));\n  albedo=mix(albedo,pants,shortLeg);\n  albedo=mix(albedo,vec3(.676,.779,.817),leg*stroke(y+6.997,.045));\n  albedo=mix(albedo,vec3(.19,.45,.508),leg*stroke(y+8.064-.055*z,.051));\n }\n albedo=mix(albedo,accent,style.y*cuffMask);\n float hairAngle=atan(x,z-.372);\n float hairline=6.61+.52*cos(hairAngle)+.041*sin(2.*hairAngle)*sign(p.x);\n float shadeHair=smoothstep(-.025,.061,y-hairline);\n vec3 hair=mix(vec3(.859,.884,.893),vec3(.321,.413,.493),style.x);\n albedo=mix(albedo,hair,shadeHair);\n if(markers>.5 && x>3.37 && arm>.6){\n  vec3 w=vec3(x,y,z)-vec3(4.22918,1.50545,1.60878);\n  float axial=dot(w,vec3(.436057,-.53540,.723326));\n  float end=dot(w,vec3(-.50236,.52205,.68927));\n  float endMask=smoothstep(.24,.45,axial)*smoothstep(.152,.217,abs(end));\n  albedo=mix(albedo,end>0.?vec3(1.,.534,.10):vec3(.17,.622,1.),endMask);\n  albedo*=1.-.19*stroke(abs(end)-.23,.012)*smoothstep(.22,.46,axial);\n }\n // Diffuse studio key, floor bounce, reflected strip light and a narrow Fresnel edge.\n vec3 L=normalize(vec3(-.715,.88,.578)),R=normalize(vec3(.91,.45,-.32));\n float keyL=dot(N,L),hemi=.5+.5*N.y;\n float fillL=dot(N,normalize(vec3(.83,.19,.52)));\n float spec=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),30.);\n vec3 shadow=mix(vec3(.373,.409,.448),vec3(.556,.589,.626),hemi);\n vec3 light=shadow+.358*vec3(1.04,1.,.952)*smoothstep(-.35,1.,keyL)+.128*vec3(.86,.939,1.)*max(0.,fillL);\n light+=vec3(.088,.115,.127)*max(-.076,dot(N,vec3(-.1,-.95,.12)));\n light+=.173*vec3(.836,.978,1.)*pow(max(0.,dot(R,N)),3.);\n light+=.102*vec3(.85,.962,1.)*pow(1.-max(0.,N.z),3.);\n light*=1.-min(.26,cavity)*.61;\n vec3 col=albedo*light+.037*spec*vec3(1.,.984,.938);\n col=mix(col,col*vec3(1.08,.765,.528),sat(tune.z));\n float alpha=1.;\n if(abs(isolate)>.1){\n  alpha=smoothstep(.31,.82,cloth.z);\n  if(abs(isolate)>1.5)alpha*=smoothstep(-.17,.07,fore);\n }\n cOut=vec4(clamp(col,0.,1.)*alpha,alpha);\n}\n"
 const fsVert="#version 300 es\nprecision highp float;\nout vec2 uv;\nvoid main(){\n vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);\n uv=p;\n gl_Position=vec4(2.*p-1.,0.,1.);\n}\n"
 const fsFrag="#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nin vec2 uv;\nuniform sampler2D tex;\nuniform sampler2D depth;\nuniform vec3 spec;\nout vec4 cOut;\nfloat z(vec2 q){return texture(depth,q).x*80.;}\nvoid main(){\n vec4 C=texture(tex,uv);\n if(C.a<.94){cOut=C;return;}\n float d=z(uv);vec2 px=1./spec.xy;\n vec2 f=vec2(0.0,1.);\n vec2 grad=vec2(z(uv+px*f.yx)-z(uv-px*f.yx),z(uv+px*f)-z(uv-px*f))*.5;\n grad=clamp(grad*spec.z,vec2(-1.35),vec2(1.35));\n float occ=0.,dShade=0.;\n const mat2 r=mat2(-.73737,.67549,-.67549,-.73737);\n float a0=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));\n vec2 p=vec2(cos(a0),sin(a0));\n for(int i=0;i<16;i++){\n  p=r*p;\n  float t=float(i)/15.;\n  float radius=.096+1.22*t*t;\n  vec2 v=p*radius;\n  float dz=d-z(uv+v*spec.z*px);\n  float h=dz+dot(grad,v);\n  float a=smoothstep(.015+radius*.08,.15+radius*.72,h)*(1.-smoothstep(.62,3.7,abs(dz)));\n  occ+=a;\n  dShade+=a*max(0.,dot(p,vec2(-.601,.799)));\n }\n C.rgb*=1.-min(.445,occ*.032+dShade*.032);\n cOut=C;\n}\n"
 function shaderprog(v,f){
  let pr=gl.createProgram(),loc={}
  for(let [type,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   let sh=gl.createShader(type);gl.shaderSource(sh,s);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(pr,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(pr)
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
  return {pr,at:k=>loc[k]??(loc[k]=gl.getUniformLocation(pr,k))}
 }
 function initMesh(m){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,m.p,gl.STATIC_DRAW)
  const ind=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ind);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.idx,gl.STATIC_DRAW)
  for(let [i,l,ty,norm,offs] of [[0,3,gl.SHORT,false,0],[1,4,gl.BYTE,true,6],[2,4,gl.UNSIGNED_BYTE,false,10],[3,4,gl.UNSIGNED_BYTE,true,14],[4,4,gl.UNSIGNED_BYTE,true,18],[5,4,gl.UNSIGNED_BYTE,true,22],[6,3,gl.SHORT,false,26],[7,4,gl.BYTE,true,32]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,l,ty,norm,36,offs)
  }
  gl.bindVertexArray(null);m.vao=vao
 }
 function init(){
  try{
   gl=glCanvas.getContext('webgl2',{alpha:true,antialias:false,depth:true,premultipliedAlpha:true,desynchronized:false,preserveDrawingBuffer:false,powerPreference:'default'})
   if(!gl)throw Error('WebGL 2 暂不可用')
   shader=shaderprog(vc,fc);ssao=shaderprog(fsVert,fsFrag);initMesh(hi);initMesh(lo);initMesh(maleHigh);initMesh(maleLow)
   fb=gl.createFramebuffer();sceneTex=gl.createTexture();zTex=gl.createTexture();W=Ht=0
   gl.clearColor(0,0,0,0);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND)
   active=true;error=''
  }catch(e){error=e.message;active=false;console.warn('3D 兼容模式',e.message)}
 }
 glCanvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();active=false;error='图形上下文暂停'})
 glCanvas.addEventListener('webglcontextrestored',()=>{init();draw(true)})
 init()
 function attach(w,h){
  if(w===W&&h===Ht)return
  W=w;Ht=h;gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.activeTexture(gl.TEXTURE0)
  for(let [obj,storage,format,type,attachment] of [[sceneTex,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.COLOR_ATTACHMENT0],[zTex,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.DEPTH_ATTACHMENT]]){
   gl.bindTexture(gl.TEXTURE_2D,obj)
   gl.texImage2D(gl.TEXTURE_2D,0,storage,w,h,0,format,type,null)
   for(let name of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.NEAREST)
   for(let name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,obj,0)
  }
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('framebuffer')
 }
 function render(c,w,h,actors,{detail=false,quality=1,mini=false,shadow=true}={}){
  if(!actors.length)return
  if(!active){simple(c,w,h,actors);return}
  let ratio=min(2.5,Math.max(1,c.getTransform().a),Math.sqrt((detail?3200000:1700000)/(w*h)))*quality
  const bw=max(1,round(w*ratio)),bh=max(1,round(h*ratio))
  if(glCanvas.width!==bw||glCanvas.height!==bh){glCanvas.width=bw;glCanvas.height=bh}
  const doAO=detail&&shadow
  if(doAO)attach(bw,bh)
  gl.bindFramebuffer(gl.FRAMEBUFFER,doAO?fb:null)
  gl.viewport(0,0,bw,bh)
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  const m=ui.sex==='man'?(detail?maleHigh:maleLow):(detail?hi:lo),attr=shader.at
  gl.bindVertexArray(m.vao);gl.useProgram(shader.pr)
  const opts={form:0,all:1,upper:2,neck:3,core:4,wrist:5}
  gl.uniform3f(attr('style'),+ui.clothes,mini?0:+ui.cue,detail?1:0)
  gl.uniform1f(attr('markers'),+(ui.paint&&detail&&!mini))
  let last=null
  for(let item of actors){
   let {fig,cam,clip,tint=0,isolate=0}=item, {right,up,eye,scale,sz,x0,y0,z0,dr}=cam
   if(clip){
    gl.enable(gl.SCISSOR_TEST)
    let [l,t,r,b]=clip;gl.scissor(round(l*ratio),round((h-b)*ratio),max(1,round((r-l)*ratio)),max(1,round((b-t)*ratio)))
   }else gl.disable(gl.SCISSOR_TEST)
   gl.uniform4fv(attr('camX'),[...mul(right,2*scale/w),2*x0/w-1])
   gl.uniform4fv(attr('camY'),[...mul(up,2*sz/h),1-2*y0/h])
   gl.uniform4fv(attr('camZ'),[...mul(eye,-1/dr),-z0/dr])
   gl.uniformMatrix3fv(attr('rot'),false,[right[0],up[0],eye[0],right[1],up[1],eye[1],right[2],up[2],eye[2]])
   if(last!==fig){gl.uniform4fv(attr('bones[0]'),fig.skin);last=fig}
   gl.uniform1f(attr('isolate'),isolate);gl.uniform1f(attr('spread'),fig.spread)
   gl.uniform3f(attr('tune'),fig.bend[0],fig.bend[1],tint)
   gl.drawElements(gl.TRIANGLES,m.ni,gl.UNSIGNED_SHORT,0)
  }
  gl.disable(gl.SCISSOR_TEST);gl.bindVertexArray(null)
  if(doAO){
   gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(ssao.pr)
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sceneTex);gl.uniform1i(ssao.at('tex'),0)
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,zTex);gl.uniform1i(ssao.at('depth'),1)
   gl.uniform3f(ssao.at('spec'),bw,bh,actors[0].cam.scale*ratio)
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
  c.drawImage(glCanvas,0,0,w,h)
 }
 function simple(c,w,h,actors){
  for(const {fig,cam,clip} of actors){
   c.save()
   if(clip){let [l,t,r,b]=clip;c.beginPath();c.rect(l,t,r-l,b-t);c.clip()}
   const pt=fig.points.map(cam.project)
   outline(c,fig.p,pt,cam.scale/8.23,false,false,cam.az)
   if(ui.cue)for(let j of [0,1])circle(c,...pt[5+j],2+.075*cam.scale,j?'#ffac67':'#57d9ce')
   c.restore()
  }
 }
 function stats(){return {active,error,vertices:hi.nv,triangles:hi.ni/3,low:lo.nv,bytes:sourceMotion.byteLength,glError:active?gl.getError():null}}
 return {active:()=>active,ui,pose,FK,qmix,render,camera,stats,sub,add,mul,dot,normalized,rotate,cross}
})()

// One shared time source drives the mirror studio, the roster and the team views.
const M=mannequin,U=M.ui
const limbColors=['#58dfc8','#ffaf73']
const lensNames={whole:'全身',neck:'肩颈',core:'腰胯',armL:'左臂',armR:'右臂',wristL:'左腕',wristR:'右腕'}
function inStudio(){return S.mode==='body'&&S.view==='solo'}
function reflecting(){return inStudio()&&U.mirror}
function armCue(fig,l){
 let sh=fig.J[l?16:8],e=fig.J[l?17:9],w=fig.J[l?19:11]
 let h=w[1]-sh[1],a=M.normalized(M.sub(e,sh)),b=M.normalized(M.sub(w,e)),d=M.dot(a,b)
 if(d<.34)return h>1.35?'屈臂上提':h<-1.5?'屈臂收腰':'屈臂'
 if(h>3.96)return '上举'
 if(h>1.02)return '斜上举'
 if(h<-3.91)return '下垂'
 if(h<-.92)return '斜下伸'
 return d>.68?'平伸':'侧屈'
}
function studioBackground(c,x,w,h,reverse=false,ground=true){
 c.save();c.beginPath();c.rect(x,0,w,h);c.clip()
 let a=c.createLinearGradient(x,0,x+w*.55,h)
 a.addColorStop(0,reverse?'#162f33':'#112b2f')
 a.addColorStop(.49,reverse?'#28494a':'#2d5551')
 a.addColorStop(.93,reverse?'#213d3f':'#234544')
 a.addColorStop(1,'#1b3539');c.fillStyle=a;c.fillRect(x,0,w,h)
 let r=c.createRadialGradient(x+w*.55,h*.335,0,x+w*.51,h*.4,max(w*.62,h*.59))
 r.addColorStop(0,reverse?'#9dc9c31d':'#beeaca2b');r.addColorStop(1,'#0413193a');c.fillStyle=r;c.fillRect(x,0,w,h)
 if(ground){
  const base=h*.779
  let floor=c.createLinearGradient(0,base-13,0,h)
  floor.addColorStop(0,'#09373500');floor.addColorStop(.19,'#81a79e40');floor.addColorStop(1,'#041d229a')
  c.fillStyle=floor;c.fillRect(x,base-13,w,h-base+13)
  line(c,[x,base+10],[x+w,base+10],'#d3f7ff0a')
  line(c,[x+w*.5,60],[x+w*.5,base+8],'#d1f5e509')
 }
 c.restore()
}
function softShadow(c,v,rx,ry,op=.55){
 c.save();c.translate(...v);c.scale(rx,ry)
 let fill=c.createRadialGradient(0,0,0,0,0,1)
 fill.addColorStop(0,'rgba(4,16,20,'+op+')');fill.addColorStop(.44,'rgba(6,24,24,'+(.53*op)+')');fill.addColorStop(1,'rgba(4,18,19,0)')
 c.fillStyle=fill;c.fillRect(-1,-1,2,2);c.restore()
}
function grounding(c,fig,cam){
 let pp=cam.project,s=cam.scale
 let b=[fig.J[0][0],0,fig.J[0][2]]
 softShadow(c,pp(b),s*6.4,s*.87,.43)
 for(let i of [0,2]){
  let a=fig.shoes[i],d=fig.shoes[i+1],y=min(a[1],d[1]),mid=M.mul(M.add(a,d),.5)
  let x=pp([mid[0],0,mid[2]])
  let r=clamp(1/(1+max(0,y)*1.96),.05,1)
  softShadow(c,x,(1.48+(1-r)*.95)*s,s*(.22+.22*(1-r)),.72*r)
 }
}
function pom3d(c,v,r,dim=false){
 let [x,y]=v
 if(r<5){circle(c,x,y,r,'#abe97b');return}
 c.save();c.translate(x,y);c.globalAlpha=dim?.64:.93
 let grad=c.createRadialGradient(-r*.31,-r*.38,r*.03,0,0,r)
 grad.addColorStop(0,'#d5ff8f');grad.addColorStop(.58,'#92dd64');grad.addColorStop(1,'#2c9c57')
 let arr=[]
 for(let i=0;i<72;i++){let a=TAU*i/72,rr=(i%2?.68:.99+.078*Math.cos(i*3.74))*r;arr.push([Math.cos(a)*rr,Math.sin(a)*rr])}
 polygon(c,arr,grad)
 for(let i=0;i<60;i++){
  let a=i*2.241,rr=(.48+.46*Math.sin(9.14*i))*r,k=i%3
  line(c,[Math.cos(a)*rr*.45,Math.sin(a)*rr*.45],[Math.cos(a+.107)*rr,Math.sin(a+.107)*rr],['#d8ffb2a3','#22753f7a','#daf990b9'][k],max(1,r*.06))
 }
 c.restore()
}
function ballLayer(c,fig,cam,dim=false){
 if(!S.balls)return
 for(let l of [0,1]){
  if(!fig.p.points[13+l]||fig.p.level===5)continue
  let v=cam.project(fig.tips[l])
  pom3d(c,v,cam.scale*.943,dim)
 }
}
function ribbon(c,fig,cam,limb=2){
 for(let l of [0,1]){
  if(limb<2&&l!==limb)continue
  let prev=null,p=fig.p
  for(let j=16;j>=0;j--){
   let q=poseAt(p.time-.04*j,p.i)
   if(!q||q.k>2||q.flags&2){prev=null;continue}
   let other=M.pose(q)
   if(!other){prev=null;continue}
   let v=cam.project(other.tips[l])
   let a=(1-j/17)
   if(prev&&len(v,prev)<cam.scale*3.2){
    c.save();c.globalAlpha=.09+.73*a;line(c,prev,v,limbColors[l],1.4+a*1.1);c.restore()
   }
   prev=v
  }
 }
}
function orientText(az,flip){
 let an=(round(az/rad)%360+360)%360
 if(an===0)return flip?'正面镜像':'正面原向'
 if(an===180)return flip?'背面镜像':'背面同向'
 if(an===90||an===270)return (an===90?'右侧机位':'左侧机位')+(flip?' · 镜像':'')
 return (an>180?'左转 '+(360-an):'右转 '+an)+'°'+(flip?' · 镜像':'')
}
function caption(c,x,y,main,small='',col='#dbf0e9',align='left',sz=12){
 txt(c,x,y,main,sz,col,630,align)
 if(small)txt(c,x,y+18,small,max(10,sz-1),'#bfd6d1',430,align)
}
function detailTarget(fig,key){
 let left=key.endsWith('L'),l=left?0:1
 let a=left?8:16,e=left?9:17,b=left?11:19
 let center=fig.J[0],width=7.2,height=7.5
 if(key==='legs'){
  center=M.add(fig.J[0],[0,-3.67,0]);width=11.9;height=11.65
 }else if(key==='neck'){
  center=M.mul(M.add(fig.J[4],fig.J[5]),.5);width=7.83;height=6.25
 }else if(key==='core'){
  center=M.mul(M.add(fig.J[0],fig.J[2]),.5);width=6.49;height=6.68
 }else if(key.startsWith('arm')){
  center=M.mul(M.add(M.add(fig.J[a],fig.tips[l]),M.mul(fig.J[e],.43)),1/2.43);width=7.14;height=7.6
 }else if(key.startsWith('wrist')){
  center=M.mul(M.add(M.add(fig.J[e],fig.tips[l]),M.mul(fig.J[b],2.72)),1/4.72);width=4.19;height=4.41
 }
 return {center,width,height}
}
const wSmall=w=>w<265
function studioShot(fig,x0,x1,h,az,flip,lens,el,primary,reference=false){
 const width=x1-x0
 let scale,center=[0,9.55,0],cx=x0+width*.5,cy=h*.502
 const fitHeight=max(124,h-(wSmall(width)?86:106))
 if(lens==='whole'){
  const ex=clamp(fig.floor-8.4,0,8)
  let bias=clamp((7.55-fig.floor)*.56,0,2.85)
  if(fig.p.level===5||fig.p.level===6)bias=0
  let y0=9.42+ex*.72
  center=[0,y0,0]
  // Avoid chasing hands or feet with the full-body camera. Move framing only for a lift or an off-axis reach.
  scale=min(width/15.15,fitHeight/19.99)
  let test=M.camera({cx:0,cy:0,az,el,scale:1,flip,origin:[0,0,0]})
  const pts=[...fig.points,...fig.shoes,fig.ends[6],...fig.tips],pt=pts.map(test.project)
  let xs=pt.map(v=>v[0]),ys=pt.map(v=>-v[1])
  let L=min(...xs)-.93,R=max(...xs)+.93,T=max(...ys)+.98,B=min(...ys)-.4
  if(ex>.5){B=min(B,0);T=max(T,18.3+ex)}
  scale=min(scale,width/(R-L+.68),fitHeight/(T-B+.25))
  let dx=(R+L)*.5
  let dh=clamp(y0,T-fitHeight*.5/scale,B+fitHeight*.5/scale)
  center=[0,0,0]
  cy=(wSmall(width)?h*.50:h*.477)+dh*scale
  cx-=clamp(0,R-width*.48/scale,L+width*.48/scale)*scale
  if(width<255)cx=x0+width*.5-clamp(0,R-width*.48/scale,L+width*.48/scale)*scale
  if(!reference){cx+=U.pan[0];cy+=U.pan[1]+dh*scale*(U.zoom-1);scale*=U.zoom}
 }else{
  let d=detailTarget(fig,lens)
  center=d.center
  scale=min((width-18)/d.width,(h-115)/d.height)*U.zoom
  cx+=U.pan[0];cy+=U.pan[1]+4
 }
 const cam=M.camera({cx,cy,scale,az,el,origin:center,flip})
 let isolate=U.isolate&&/[LR]$/.test(lens)?(lens.endsWith('L')?1:-1)*(lens.startsWith('wrist')?2:1):0
 return {fig,cam,clip:[x0,0,x1,h],lens,primary,reference,isolate}
}

// Shared group rendering. The court remains in audience coordinates in all group views.
function teamActor(p,F,cam){
 const b=F(p.X,0,p.Z),unit=8.235
 let fig=M.pose(p);if(!fig)return null
 let eyeHeight=cam.top?0:cam.el
 let bodycam=M.camera({cx:b[0],cy:b[1],az:cam.az,el:cam.el,scale:cam.sx*unit,sz:cam.top?cam.sz*unit:cam.sx*unit,front:cam.front,z0:cam.depth(p.X,p.Z)/unit*Math.cos(cam.el),world:true})
 return {fig,cam:bodycam,tint:p.i===S.id?.74:0}
}
function avatarMini(c,p,x,y,w,h,overlay=false,light=false){
 const fig=M.pose(p)
 if(!fig)return
 let v=unitCamera(fig,x,y,w,h,overlay)
 let real=M.ui.mirror&&inStudio()
 const a=fig.points.map(v.project)
 if(overlay){
  const skinCol=light?'#135a4d':'#ecfffb'
  bones(c,a,v.scale/8.24,false,light)
  for(let j=0;j<2;j++)circle(c,...a[5+j],max(1.5,v.scale*.34),limbColors[j],light?'#115147':'#16352c',.73)
  if(S.balls)for(let j=0;j<2;j++)if(p.points[j+13])pom(c,a[j+13],v.scale*.88,light)
  return
 }
 M.render(c,w,h,[{fig,cam:v}],{detail:false,mini:true,quality:.90})
}
function unitCamera(fig,x,y,w,h,individual=false){
 let list=[...fig.shoes,fig.ends[6],...fig.points]
 let xx=list.map(q=>q[0]),yy=list.map(q=>q[1])
 let l=min(...xx)-.90,r=max(...xx)+.90,t=max(...yy)+.94,b=min(...yy)-.55
 let z=min((w-7)/max(12.4,r-l),(h-6)/max(18.85,t-b))
 return M.camera({cx:x+w*.5,cy:y+h*.51,scale:z,origin:[(l+r)/2,(b+t)/2,0],flip:individual&&inStudio()&&U.mirror})
}
function studioGrid(c,w,h,people,spots){
 const cols=w<532?5:7,rows=Math.ceil(14/cols),cw=(w-16)/cols,ch=(h-84)/rows
 let actors=[]
 for(let i=0;i<14;i++){
  let x=8+(i%cols)*cw,y=42+Math.floor(i/cols)*ch,sel=i===S.id,fig=M.pose(people[i])
  box(c,x+2,y+2,cw-4,ch-4,9,sel?'#534037':'#ffffff09',sel?'#ffb681':'#ffffff1c')
  if(fig){
   let cam=unitCamera(fig,x+3,y+5,cw-6,ch-11)
   actors.push({fig,cam,clip:[x+2,y+2,x+cw-2,y+ch-2]})
  }else txt(c,x+cw/2,y+ch/2,people[i]?'遮挡':'缺测',10,'#adc5bf')
  spots[i]=[x+cw/2,y+ch/2,Math.min(cw,ch)*.52,[[x+14,y+14]]]
 }
 M.render(c,w,h,actors,{quality:.97})
 for(let q of actors){
  let [x,y,r,b]=q.clip;c.save();c.beginPath();c.rect(x,y,r-x,b-y);c.clip();ballLayer(c,q.fig,q.cam);c.restore()
 }
 for(let i=0;i<14;i++){
  let x=8+(i%cols)*cw,y=42+Math.floor(i/cols)*ch,sel=i===S.id
  txt(c,x+9,y+13,idName(i)+(people[i]?.role?(cw>95?' 同组示范':' 补'):''),10,people[i]?.role?'#ffdc76':sel?'#ffbe84':'#cce4db',680,'left')
 }
}
function studioMeta(people,part){
 const studio=inStudio(),on=S.mode==='body'
 const p=people[S.id],fig=on?M.pose(p):null
 document.body.classList.toggle('isStudio',studio)
 document.body.classList.toggle('isBody',on)
 document.querySelector('#view [data-k=solo]').textContent=on?'跟练':'单人'
 $('studioTools').hidden=!studio
 $('studioCue').hidden=!studio
 $('practice').hidden=!studio
 $('traceName').textContent=studio?'手部轨迹':'轨迹'
 $('numberLabel').hidden=studio
 if(!studio)return
 document.querySelector('.zoom').style.visibility=''
 let message='比赛估计 · 握姿与纵深待核'
 if(fig){
  const label=p.event&&p.power>.4?p.event.name:''
  if(S.ideal)message=label?'教学推定 · '+label:'校正站位 · 动作按录像推算'
  if(p.feet===3)message='教学推定 · 后收换脚'
  if(p.feet===7)message='教学推定 · 腰际定拳 · 交替踢腿'
  if(p.feet===4)message='教学推定 · 弓步前推'
  if(p.feet===5)message='教学推定 · 单膝低位'+(label?' · '+label:'')
  if(p.level===5)message='侧翻 · 支撑为示意'
  else if(p.level===6)message='滚翻 · 过身为示意'
  else if(p.level===4)message='托举 · 高度与组位示意'
  else if(!label&&(p.k>1||p.flags&3))message='编号或动作待核'
 }else message=p?'遮挡 · 动作留空':'暂无姿态'
 $('stageNote').textContent=p?.role?'同组示范 · '+p.event.name+' · 本人被遮挡':message
 $('meta').textContent=idName(S.id)+' 号　/　'+part
 let legend=U.paint?'橙 · 大拳眼　蓝 · 小拳眼　握姿为示意':U.cue?'青 · 本人左腕　橙 · 本人右腕':'拖动旋转 · 双击复位'
 if($('muscleLegend').textContent!==legend)$('muscleLegend').textContent=legend
 $('isolateBox').hidden=!/[LR]$/.test(U.lens)||!M.active()
 $('isolate').checked=!!U.isolate
 $('studioCue').title='拖动旋转，按住 Shift 拖动平移'
 $('quickClass').textContent=p?.feet===3||p?.feet===4?'拆看步法 ↗':p?.event?.lesson&&p.power>.4?p.event.same?'拆看手位 ↗':'相近手位 ↗':'手位对练 ↗'
}
function controlsStudio(){
 active('lens',U.lens)
 $('mirror').setAttribute('aria-pressed',U.mirror)
 $('mirror').disabled=U.split&&U.lens==='whole'
 $('dual').setAttribute('aria-pressed',U.split&&U.lens==='whole')
 $('cueBand').checked=U.cue;$('axis').checked=U.paint
 $('camSelect').value=U.split&&U.lens==='whole'?'wall':String(round(U.angle/rad))
 if(!$('camSelect').value)$('camSelect').value='free'
}
function restoreRig(all=true){
 if(all){U.angle=0;U.tilt=0}
 U.pan=[0,0];U.zoom=1;controlsStudio()
}
function changeLens(next){
 U.lens=next;U.isolate=false
 restoreRig(true)
 if(next.endsWith('L'))U.angle=-.34
 if(next.endsWith('R'))U.angle=.34
 controlsStudio();refresh()
}
function linkStudio(){
 $('mirror').onclick=()=>{U.mirror=!U.mirror;controlsStudio();refresh()}
 $('dual').onclick=()=>{U.split=U.lens!=='whole'||!U.split;U.lens='whole';U.mirror=true;U.isolate=false;restoreRig();refresh()}
 $('camSelect').onchange=e=>{if(e.target.value!=='free'){
  U.split=e.target.value==='wall';U.angle=U.split?0:Number(e.target.value)*rad
  if(U.split){U.lens='whole';U.mirror=true}
  if(!U.split)U.mirror=Math.abs(U.angle)<.1
  U.tilt=0;restoreRig(false);refresh()}}
 for(let v of all('#lens [data-k]'))v.onclick=()=>changeLens(v.dataset.k)
 $('cueBand').onchange=e=>{U.cue=e.target.checked;refresh()}
 $('isolate').onchange=e=>{U.isolate=e.target.checked;refresh()}
 $('axis').onchange=e=>{U.paint=e.target.checked;if(U.paint){S.balls=false;$('balls').checked=false}refresh()}
 $('restart').onclick=()=>{hold();cancelPreparation();clearLoop();go(S.origin)}
 $('practice').onclick=preparePhrase
 controlsStudio()
}
let prep=null
function cancelPreparation(){
 if(!prep)return
 clearTimeout(prep.handle);prep=null
 $('prep').hidden=true;$('practice').classList.remove('on');$('practice').innerHTML=icon('repeat')+'跟练八拍'
}
function preparePhrase(){
 if(prep){cancelPreparation();return}
 hold();clearLoop()
 const idx=phraseAt(),lo=onBeat(idx*8),hi=onBeat(idx*8+8)
 if(lo>=TOTAL){toast('当前八拍已超出片长');return}
 go(lo);prep={idx,lo,hi,left:4}
 $('practice').classList.add('on');$('practice').textContent='取消预备'
 $('prep').hidden=false
 function tick(){
  if(!prep)return
  if(prep.left<=0){
   cancelPreparation();setLoop(lo,hi,'八拍');play();return
  }
  $('prep').innerHTML='<span>第 '+(idx+1)+' 组 · 跟练预备</span><b>'+prep.left+'</b>'
  prep.left--;prep.handle=setTimeout(tick,1000*step()/Number($('speed').value))
 }
 tick()
}

// Same posed mesh drawn in world space and reflected about a single studio wall.
function roomWall(c,w,h,foot,slot){
 const wall=x=>h*.802-(x-w*.51)*h*.073/w
 let grad=(x,y,u,v,stops)=>{let g=c.createLinearGradient(x,y,u,v);for(let [i,k] of stops)g.addColorStop(i,k);return g}
 c.fillStyle=grad(0,0,0,h,[[0,'#142b30'],[.75,'#244146'],[1,'#132d31']])
 c.fillRect(0,0,w,h)
 let edge=w>.98*h?max(12,.026*w):6,left=edge,right=w-edge
 c.save()
 c.beginPath();c.moveTo(left,0);c.lineTo(right,0);c.lineTo(right,wall(right));c.lineTo(left,wall(left));c.closePath();c.clip()
 c.fillStyle=grad(left,0,right,h*.46,[[0,'#294546'],[.28,'#416562'],[.63,'#345453'],[1,'#203d41']])
 c.fillRect(0,0,w,h)
 let g=c.createRadialGradient(w*.31,h*.305,0,w*.31,h*.39,max(w*.6,h*.63))
 g.addColorStop(0,'#b2d9c736');g.addColorStop(.61,'#76ae9c0c');g.addColorStop(1,'#0c212730');c.fillStyle=g;c.fillRect(0,0,w,h)
 // Baseboard and the reflected dance floor recede behind the image.
 let y=h*.557
 polygon(c,[[0,y+.024*h],[w,y-.018*h],[w,h],[0,h]],grad(0,y,0,h*.85,[[0,'#1f403f8c'],[.44,'#7099906a'],[1,'#38565b9c']]))
 for(let z=0;z<3;z++)line(c,[left,y+.024*h-z*4],[right,y-.018*h-z*4],['#d5ebe62a','#122c352b','#e7f8eb11'][z],z===1?3:1)
 for(let j=-6;j<12;j++){
  let x0=j*w*.123
  line(c,[x0,h*.555],[w*.57+(x0-w*.57)*1.61,h*.866],'#d4ebdf0c')
 }
 let p=w*.055
 for(let d of [.115,.478,.847]){
  let x=d*w
  line(c,[x,0],[x,wall(x)],'#102f3048',1.3)
  line(c,[x+1.4,0],[x+1.4,wall(x)],'#ddffff28',1)
 }
 for(let d of [.17,.556,.608,.937]){
  let x=d*w,th=(d===.556?.047:.016)*w
  polygon(c,[[x,0],[x+th,0],[x+th-w*.235,h],[x-w*.235,h]],grad(x,0,x-w*.24,h*.72,[[0,'#e0fff815'],[1,'#f4fffa00']]))
 }
 c.restore()
 for(let x of [left,right]){
  line(c,[x,0],[x,wall(x)],'#77948b',2.5)
  line(c,[x+1.5,0],[x+1.5,wall(x)],'#cbddcf55',1)
 }
 polygon(c,[[0,wall(0)],[w,wall(w)],[w,h],[0,h]],grad(0,h*.753,0,h,[[0,'#466762'],[.3,'#385755'],[1,'#112a30']]))
 for(let j=-9;j<14;j++){
  let x0=j*w*.104
  line(c,[x0,wall(x0)],[x0+(x0-w*.61)*.6,h],'#b0ccc316')
 }
 for(let j of [.067,.163,.276])line(c,[0,wall(0)+j*h],[w,wall(w)+j*h],'#c6e9e517')
 line(c,[0,wall(0)],[w,wall(w)],'#112c32',6)
 line(c,[left,wall(left)-3],[right,wall(right)-3],'#ccded99a',2)
 line(c,[0,wall(0)+5],[w,wall(w)+5],'#d8ede929')
}
function poseViews(c,w,h,fig,drill,detail){
 let actors=[],isClose=U.lens!=='whole'
 const dir=drill&&drill.sideShift?drill.sideShift:0
 if(U.split&&!isClose){
  let narrow=w<h*1.1
  let scale=min(h/(drill?.feet?19.55:22.38),w/(drill?.sideShift?40.1:30.6))
  let height=max(0,fig.floor-8.4)
  if(height>0)scale*=18.7/(18.7+height*.83)
  if(fig.p.level===5||fig.p.level===6)scale*=1.01
  let theta=(narrow?.235:.321)
  let cx1=w*(narrow?.258:.316),cx2=w*(narrow?.746:.687)
  let cy1=h*(narrow?.682:.686),cy2=h*(narrow?.858:.895)
  if(narrow&&scale*19<h*.55){cy1=h*.633;cy2=h*.791}
  roomWall(c,w,h,cy2,cx2)
  const sc=scale*U.zoom,far=sc*(narrow?.846:.802)
  const arr=[[cx1,cy1,far,U.angle-theta,true,.080+U.tilt],[cx2,cy2,sc,Math.PI+U.angle+theta,false,.107+U.tilt]]
  for(let j=0;j<2;j++){
   let [cx,cy,z,az,flip,el]=arr[j]
   const cam=M.camera({cx:cx+U.pan[0],cy:cy+U.pan[1]+(U.zoom-1)*z*8/U.zoom,scale:z,az,el,flip,origin:[dir,0,drill?.z||0],z0:j?12:-12})
   actors.push({cam,fig,reflection:!j})
  }
 }else{
  studioBackground(c,0,w,h,false,!isClose)
  let a=studioShot(fig,0,w,h,U.angle,U.mirror,U.lens,U.tilt,true)
  if(drill&&!isClose){
   let z=min((w-22)/(drill.feet?20.2:15.4),(h-59)/(drill.feet?17.85:19.64))*U.zoom
   let origin=[dir,drill.feet?8.42:9.36,drill.z||0]
   a.cam=M.camera({cx:w*.5+U.pan[0],cy:h*.5+U.pan[1],scale:z,az:U.angle,el:U.tilt,flip:U.mirror,origin})
  }
  actors.push(a)
 }
 for(let a of actors){
  if(!isClose)grounding(c,fig,a.cam)
  if(!drill&&S.trace)ribbon(c,fig,a.cam,U.lens.endsWith('L')?0:U.lens.endsWith('R')?1:2)
  if(drill?.trails)drill.trails(c,a.cam)
 }
 M.render(c,w,h,actors,{detail:true,quality:detail?1:.86,shadow:true})
 for(let a of actors){
  if(drill?.pom&& !isClose){for(let s of fig.tips)pom3d(c,a.cam.project(s),a.cam.scale*.86)}
  else if(!drill&&!isClose)ballLayer(c,fig,a.cam)
 }
 if(U.split&&!isClose&&w>342){
  let label='镜中',x=actors[0].cam.cx
  txt(c,x,h*.748,label,10.5,'#e6faf094',580)
 }
 if(!M.active()){
  box(c,w*.5-111,47,222,24,6,'#714516')
  txt(c,w*.5,59,'WebGL 2 不可用 · 轮廓兼容显示',12,'white',600)
 }
}
function countBadge(c,x,y,n,phase,title='',r=19){
 circle(c,x,y,r,'#112b2ddd','#cafcc046',1)
 c.beginPath();c.arc(x,y,r-1,-Math.PI/2,-Math.PI/2+TAU*clamp(phase,0,1));c.lineWidth=2;c.strokeStyle='#cffc8e';c.stroke()
 txt(c,x,y+.6,n,r*.97,'#e1ffb8',720)
 if(title)txt(c,x,y+r+14,title,11,'#edf6e5',600)
}
function studioFrame(c,w,h,p){
 let fig=M.pose(p)
 if(!fig){
  studioBackground(c,0,w,h)
  txt(c,w/2,h*.46,p?'当前队员被遮挡':'此处没有可用姿态',w<520?16:19,'#eef6f0',620)
  txt(c,w/2,h*.46+32,'请切换队员，或对照原片查看这一拍',12,'#b8cfc8')
  return
 }
 poseViews(c,w,h,fig,null,paused())
 if(U.lens==='whole'){
  let b=beat(),n=b<0?'–':b>=288?'✓':String((b%8)+1)
  let s=b<0?'预备':b>=288?'保持':D.phrases[phraseAt()].cues[b%8]
  countBadge(c,U.split?w*.5:w-43,w<518?51:69,n,(S.t-onBeat(b))/step(),w<518?'':s,w<518?13:19)
 }
}

const paths={
 body:'<circle cx="12" cy="4" r="2.15"/><path d="M8 8l-5 6 1.7 1.3 4-4 .7 4-.8 6h2l1.4-5 1.4 5h2l-.8-6 .7-4 4 4L21 14l-5-6z"/>',
 mirror:'<path d="M12 3v3m0 4v4m0 4v3M9 6l-6 3v6l6 3zm6 0l6 3v6l-6 3z"/>',
 restart:'<path d="M3 4v6h6M4 9a8.5 8.5 0 1 1 1 9M12 8v5l3 2"/>',
 dot:'<circle cx="12" cy="12" r="7"/><path d="M12 2l-2 4h4zM12 11v4"/>',
 stick:'<circle cx="12" cy="4" r="2"/><path d="M5 7l7 3 7-3m-7 0v7l-5 7m5-7 5 7"/>',
 line:'<path d="M10 5a2.25 2.25 0 1 0 4 0a2.25 2.25 0 1 0-4 0M10 8L3 5l-1 2 7 4v3l-4 6 2 1 5-5 5 5 2-1-4-6v-3l7-4-1-2-7 3z"/>',
 grid:'<path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z"/>',
 multi:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6m1 3q4 1 4 6"/>',
 save:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.3Q12 12 12 14m0 3v.2"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',shrink:'<path d="M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"/>',
 prev:'<path d="m15 6-6 6 6 6"/>',next:'<path d="m9 6 6 6-6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
 video:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/>',
 swap:'<path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>',
 play:'<path d="m7 4 13 8-13 8z" fill="currentColor"/>',pause:'<path d="M7 5h3v14H7zm7 0h3v14h-3z" fill="currentColor"/>',
 frameL:'<path d="M5 5v14m13-14-9 7 9 7z"/>',frameR:'<path d="M19 5v14M6 5l9 7-9 7z"/>',
 skipL:'<path d="m12 6-8 6 8 6zm8 0-8 6 8 6z" fill="currentColor"/>',skipR:'<path d="m4 6 8 6-8 6zm8 0 8 6-8 6z" fill="currentColor"/>',
 repeat:'<path d="M4 11V9a4 4 0 0 1 4-4h12m-4-3 4 3-4 4M20 13v2a4 4 0 0 1-4 4H4m4 3-4-3 4-4"/>',
 pulse:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6m2.5-9a8.5 8.5 0 0 1 0 12"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>'
}
function icon(n){return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[n]+'</svg>'}
all('[data-icon]').forEach(v=>v.insertAdjacentHTML('afterbegin',icon(v.dataset.icon)))
const video=$('video'),stage=$('stage'),dialog=$('dialog')
let lastBeat=-9,lastPhrase=-9,lastNode=-1,oldTime=-1,infoTimer,ready=false,fail=false,fallbackPlay=false,liveStamp=0,progress=0,handle=null
function toast(s){$('toast').innerText=s;$('toast').hidden=false;clearTimeout(infoTimer);infoTimer=setTimeout(()=>$('toast').hidden=true,2600)}
function paused(){return fail?!fallbackPlay:video.paused}
function step(){return 60/S.bpm}
function onBeat(i){return S.origin+i*step()}
function beat(t=S.t){return Math.floor((t-S.origin+.001)/step())}
function phraseAt(t=S.t){return clamp(Math.floor(beat(t)/8),0,35)}
function nodeAt(t=S.t){let i=0;while(i+1<D.nodes.length&&D.nodes[i+1].a<=t+.001)i++;return i}
function about(i){return D.nodes[clamp(i,0,D.nodes.length-1)]}
function active(id,k){for(let v of all('#'+id+' [data-k]')){let match=v.dataset.k===k;v.classList.toggle('active',match);v.setAttribute('aria-pressed',match)}}
function playing(){ $('play').innerHTML=icon(paused()?'play':'pause');$('volume').innerHTML=icon(video.muted?'mute':'sound') }
function setLoop(lo,hi,label){
 if(S.walk&&label!=='转场')clearLoop()
 lo=clamp(lo,0,TOTAL-.02);hi=clamp(hi,0,TOTAL)
 if(hi-lo<.06){toast('结束点需晚于起点');return}
 S.loop={lo,hi,label};S.mark=null;$('loop').classList.add('on');$('loop').innerHTML=icon('repeat')+label
 $('range').textContent=fmt(lo)+' – '+fmt(hi);$('loopPhrase').classList.toggle('on',label==='八拍')
 $('loops').hidden=false;go(lo,true)
}
function clearLoop(){
 if(S.walk){S.walk=false;$('walk').classList.remove('on');$('walk').textContent='走位分解'
  if(S.beforeWalk){Object.assign(S,S.beforeWalk);active('view',S.view);active('style',S.mode);$('enlarge').classList.toggle('on',S.view==='solo');lastPhrase=-1}
  document.querySelector('.zoom').style.visibility=['solo','grid'].includes(S.view)?'hidden':''
  S.beforeWalk=null
 }
 S.loop=null;S.mark=null;$('range').textContent='';$('loop').classList.remove('on');$('loop').innerHTML=icon('repeat')+'循环'
 $('loopPhrase').classList.remove('on');paintTimeline();draw(true)
}
function go(t,internal=false){
 if(!internal)cancelPreparation()
 t=clamp(t,0,TOTAL-.02)
 if(!internal&&S.loop&&(t<S.loop.lo-.001||t>=S.loop.hi-.001))clearLoop()
 S.t=t;liveStamp=performance.now()
 if(!fail&&ready)video.currentTime=t
 draw(true)
}
function walk(){
 if(S.walk){hold();clearLoop();$('loops').hidden=true;return}
 let idx=nodeAt()
 if(idx===D.nodes.length-1){toast('已是最后一个队形');return}
 clearLoop()
 S.beforeWalk={view:S.view,mode:S.mode,zoom:S.zoom,x:S.x,y:S.y}
 S.walk=true;S.view='top';S.mode='dot';S.zoom=1;S.x=S.y=0
 active('view','top');active('style','dot')
 $('enlarge').classList.remove('on');$('walk').classList.add('on');$('walk').textContent='退出分解'
 document.querySelector('.zoom').style.visibility=''
 lastPhrase=-1;setLoop(about(idx).t,about(idx+1).t,'转场');play()
}
function solo(){
 const last=S.view==='solo'
 if(!last)S.prevView=S.view
 mode('view','view',last?(S.prevView||'orbit'):'solo')
}
function hold(){cancelPreparation();fallbackPlay=false;video.pause();playing()}
function play(){
 if(!ready&&!fail)return
 if(S.t>=TOTAL-.025)go(S.loop?S.loop.lo:BASE,true)
 if(fail){fallbackPlay=true;liveStamp=performance.now();playing();schedule();return}
 video.play().catch(e=>{if(e.name!=='AbortError')toast('无法播放，请用 Chrome 或 Safari 打开本页')})
}
function toggle(){if(prep){cancelPreparation();return}if(paused())play();else hold()}
function schedule(){if(handle===null)handle=requestAnimationFrame(tick)}
function tick(now){
 handle=null
 if(paused())return
 let t=fail?S.t+(now-liveStamp)/1000*Number($('speed').value):video.currentTime
 liveStamp=now
 if(S.loop&&t>=S.loop.hi-.002){go(S.loop.lo,true)}
 else if(t>=TOTAL){S.t=TOTAL-.02;hold();draw(true)}
 else if(!video.seeking||fail){S.t=t;draw()}
 if(!paused())schedule()
}
video.onplay=()=>{playing();schedule()}
video.onpause=()=>{playing();if(!video.seeking&&ready&&!fail&&!video.ended){S.t=min(video.currentTime,TOTAL-.02);draw(true)}}
video.onended=()=>{if(S.loop){go(S.loop.lo,true);play()}else{hold();S.t=TOTAL-.02;draw(true)}}
video.onseeked=()=>{if(!video.seeking)draw(true)}
video.onloadeddata=()=>draw(true)
video.onloadedmetadata=()=>{ready=true;video.currentTime=S.t;draw(true)}
video.onerror=()=>{fail=true;ready=false;toast('原片解码不可用，已切到静音模型回放');draw(true)}
function loadMedia(){draw(true);video.src='assets/competition-9352c6c556.mp4'}
function stepFrame(dir){hold();go((round(S.t*50)+dir)/50)}
function stepBeat(dir){hold();let b=(S.t-S.origin)/step();go(onBeat(dir>0?Math.floor(b+.015)+1:Math.ceil(b-.015)-1))}
function choose(i){S.id=(i+14)%14;lastPhrase=-9;draw(true)}
function jumpPhrase(i){hold();clearLoop();go(onBeat(clamp(i,0,35)*8))}
function jumpNode(i){hold();clearLoop();go(about(i).t)}
function loopPhrase(){let i=phraseAt();if(S.loop&&S.loop.label==='八拍'){clearLoop();return}setLoop(onBeat(i*8),onBeat(i*8+8),'八拍');play()}
function makeSection(tag,parent,css){let v=document.createElement(tag);if(css)v.className=css;parent.appendChild(v);return v}
function detail(people){
 let p=people[S.id],s=surface($('focus'));if(!s)return
 let {c,w,h}=s
 c.fillStyle='#152e31';c.fillRect(0,0,w,h)
 const mid=round(w*.5)
 c.fillStyle='#23383a';c.fillRect(mid,0,w-mid,h)
 for(let j=1;j<=4;j++)line(c,[8,h*j/5],[mid-9,h*j/5],'#afdacc15',.8)
 let solo=S.mode==='dot'?'stick':S.mode
 fitted(c,p,2,1,mid-4,h-2,solo,false,true,true)
 const ok=video.readyState>=2&&!fail
 if(p&&ok){
  let span=clamp(p.size*1.56,155,305),wy=span,wx=span*(w-mid)/h
  let x=clamp(p.cx-wx/2,0,1280-wx),y=clamp(p.cy-wy*.50,0,max(0,360-wy))
  c.save();if(reflecting()){c.translate(w+mid,0);c.scale(-1,1)}
  c.drawImage(video,x,y,wx,wy,mid,0,w-mid,h)
  const gx=mid+(p.cx-x)/wx*(w-mid),gy=(p.cy-y)/wy*h
  let r=clamp((p.size*.24)/wx*(w-mid),12,mid*.37),rh=r*1.68
  c.strokeStyle='#fff9ddca';c.lineWidth=1.3
  if(!p.role)for(let k of [-1,1])for(let z of [-1,1]){
   let a=[gx+k*r,gy+z*rh];line(c,a,[a[0]-k*5,a[1]],'#ffefc9df',1.2);line(c,a,[a[0],a[1]-z*5],'#ffefc9df',1.2)
  }
  c.restore()
 }else txt(c,(mid+w)/2,h/2,!p?'未定位':fail?'原片不可用':'载入原片中',11,'#b0c5bc')
 let mirrorOn=reflecting(),sz=mirrorOn?54:31
 box(c,mid+6,6,sz,16,4,'#102221aa');txt(c,mid+6+.5*sz,14,mirrorOn?'原片镜像':'原片',10,'#fff')
 if(p?.role){
  box(c,mid+6,h-24,Math.min(w-mid-10,96),18,5,'#271a0be8')
  txt(c,mid+12,h-15,'原片遮挡',10,'#ffce81',600,'left')
 }
 if(S.mode==='body'){box(c,6,6,32,16,4,'#102221aa');txt(c,22,14,'骨架',10,'#fff')}
 line(c,[mid,0],[mid,h],'#f5fffc36')
 let state=!p?'缺测':p.k===1?(p.flags&3?'编号待核':'暂定跟踪'):names[p.k]
 $('quality').className=(!p||p.k!==1||p.flags&3)?'warn':''
 $('quality').textContent=state
 $('member').innerHTML='<b>'+idName(S.id)+'</b>个人动作'
 $('summary').innerHTML=!p||p.k===7?'遮挡或缺测，动作留空':facing(p)+'<i></i>'+levels[p.level]+'<i></i>左'+arm(p,0)+' · 右'+arm(p,1)
 if((S.mode==='body'||S.ideal)&&p&&p.k!==7){
  let fig=M.pose(p);if(fig)$('summary').innerHTML=facing(p)+'<i></i>'+levels[p.level]+'<i></i>左'+armCue(fig,0)+' · 右'+armCue(fig,1)
 }
 for(let i=0;i<14;i++){
  let v=$('roster').children[i],q=people[i],miss=!q||q.k===7
  v.className=[i===S.id?'pick':'',miss?'gap':q.k!==1||(q.flags&3)?'doubt':''].join(' ')
  v.setAttribute('aria-pressed',i===S.id)
  v.title=idName(i)+' 号 · '+(q?names[q.k]+(q.flags&3?' / 待核':''):'无定位')
 }
}
function movie(people){
 if(!S.compare)return
 let s=surface($('movie'));if(!s)return
 let {c,w,h}=s
 if(video.readyState>=2&&!fail){c.save();if(reflecting()){c.translate(w,0);c.scale(-1,1)}c.drawImage(video,0,0,w,h);c.restore()}
 else txt(c,w*.5,h*.5,'原片画面暂不可用',12,'#e0eae4')
 for(let p of people.filter(Boolean)){
  if(p.role)continue
  let x=(reflecting()?1280-p.cx:p.cx)*w/1280,y=p.cy*h/360,hh=p.size*h/360,selected=p.i===S.id
  if(selected){
   c.save();if(p.k!==1)c.setLineDash([4,3])
   box(c,x-.28*hh,y-.61*hh,hh*.56,hh*1.2,6,null,'#ffc382',2);c.restore()
  }
  if(!S.nums&&!selected)continue
  let yy=clamp(y-.66*hh,11,h-12)
  box(c,x-10,yy-7,20,14,4,selected?'#ffb57b':'#11262ad9')
  txt(c,x,yy,idName(p.i),10,selected?'#2e1308':'white',650)
 }
}
function paintTimeline(){
 let s=surface($('timeline'));if(!s)return
 let {c,w,h}=s,Y=h*.36,x=t=>t/TOTAL*w
 if(S.loop)box(c,x(S.loop.lo),0,x(S.loop.hi-S.loop.lo),h-12,4,'#e0f2de')
 for(let i=0;i<w;i+=3){
  let t=i/w*TOTAL,v=D.wave[Math.floor(t*10)]||0,hh=max(1.3,v*(h-21)*.0049)
  line(c,[i,Y-hh],[i,Y+hh],t<S.t?'#168470':'#b8ccc5',1.65)
 }
 for(let node of D.nodes){
  const X=x(node.t);line(c,[X,2],[X,h-14],node.t<=S.t?'#247e6d75':'#73958b66',1)
  polygon(c,[[X-2,1],[X+2,1],[X,5]],'#417e70')
 }
 for(let n=0;n<=120;n+=(w<580?30:15)){let a=x(n);txt(c,a,h-6,fmt(n,true),10,'#657d77',500,n===0?'left':n===120?'right':'center')}
 const X=x(S.t)
 line(c,[X,2],[X,h-13],'#c85820',1.8);circle(c,X,Y,4.7,'#ec8343','#fff',1.5)
 if(S.mark!==null){let a=x(S.mark);line(c,[a,2],[a,h-13],'#172e28',1.4);txt(c,a,8,'A',10,'#132c24',800)}
 $('timeline').setAttribute('aria-valuenow',S.t.toFixed(2))
}
function film(i){
 let a=D.phrases[i]
 $('phrase').value=i;$('phraseName').textContent=a.title;$('lesson').textContent=a.note
 for(let j=0;j<8;j++){
  let btn=$('beats').children[j],time=onBeat(i*8+j),arr=scene(time),p=arr[S.id]
  btn.disabled=time>=TOTAL||time<0
  const s=surface(btn.querySelector('canvas'))
  btn.querySelector('.verb').textContent=a.cues[j]
  if(s&&time<TOTAL&&time>=BASE){
   if(S.beatView==='one')fitted(s.c,p,0,0,s.w,s.h,S.mode==='dot'?'stick':S.mode,true,false,true)
   else tinyMap(s.c,arr,s.w,s.h,true)
  }
  const b=btn.querySelectorAll('i')
  b[0].style.width=(D.onsets[clamp(round(time*50),0,6204)]||0)+'%'
  let val=S.beatView==='one'?(p&&p.k<7?p.energy:0):arr.filter(Boolean).reduce((v,q)=>q.k>=7?v:v+q.energy,0)/max(1,arr.filter(q=>q&&q.k<7).length)
  b[1].style.width=val+'%'
  btn.title=fmt(time)+' · 第 '+(j+1)+' 拍 · 全队'+a.cues[j]+(!p||p.k===7?' · 个人遮挡':' · '+idName(S.id)+' 号 '+levels[p.level]+' / '+names[p.k])
 }
}
function newThumb(parent,i){
 let n=D.nodes[i],v=makeSection('button',parent,'thumb')
 v.dataset.n=i;v.title=n.note+' '+n.tip
 v.innerHTML='<small><b>'+zero(i+1)+'</b>'+fmt(n.t)+'</small><canvas></canvas><strong>'+n.name+'</strong><span class="sub">'+n.type+'</span>'
 v.onclick=()=>{if(dialog.open)dialog.close();jumpNode(i)}
 return v
}
function paintThumbs(parent){
 for(let v of parent.children){
  let n=D.nodes[+v.dataset.n],s=surface(v.querySelector('canvas'))
  if(!s)continue
  let {c,w,h}=s
  line(c,[w/2,4],[w/2,h-4],'#73998936',.85)
  tinyMap(c,scene(n.t,!S.ideal),w,h,false)
  v.classList.toggle('active',+v.dataset.n===nodeAt())
 }
}
function updateNode(i){
 let n=about(i)
 $('nodeInfo').textContent=zero(i+1)+' / '+D.nodes.length+'　'+n.name
 $('teaching').textContent=(S.ideal?D.design[i]+' ':'')+n.note+' '+n.tip
 $('nodeBack').disabled=$('prevNode').disabled=i===0;$('nodeForward').disabled=i===D.nodes.length-1;$('nextNode').disabled=i===D.nodes.length-1
 $('routeLoop').disabled=i===D.nodes.length-1
 for(let v of $('strip').children)v.classList.toggle('active',+v.dataset.n===i)
 let el=$('strip').children[i],row=$('strip')
 if(el)row.scrollLeft=max(0,el.offsetLeft-row.children[0].offsetLeft-row.clientWidth*.32)
}
function draw(force=false){
 if($('routine').hidden)return
 if(!force&&abs(S.t-oldTime)<.012)return
 oldTime=S.t
 const people=scene(S.t),i=nodeAt(),n=about(i),trans=S.t>=n.b&&i+1<D.nodes.length
 const b=beat(),f=phraseAt(),part=S.t<BASE?'片头':b<0?'预备':b>=288?'结束保持':'第 '+(f+1)+' 组 · '+(b%8+1)+' 拍'
 $('time').textContent=fmt(S.t)
 $('nodeTitle').innerHTML='<b>'+zero(i+1)+'</b>'+(S.t<BASE?'片头':n.name+(trans?' → '+about(i+1).name:''))+' ﹀'
 let count=people.filter(p=>p&&p.k===1).length
 $('meta').textContent=part+'　·　姿态检测 '+count+'/14'
 let aux=people.filter(p=>p&&p.k>1).length
 $('stageNote').textContent=S.t<BASE?'运动员自 00:05.72 入画':(aux?'虚线 / 空心为示意 · '+aux+' 人':S.view==='orbit'?'拖动旋转 · 点选队员':S.view==='top'?'箭头为估计朝向 · 点选队员':'点选队员查看动作')+(stage.clientWidth>600?'　/　'+(round(S.t*50)+1)+' 帧':'')
 if(S.walk)$('stageNote').textContent=stage.clientWidth>560?'方块起点 · 圆环终点 · 缺口断线':'起 □  /  止 ○'
 if(S.view==='solo')$('stageNote').textContent=idName(S.id)+' 号 · '+names[people[S.id]?.k||0]+'　点按画面返回'
 studioMeta(people,part)
 window.match4?.sync()
 $('roleLabel').hidden=!S.ideal
 let roles=people.filter(p=>p?.role)
 if(roles.length&&S.view!=='solo')$('stageNote').textContent='同组示范 '+roles.map(p=>idName(p.i)).join('、')+' 号 · 原片遮挡'
 if(S.view==='solo'&&people[S.id]?.role&&!inStudio())$('stageNote').textContent=idName(S.id)+' 号 · 同组示范 · 原片遮挡'
 mapDraw(stage,people,S.t,S.view)
 if(S.t<BASE&&stage.clientWidth){
  let {c,w,h}=surface(stage);plate(c,w,h);txt(c,w*.5,h*.48,'片头 · 等待入画',18,'#f0fff7',650);txt(c,w*.5,h*.48+32,'点击跳至起拍',12,'#b4ee87')
 }
 let side=S.view==='top'?'front':'top';mapDraw($('map'),people,S.t,side,true)
 $('mapTitle').textContent=side==='top'?'俯视队形':'正面骨架'
 $('mapNote').textContent=side==='top'?(inStudio()?'原片方位 · 观众在下方':'相对站位 · 观众在下方'):'画面左右不翻转'
 detail(people);movie(people);paintTimeline()
 let z=people[S.id],adjusted=z?.k!==7&&z?.event&&z?.power>.4
 $('whatChanged').textContent=S.ideal?(z?.role?'同组示范 · ':'教学推定 · ')+(adjusted?z.event.name:n.name):'比赛还原 · '+n.name
 $('whyChanged').textContent=S.ideal?D.design[i]+(z?.role?' 本人被遮挡，此处展示同组动作模板，未写入比赛数据。':!z||z.k===7?' 选中者缺测或被遮挡，动作留空。':adjusted?' 手位按可见分组校正，拳眼由教学依据推定。':' 此拍手位保留录像估计。'):'保留原片相对站位与姿态估计。遮挡时切换队员核对。'
 if(i!==lastNode||force){if(i!==lastNode)updateNode(i);lastNode=i}
 if(f!==lastPhrase){film(f);lastPhrase=f}
 if(b!==lastBeat||force){
  $('prevPhrase').disabled=f===0;$('nextPhrase').disabled=f===35
  for(let j=0;j<8;j++)$('beats').children[j].classList.toggle('now',b>=0&&b<288&&j===b%8)
  $('beatHint').textContent=(S.beatView==='one'?idName(S.id)+' 号':'全队')+' · '+part+'　点击任一拍定位'
  $('countLabel').textContent='第 '+(f+1)+' 组'
  $('cue').textContent=b<0?'预备':b>=288?'保持':D.phrases[f].cues[b%8]
  for(let j=0;j<8;j++)$('pips').children[j].classList.toggle('on',b>=0&&b<288&&j===b%8)
  lastBeat=b
 }
}
function refresh(){lastPhrase=-1;draw(true)}
function mode(id,key,v){
 if(S.walk&&['mode','view'].includes(key))clearLoop()
 if(key==='view')$('enlarge').classList.toggle('on',v==='solo')
 if(key==='mode'||key==='view')cancelPreparation()
 S[key]=v;active(id,v)
 if(key==='view'||key==='mode')document.querySelector('.zoom').style.visibility=inStudio()?'':['solo','grid'].includes(S.view)?'hidden':''
 if(key==='view'){S.x=S.y=0;S.zoom=1;document.querySelector('.zoom').style.visibility=!inStudio()&&['grid','solo'].includes(v)?'hidden':''}
 refresh()
}
function reset(){if(inStudio()){restoreRig();draw(true);return}Object.assign(S,{az:-.12,el:.42,zoom:1,x:0,y:0});draw(true)}
function zoom(f){if(inStudio()){U.zoom=clamp(U.zoom*f,.64,3.6);draw(true);return}S.zoom=clamp(S.zoom*f,.6,2.8);draw(true)}
for(let [id,key] of [['style','mode'],['view','view'],['switchBeat','beatView']]){
 active(id,S[key]);all('#'+id+' [data-k]').forEach(v=>v.onclick=()=>mode(id,key,v.dataset.k))
}
for(let i=0;i<14;i++){let v=makeSection('button',$('roster'));v.textContent=idName(i);v.onclick=()=>choose(i)}
D.phrases.forEach((p,i)=>$('phrase').add(new Option('第 '+zero(i+1)+' 八拍',i)))
for(let i=0;i<8;i++){
 let v=makeSection('button',$('beats'),'beat')
 let pip=makeSection('button',$('pips'));pip.textContent=i+1;pip.title='本组第 '+(i+1)+' 拍';pip.onclick=()=>v.click()
 v.innerHTML='<div class="bnum"><b>'+(i+1)+'</b><span class="verb"></span></div><canvas></canvas><div class="meter"><i></i></div><div class="meter"><i></i></div>'
 v.onclick=()=>{let f=phraseAt();hold();go(onBeat(f*8+i))}
}
D.nodes.forEach((n,i)=>newThumb($('strip'),i))
$('phrase').onchange=()=>jumpPhrase(+$('phrase').value)
for(let k of ['nums','trace','balls','assist'])$(k).onchange=()=>{S[k]=$(k).checked;if(k==='assist'&&!S.assist){S.roles=false;$('roles').checked=false}refresh()}
$('speed').onchange=()=>{video.playbackRate=+$('speed').value}
function align(origin,bpm=S.bpm){
 clearLoop();S.origin=clamp(origin,0,40);S.bpm=clamp(bpm,80,210);$('bpm').value=S.bpm
 $('origin').textContent=fmt(S.origin)
 $('beatSetting').innerHTML=icon('pulse')+S.bpm+' BPM';refresh()
}
$('bpm').onchange=()=>align(S.origin,+$('bpm').value||150)
$('origin').textContent=fmt(S.origin)
function coords(e,el){let r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function pick(e,el,items){
 let [x,y]=coords(e,el),best=1,who=-1
 for(const [i,v] of Object.entries(items)){
  let d=len([x,y],v)/v[2]
  if(v.label)d=min(d,len([x,y],v.label)/14)
  if(v[3])for(const q of v[3])if(q)d=min(d,len([x,y],q)/max(10,v[2]*.5))
  if(d<best){best=d;who=+i}
 }
 if(who>=0)choose(who)
}
let drag=null
stage.onpointerdown=e=>{
 if(S.t<BASE){go(S.origin);return}
 if(inStudio()){
  stage.setPointerCapture(e.pointerId)
  drag={studio:true,x:e.clientX,y:e.clientY,az:U.angle,el:U.tilt,px:U.pan[0],py:U.pan[1],m:false,pan:e.shiftKey||e.button===2};return
 }
 if(S.view==='solo'){solo();return}
 stage.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,az:S.az,el:S.el,px:S.x,py:S.y,m:false,pan:e.shiftKey||e.button===2}
}
stage.oncontextmenu=e=>e.preventDefault()
stage.onpointermove=e=>{
 if(!drag)return
 if(drag.studio){
  let x=e.clientX-drag.x,y=e.clientY-drag.y
  if(Math.hypot(x,y)<3&&!drag.m)return
  drag.m=true
  if(!drag.pan){U.angle=drag.az+x*.008*(U.mirror?-1:1);U.tilt=clamp(drag.el-y*.006,-1.09,1.2)}
  else{U.pan=[drag.px+x,drag.py+y]}
  controlsStudio();draw(true);return
 }
 if(['grid','solo'].includes(S.view))return
 let x=e.clientX-drag.x,y=e.clientY-drag.y
 if(Math.hypot(x,y)<3&&!drag.m)return
 drag.m=true
 if(S.view==='orbit'&&!drag.pan){S.az=drag.az+x*.009;S.el=clamp(drag.el-y*.007,.02,1.5)}
 else{S.x=drag.px+x;S.y=drag.py+y}
 draw(true)
}
stage.onpointerup=e=>{if(drag&&!drag.studio&&!drag.m)pick(e,stage,hit);drag=null}
stage.onpointercancel=()=>drag=null
stage.ondblclick=reset
stage.addEventListener('wheel',e=>{if((!inStudio()&&['grid','solo'].includes(S.view))||(!e.ctrlKey&&!e.metaKey))return;e.preventDefault();zoom(e.deltaY>0?.92:1.08)},{passive:false})
$('map').onclick=e=>pick(e,$('map'),mapHit)
$('movie').onclick=e=>{
 let [x,y]=coords(e,$('movie')),w=$('movie').clientWidth,h=$('movie').clientHeight,pts={}
 for(let p of scene(S.t).filter(Boolean))pts[p.i]=[(reflecting()?1280-p.cx:p.cx)/1280*w,p.cy/360*h,36]
 pick(e,$('movie'),pts)
}
let scrubbing=false,restore=false
const bar=$('timeline')
function scrub(e){
 let t=clamp(coords(e,bar)[0]/bar.clientWidth*TOTAL,0,TOTAL-.02),x=t/TOTAL*bar.clientWidth
 let snap=about(nodeAt(t));if(e.shiftKey)t=D.nodes.reduce((p,n)=>abs(n.t-t)<abs(p.t-t)?n:p).t
 if(scrubbing)go(round(t*50)/50)
 $('hint').hidden=false;$('hint').textContent=fmt(t)+'  '+(t<BASE?'片头':snap.name);$('hint').style.left=clamp(x,75,bar.clientWidth-75)+'px'
}
bar.onpointerdown=e=>{bar.setPointerCapture(e.pointerId);scrubbing=true;restore=!paused();hold();scrub(e)}
bar.onpointermove=scrub
bar.onpointerup=e=>{scrub(e);scrubbing=false;if(restore)play();$('hint').hidden=true}
bar.onpointercancel=()=>{scrubbing=false;$('hint').hidden=true}
bar.onpointerleave=()=>{if(!scrubbing)$('hint').hidden=true}
function expand(){let en=document.body.classList.toggle('wideStage');$('expand').innerHTML=icon(en?'shrink':'expand');$('expand').title=en?'恢复工作区':'放大工作区';window.scrollTo(0,0);refresh()}
function openModal(title,html,wide=false){
 hold();dialog.classList.toggle('wide',wide);$('dtitle').textContent=title;$('content').innerHTML=html
 dialog.showModal();dialog.scrollTop=0
}
function directory(){
 openModal('33 个队形节点','<p>点选站位图可回到代表画面。「走位分解」从该节点循环到下一队形。缩略图含遮挡位置示意，观众在下方。</p><div class="nodeGrid" id="all" style="margin-top:14px"></div>',true)
 D.nodes.forEach((n,i)=>newThumb($('all'),i));paintThumbs($('all'))
}
function help(){
 openModal('使用说明与数据边界',`
 <h3>先选教学内容</h3>
 <p>「全套复盘」从 06 号第 4 组第 5 拍开始。播放键左边的回转箭头回到首拍。「基本手位」可以按 CCA 目录或学习图选动作。「基本步法」提供后收换脚、横移、后撤与弓步。基础练习按独立节拍演示。点「加速」「制动」可停在出手和收势途中，柱线按示范体关节转速计算，仅用于看动作节奏。回全套会保留原来的时间和队员。</p>
 <h3>标准版与比赛还原</h3>
 <p>标准版是教学推定。依据 33 个代表画面，按排、列、组、斜线和穿行先后调整相对位置，保留非对称设计。代表拍的 V、T、冲拳及脚下等按分组校正，未标为校正的动作仍从视频估计。图标空心表示缺少可靠动作。所有方案都未经原编排教练逐拍核验。</p>
 <p>「叠加原站位」只在俯视图显示，橙色空圈为原估计位置，线段连到推定点。坐标是投影后的相对值，不能换算成场地米数或安全距离。比赛还原沿用上版模型。两版和比赛视频共用时钟，切换时保持同一人同一拍。默认导出观测数据，另有带双栏坐标和动作依据的教学表。</p>
 <h3>同组示范 · 默认关闭</h3>
 <p>在标准版勾选“同组示范”，可为个别遮挡时刻显示按同组手位和脚下重建的示范，画面上会标“补”或“同组示范”。例如到 01:30.52 选 05 号。只限本次核过的 12 个短时段，需要同组过半且至少三人有姿态或光流记录。未明确的特技、穿行和末拍 07 号仍然留空。关闭辅助示意会同步关掉它。比赛还原和导出表的遮挡记录始终保留。</p>
 <h3>镜墙与单人</h3>
 <p>近处为背向观者的示范体，镜墙内显示同一姿势的反射。青带是本人左腕，橙带是本人右腕。勾选拳眼后，手套橙端对应拇指侧，蓝端对应小指侧。颜色跟随手部实际旋转，握姿由模型推定。方向文字以示范者本人为准。切到局部可拖动旋转或用 Shift 平移，双击复位。D 切换镜墙，M 在单人视角切换镜像，F 放大，R 复位。</p>
 <p>男女示范体使用 MakeHuman HM08 公开网格与形态数据（CC0），统一身高、关节长度、服装与握姿，每名队员使用自己的动作序列。侧翻时有展掌示意。WebGL 2 不可用会显示简化轮廓。画面无法测得真实肌肉用力。</p>
 <h3>先看全队，再拆一个人</h3>
 <p>点击舞台、俯视图或编号选人。「14 人」把每个人放在独立格子里，避免前后遮挡。「原片对照」展开全队画面，单人区始终同步显示画面局部。点击右侧个人区在个人和全队之间切换。朝向圆点模式下，侧栏仍保留骨架。</p>
 <p>「走位分解」循环播放相邻节点间的移动，方块为起点，圆环为终点。橙色跟随选中队员，浅线表示随后走位，缺口不连线。拖动 3D 舞台旋转，按 Shift 拖动平移，双击复位。正视和俯视可直接拖动平移。圆点箭头为脸朝方向的估计，俯视图下方是观众方向，重合时圆圈略微移开并用线标回原位，小圆点表示低头，问号表示无法判定。三维使用统一比例的人形和相对纵深，侧面关节深度为示意。身体左右按队员自身区分，队形左右按观众视角。</p>
 <h3>按拍练习</h3>
 <p>空格播放或暂停，← → 各走一帧，Shift + ← → 各走一拍，上下键切换队员，L 循环八拍。可拖动波形，按住 Shift 吸附队形代表时刻。循环菜单可选本队形、到下一队形或自定 A、B。按「150 BPM」可微调首拍与速度。调拍仅在当前页面有效。</p>
 <p>音乐按原声频谱变化估计为每分钟 150 拍，首拍约 6.52 秒。按 36 个八拍组织，结尾保留余响和定格。每拍文字是看图概括的全队提示，可与单人姿势不同。拍格上条为拍点附近原声起音强度，下条为躯干及关节运动幅度，均相对本片归一化，不表示动作分数。调整拍网格后文字沿用原序号。</p>
 <h3>观察与推断</h3>
 <p>01–05 为开场前排，06–09 为中排，10–14 为后排，每排从画面左至右。编号是临时轨迹，无法由服装或姓名确认身份。深色实圈为常规检测，橙色为选中队员。名单小黄点表示局部重叠、识别较弱或使用辅助数据，虚线编号表示辅助，空心圈只给出可能位置。</p>
 <p>模型在本机对原片与画面裁剪版进行 RTMO 与 Vision 检测，用连续时刻的关节、双向光流和整体路径关联。直接姿态经时间平滑，花球按手腕附近的绿色区域绘制，约 48 秒的部分手臂参考花球位置修正。短缺口有光流辅助，另行标出的滚翻、侧翻、低位来自本片画面辅助描画。短时补间仅作动画，长遮挡不画动作。「辅助示意」关闭后显示有检测或通过双向检查光流支撑的时段，三维姿态仍含估计。个人原片框内可能有其他队员。</p>
 <p>原片 1920 × 1080，网页使用 1280 × 360 场地裁剪版和原声。视频 50 帧/秒，动作每 40 毫秒采样，显示按播放时间平滑。俯视位置由踝部等与画面透视估算，不对应实际米数。走位轨迹仅绘制最近 1.8 秒的可用段，遮挡、腾空、托举时断开。高点外环表示上层在组内的相对位置。朝向、手脚左右、支撑、落地时刻需对照原片。</p>
 <p>重点复核 18–20 秒滚翻过身、22–31 秒中轴重叠、38 秒跨跳、53–61 秒斜列配合、67–70 秒托举及 112–119 秒窄列换面。托举只用于观察编排。所有点位均未经真人逐项确认。页面不上传任何数据，请妥善保管含原片的文件。</p>`)
}
$('enlarge').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();solo()}}
const actions={
 walk,enlarge:solo,nodeBack:()=>jumpNode(nodeAt()-1),nodeForward:()=>jumpNode(nodeAt()+1),
 play:toggle,back:()=>stepFrame(-1),forward:()=>stepFrame(1),prevBeat:()=>stepBeat(-1),nextBeat:()=>stepBeat(1),volume:()=>{video.muted=!video.muted;playing()},
 prevId:()=>choose(S.id-1),nextId:()=>choose(S.id+1),prevPhrase:()=>jumpPhrase(phraseAt()-1),nextPhrase:()=>jumpPhrase(phraseAt()+1),
 prevNode:()=>jumpNode(nodeAt()-1),nextNode:()=>jumpNode(nodeAt()+1),compare:()=>{S.compare=!S.compare;document.body.classList.toggle('comparing',S.compare);$('raw').hidden=!S.compare;$('compare').setAttribute('aria-pressed',S.compare);refresh()},
 swap:()=>mode('view','view',S.view==='top'?'front':'top'),minus:()=>zoom(.86),plus:()=>zoom(1.16),reset,expand,
 loop:()=>{if(S.loop){clearLoop();$('loops').hidden=true}else $('loops').hidden=!$('loops').hidden},
 eightLoop:loopPhrase,loopPhrase,holdLoop:()=>{let n=about(nodeAt());setLoop(n.a,n.b,'队形');play()},
 routeLoop:()=>{let i=nodeAt();setLoop(about(i).t,about(i+1).t,'转场');play()},
 clearLoop:()=>{clearLoop();$('loops').hidden=true},a:()=>{clearLoop();S.mark=S.t;$('range').textContent='A '+fmt(S.mark);paintTimeline()},
 b:()=>{if(S.mark===null){toast('请先设置 A 点');return}if(S.t<=S.mark+.06){toast('请移到 A 点之后再设 B 点');return}setLoop(S.mark,S.t,'A–B');play()},
 beatSetting:()=>{$('settings').hidden=!$('settings').hidden},early:()=>align(S.origin-.02),late:()=>align(S.origin+.02),clearBeat:()=>align(6.52,150),anchor:()=>align(S.t-clamp(round((S.t-S.origin)/step()),0,287)*step()),
 directory,allNodes:directory,nodeTitle:directory,helpBtn:help,close:()=>dialog.close(),exportBtn:exportsMenu
}
for(let [key,action] of Object.entries(actions))$(key).onclick=action
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
window.addEventListener('keydown',e=>{
 if($('routine').hidden||dialog.open||e.ctrlKey||e.metaKey||e.altKey||['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return
 let f={KeyM:()=>{if(inStudio())$('mirror').click()},KeyD:()=>{if(inStudio())$('dual').click()},KeyF:expand,KeyR:reset,Space:toggle,ArrowLeft:()=>e.shiftKey?stepBeat(-1):stepFrame(-1),ArrowRight:()=>e.shiftKey?stepBeat(1):stepFrame(1),ArrowUp:actions.prevId,ArrowDown:actions.nextId,KeyL:loopPhrase,Escape:()=>{if(document.body.classList.contains('wideStage'))expand()},Home:()=>{hold();go(0)},End:()=>{hold();go(TOTAL-.02)}}[e.code]
 if(f){e.preventDefault();f()}
})
window.addEventListener('resize',()=>{updateNode(nodeAt());refresh();paintThumbs($('strip'));if(dialog.open&&$('all'))paintThumbs($('all'))})
new ResizeObserver(()=>{draw(true);paintThumbs($('strip'))}).observe(stage)
linkStudio();$('enlarge').classList.add('on');playing();paintThumbs($('strip'))
function download(name,content,mime){
 let url=URL.createObjectURL(new Blob([content],{type:mime})),v=document.createElement('a');v.href=url;v.download=name
 document.body.appendChild(v);v.click();v.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function csv(name,rows){
 let s=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 download(name+'.csv','\uFEFF'+s,'text/csv;charset=utf-8')
}
function exportsMenu(){
 openModal('导出当前复盘数据','<p>选中 '+idName(S.id)+' 号，当前为 '+about(nodeAt()).name+'。原始检测与动画示意分列，缺测留空。</p><div class="dl"><button id="downPlan">教学对照表</button><button id="downBeat">比赛逐拍表</button><button id="downNode">33 个队形站位</button><button id="downOne">个人全程</button><button id="downRoute">到下一队形</button></div><div class="dl"><button id="downJSON">个人原始关节 JSON</button><button id="downPic">当前模型 PNG</button></div><p>帧号从 1 起。个人全程及转场表按原片帧列出，模型隔帧采样。画面坐标为 1920 × 1080 原片像素，场地坐标仅表示相对位置。编号、朝向与手位均为估计。导出的文件保存在浏览器下载目录。</p>')
 $('downPlan').onclick=exportPlan
 $('downPic').onclick=()=>stage.toBlob(b=>download('花球队形-'+round(S.t*50+1)+'.png',b,'image/png'))
 $('downBeat').onclick=()=>{
  let rows=[['第几个八拍','拍','时间秒','段落','全队提示','全队说明','选中队员','个人模型','身体','脸朝向','左臂','右臂','起音相对强度','个人动作幅度']]
  for(let j=0;j<288;j++){let f=Math.floor(j/8),a=D.phrases[f],t=onBeat(j),p=t<TOTAL?poseAt(t,S.id,true):null,v=p&&p.k<7;rows.push([f+1,j%8+1,t.toFixed(3),a.title,a.cues[j%8],a.note,idName(S.id),names[p?.k||0],v?levels[p.level]:'',v?facing(p):'',v?arm(p,0):'',v?arm(p,1):'',D.onsets[round(t*50)],v?p.energy:''])}
  csv('逐拍动作-'+idName(S.id),rows)
 }
 let raw=new Int16Array(bytes(evidence).buffer),ids=new Int32Array(bytes(rawIDs).buffer)
 const source=['无','RTMO-S','RTMO-S 旋转','RTMO-S 倒置','Vision','RTMO-L','RTMO-L 局部']
 function one(f,i){
  let t=f/50,k=(f-286)/2,has=Number.isInteger(k)&&k>=0&&k<=LAST,p=has?poseAt(t,i,true):null,keys=null,idx=k*14+i
  if(has&&(ids[idx]>=0||p?.k===2)){
   keys=Array.from({length:17},(_,j)=>{let u=idx*51+3*j;return [+(raw[u]*.69375+72).toFixed(2),+(raw[u+1]/1.44+380).toFixed(2),raw[u+2]/100]})
  }
  const coord=keys?[0,1].map(d=>+([5,6,11,12].reduce((v,j)=>v+keys[j][d],0)/4).toFixed(2)):null
  let floor=p&&p.k<=2&&!(p.flags&4)?[p.X,p.Z]:null
  return {frame:f,pts:f*256,time:t,duration:.02,source:keys?(ids[idx]>=0?source[sample(k,i)[12]]:'双向光流辅助'):has?'缺测':'非采样帧',candidate:keys&&ids[idx]>=0?ids[idx]:null,point:coord,keypoints:keys,floor,display:has?names[p?.k||0]:'',identity:keys?(p?.flags&3?'待核':'暂定'):'未关联',level:p&&p.k<7?levels[p.level]:'',facing:p&&p.k<7?facing(p):''}
 }
 const head=['队形','原片帧号（从1起）','PTS /12800','秒','队员','画面来源','候选索引','躯干X','躯干Y','相对横向','相对前后','身份','动画来源','姿态示意','朝向估计']
 function row(f,i){let a=one(f,i);return [f<286?'片头':about(nodeAt(a.time)).name,f+1,a.pts,a.time,idName(i),a.source,a.candidate,a.point?.[0],a.point?.[1],a.floor?.[0],a.floor?.[1],a.identity,a.display,a.level,a.facing]}
 $('downNode').onclick=()=>csv('队形站位',[[...head,'开始秒','结束秒','结构','复核提示'],...D.nodes.flatMap(n=>PEOPLE.map(i=>[...row(round(n.t*50),i),n.a,n.b,n.type,n.tip]))])
 $('downOne').onclick=()=>csv('个人全程-'+idName(S.id),[head,...Array.from({length:6205},(_,f)=>row(f,S.id))])
 const id=nodeAt(),start=round(about(id).t*50),stop=round(about(id+1).t*50)
 $('downRoute').disabled=id===D.nodes.length-1
 $('downRoute').onclick=()=>csv('转场-'+zero(id+1)+'至'+zero(id+2),[head,...Array.from({length:stop-start+1},(_,d)=>PEOPLE.map(i=>row(start+d,i))).flat()])
 $('downJSON').onclick=()=>download('原始关节-'+idName(S.id)+'.json',JSON.stringify({type:'个人检测与光流记录',media:D.media,roster:[idName(S.id)],nodes:D.nodes,units:'COCO 17 关节，原片像素与模型分数。floor 为相对横向及前后估计，非米制。短时补间和描画不写入观测。时间戳 1/12800 秒，帧号从 0 起，身份未经人工确认。',samples:Array.from({length:6205},(_,f)=>one(f,S.id))}),'application/json')
}

const examples=[
 [6,17.72,'whole',0,'侧上冲拳','右手向斜上方冲出，左手抵腰。切换比赛还原，比较手臂方向。','form'],
 [6,27.32,'whole',0,'单膝倒 V','08 号和 13 号在中轴前后站立。切 14 人看六高八低。','form'],
 [9,33.72,'whole',0,'前弓步','从侧面检查跨步距离、前后脚和双手位置。','form'],
 [12,36.12,'whole',0,'后收换脚','观察小腿回收和上身起伏，进入基本步法可慢练。','form'],
 [4,45.72,'armL',-.22,'单臂侧平','左臂伸展，另一手在腰侧。','form'],
 [13,85.72,'whole',0,'高 V','对比分解片 03:13.60 的开度及学习图手位。','form'],
 [2,87.72,'whole',0,'T 收回腰侧','再走一拍检查抵腰。基础课的短 T 则把拳收在肩前。','form'],
 [1,88.92,'whole',0,'中区交替踢腿','从这一拍向后看，左右交替。足尖高度为画面示意，不作训练指标。','form'],
 [9,90.52,'whole',0,'两翼单膝并球','切 01 号看中区。勾选同组示范可看 05 号的排练方案。','form'],
 [2,95.72,'wristR',-.21,'右前推 · 左抵腰','手腕和前臂同向。开拳眼着色后转动检查。','form'],
 [3,121.32,'whole',0,'末拍定格','右侧五人单膝低位。07 号被遮挡，仅留位置。','form'],
 [8,114.52,'whole',0,'窄列横展','切换俯视，核对中间与外侧各列。遮挡处保留编号疑点。','form']
]
function showExamples(){
 openModal('跟练示例','<p>点选示例会暂停在对应拍点。可拖动白模换角度，或选择速度后点击「跟练八拍」。</p><div class="sampleList">'+examples.map(([num,t,l,az,title,note],i)=>'<button data-example="'+i+'"><b>'+zero(i+1)+'</b><span><strong>'+title+'</strong><small>'+note+'</small></span><em>'+zero(num)+' 号<br>'+fmt(t)+'</em></button>').join('')+'</div><p>这些是根据比赛画面整理的动作示范。手腕方向与握姿是教学推定。</p>')
 for(let btn of all('[data-example]'))btn.onclick=()=>{
  let [num,t,lens,angle,,,muscle]=examples[+btn.dataset.example]
  dialog.close();hold();clearLoop();$('loops').hidden=true
  if(S.compare)actions.compare()
  S.mode='body';S.view='solo';S.id=num-1;S.balls=false;S.trace=false;S.assist=true
  $('assist').checked=true;$('trace').checked=false;$('balls').checked=false
  for(let [k,v] of [['style',S.mode],['view',S.view]])active(k,v)
  $('enlarge').classList.add('on')
  Object.assign(U,{lens,angle,tilt:0,pan:[0,0],zoom:1,mirror:true,split:true,muscle,cue:true,guide:false,isolate:lens.startsWith('wrist'),paint:lens.startsWith('wrist'),autoMuscle:true,beforeMat:'form'})
  controlsStudio();lastPhrase=-1;go(t)
  window.scrollTo({top:0,behavior:'instant'})
 }
}
$('examples').onclick=showExamples

// Offline training clock. Switching sections never seeks or replaces the competition recording.
const L={page:'full',book:'cca',hand:'fold',feet:'run',switchSide:false,lens:'whole',angle:'wall',beat:0,loop:true,handle:0,stamp:0,playing:false,rate:60,paint:true,trail:false,pom:false,cue:false,prior:null,fresh:true,literal:false}
const handbook=D.manual.hands,steps=D.manual.steps
const byCode=Object.fromEntries(handbook.map(o=>[o.k,o]))
const listFor=()=>L.page==='feet'?steps:L.book==='cca'?handbook.filter(o=>o.ref):handbook.filter(o=>o.at>=0).sort((a,b)=>a.at-b.at)
const thisMove=()=>L.page==='feet'?steps.find(v=>v.k===L.feet):byCode[L.hand]
const secondary=()=>L.book==='clip'&&L.page==='hands'
const moveName=o=>L.page==='feet'?(L.switchSide?o.swap:o.name):(secondary()?o.other:o.name)
const partners={overA:'upH',downA:'lowH',high:'tee',low:'tee',clap:'daggers',tee:'fold',fold:'tee',goal:'tee',upL:'tee',downL:'tee',diag:'tee',kay:'buckets',sideK:'tee',bow:'tee',arrow:'bow',dagger:'hip',punchUp:'dagger',punchDn:'dagger',crossDn:'dagger',crossUp:'dagger',topPunch:'dagger',ar:'backX',upM:'goal',hip:'lowH',bentX:'daggers',highX:'upH',frontX:'buckets',lowX:'frontX',backX:'upH',upH:'high',littleH:'upH',lowH:'low',daggers:'buckets',karate:'hip',oh:'upH',buckets:'candles',candles:'buckets'}
const linkCCA=n=>'https://www.ccachina.net/cms_contentview_id_'+n
const sources={
 icu:'https://cheerunion.org/wp-content/uploads/2020/11/ICU_glossary_pom_motions.pdf',
 moe:'https://www.moe.gov.cn/s78/A07/zcs_ztzl/2017_zt06/17zt06_bznr/bznr_zzggkdg/202008/P020200821549192078574.pdf#page=26',
 cca:'https://www.ccachina.net/cms_cat_catid_373?p=1',
 paper:'https://www.sxsportsworld.com/rc-pub/front/front-article/download/50322152/lowqualitypdf/%E6%9A%82%E6%97%A0%E6%A0%87%E9%A2%98.pdf#page=3',
 score:'https://cheerunion.org/wp-content/uploads/2024/02/icu_scoresheet_performance-cheer_teams.pdf#page=1',
 eyes:'https://fruitcove.com/wp-content/uploads/2026-Cheer-Coach-Book.pdf#page=39',
 school:'https://hnfvc.edu.cn/tyjsjxb/jxyky/kcbz/content_17190'
}
const variants={
 high:'学习图采用较开的斜上举，拳在体侧略前，大拳眼朝前。以每臂离竖直约 45° 示意。',
 low:'斜下伸向两侧，手臂离开身体，大拳眼朝前。图示开度用每臂约 45° 近似。',
 clap:'学习图有两种加油位。本例取框架式，屈臂并拳，小拳眼向前。另一个方法是上臂贴身、拳收下巴附近。',
 upM:'拳收在肩线上方，肘横向展开并保持肩高，小拳眼向前。',
 sideK:'学习图采用身体侧向展示，一臂在额前上方，另一臂在腰前下方。侧面更清楚。',
 kay:'高臂沿侧上斜线伸，大拳眼向前。另臂斜过身前，小拳眼向前。',
 lowX:'两臂交叉在身前下方。按图示手背朝上的提示转腕，具体旋转角度待核。',
 bentX:'上臂架起，小臂交叉。图示写小拳眼，网页写拳心向内，二者不强行等同。',
 punchDn:'单臂沿下 V 方向冲出，大拳眼向前。另一拳抵腰。'
}
function classname(k){return byCode[k]?(secondary()&&byCode[k].at>=0?byCode[k].other:byCode[k].name):k}
function flipText(s){return s.replaceAll('左','◊').replaceAll('右','左').replaceAll('◊','右')}
function echo(t){
 let v=clamp(t,0,1)
 return v*v*v*(10+v*(-15+6*v))
}
function winding(t){return echo((t-.44)/.56)-echo((t-3.44)/.56)+echo((t-4.44)/.56)-echo((t-7.44)/.56)}
// Interpolate flexion relative to the humerus, and roll relative to the forearm.
function composeQ([x,y,z,w],[a,b,c,d]){
 return [w*a+x*d+y*c-z*b,w*b-x*c+y*d+z*a,w*c+x*b-y*a+z*d,w*d-x*a-y*b-z*c]
}
function relativeQ(q,p){return composeQ([-p[0],-p[1],-p[2],p[3]],q)}
function blendFrame(a,b,v,flip,opening=0){
 let src=a[1].map((q,j)=>M.qmix(q,b[1][j],v)),r=a[0].map((x,j)=>mix(x,b[0][j],v))
 if(L.page==='hands'){
  for(let u of [8,16]){
   for(let j=u+1;j<=u+3;j++){
    let p=j===u+1?u:u+1
    const k=M.qmix(relativeQ(a[1][j],a[1][p]),relativeQ(b[1][j],b[1][p]),v)
    src[j]=composeQ(src[p],k)
   }
  }
 }
 if(flip){
  r[0]*=-1
  src=src.map((_,j)=>{let q=src[j<7?j:j<15?j+8:j-8];return [q[0],-q[1],-q[2],q[3]]})
 }
 return M.FK({drill:true,open:opening,level:0,i:0,k:1,points:[],time:0},src,r)
}
function drillFrame(t=L.beat){
 const d=thisMove()
 if(L.page==='feet'){
  let j=clamp(t*24,0,d.samples.length-1),a=Math.floor(j)
  return blendFrame(d.samples[a],d.samples[min(d.samples.length-1,a+1)],j-a,L.switchSide)
 }
 let v=winding(t),k=d.k,src=partners[k],clip=secondary()?1:0
 let q=D.manual.holds
 return blendFrame(q[src][clip],q[k][!clip&&L.literal&&['high','low'].includes(k)?2:clip],v,L.switchSide,k==='clap'&&!clip?echo(v*2.2):0)
}
function classDraw(){
 if(L.page==='full'||!$('model').clientWidth)return
 const ctx=surface($('model')),d=thisMove(),t=L.beat,isFeet=L.page==='feet'
 let {c,w,h}=ctx,fig=drillFrame(t),n=min(7,Math.floor(t))
 let zz=0,base=0
 if(isFeet){
  if(L.feet==='side')base=-3.27
  if(L.feet==='out')base=-2.72
  if(L.feet==='lunge')zz=3.14
  if(L.feet==='back')zz=-3.4
  if(L.switchSide)base*=-1
 }
 const opt={feet:isFeet,pom:L.pom,sideShift:base,z:zz}
 if(L.trail)opt.trails=(c,cam)=>{
  let trace=[[],[]]
  for(let i=0;i<21;i++){
   let f=drillFrame(clamp(t-1.12+i*.056,0,8))
   for(let j=0;j<2;j++)trace[j].push(cam.project(isFeet?f.J[14+j*8]:f.tips[j]))
  }
  c.save()
  for(let [j,path] of trace.entries())for(let i=1;i<path.length;i++){
   c.globalAlpha=.14+i*.038;line(c,path[i-1],path[i],limbColors[j],1.22+i*.059)
  }
  c.restore()
 }
 poseViews(c,w,h,fig,opt,!L.playing)
 if(U.lens==='whole')countBadge(c,U.split?w*.50:w*.91,h<410?39:51,n+1,t-n,'',w<470?14:19)
 let str=isFeet?d.counts[n]:winding(t)<.002?classname(partners[d.k]):winding(t)>.998?moveName(d):d.k==='fold'||d.k==='tee'?'绕肘转动':'转换中'
 if(isFeet&&d.k==='run'){
  if(t<.47)str='并脚收膝'
  else if(t<1.25)str='提踵'
  else if(t<2)str='微屈稳住'
  else if(t<6){let side=n%2?'左':'右',a=t-n;str=(a<.08&&n>2?(n%2?'右':'左')+'前掌落':a<.56?side+'小腿后收':side+'前掌下落')}
  else str=t<6.3?'左前掌落':t<7.14?'提起重心':'并脚站稳'
 }
 if(isFeet&&L.switchSide)str=flipText(str)
 $('classHint').textContent=(isFeet?'步法练习':winding(t)>.998?'目标手位':'分解练习')+' · '+str
 paintPhases(t)
 $('position').value=t
 $('position').style.setProperty('--progress',t*12.5+'%')
 for(let [j,b] of [...$('phaseList').children].entries())b.classList.toggle('on',n===j)
}
function classPause(){
 L.playing=false;if(L.handle)cancelAnimationFrame(L.handle);L.handle=0
 $('classPlay').innerHTML=icon('play')
}
function classTick(now){
 if(!L.playing||L.page==='full')return
 L.beat+=(now-L.stamp)*L.rate/60000;L.stamp=now
 if(L.beat>=8){if(L.loop)L.beat%=8;else{L.beat=8;classPause()}}
 classDraw()
 if(L.playing)L.handle=requestAnimationFrame(classTick)
}
function classToggle(){
 if(L.playing){classPause();classDraw();return}
 if(L.fresh||L.beat>7.99)L.beat=0
 L.fresh=false
 L.playing=true;L.stamp=performance.now();$('classPlay').innerHTML=icon('pause')
 L.handle=requestAnimationFrame(classTick)
}
function setPhase(n){classPause();L.fresh=false;L.beat=clamp(n,0,8);classDraw()}
function setAngle(name='wall',lens='whole'){
 U.angle=name==='side'?Math.PI/2:0;U.tilt=0;U.pan=[0,0];U.zoom=1;U.isolate=false
 U.mirror=name!=='side';U.lens=L.lens=lens
 U.split=name==='wall'&&lens==='whole'
 L.angle=name
 if(lens.startsWith('wrist')){U.isolate=true;U.angle+=lens.endsWith('L')?-.32:.32}
 active('angleList',name);active('labLens',lens);classDraw()
}
function linkEvidence(){
 const d=thisMove()
 let anchors=D.changes.arms.filter(a=>a.lesson===d.k&&a.same)
 if(L.page==='feet')anchors=({run:[{ids:[12],start:36.12,name:'后收换脚'}],lunge:[{ids:[9],start:33.72,name:'前弓步'}]})[d.k]||[]
 const container=$('hitLinks')
 container.replaceChildren()
 for(let a of anchors.slice(0,3)){
  const b=makeSection('button',container)
  let id=a.ids.includes(S.id+1)?S.id:a.ids[0]-1
  b.innerHTML=icon('video')+fmt(a.start)+' · '+idName(id)+' 号'
  b.title='回全套看'+a.name
  b.onclick=()=>{
   changePage('full');clearLoop();setVersion(true);choose(id);mode('style','mode','body');mode('view','view','solo')
   U.split=U.mirror=true;U.lens='whole';restoreRig();go(a.start)
  }
 }
}
function bindCatalog(){
 let parent=$('library');parent.replaceChildren()
 for(let [j,o] of listFor().entries()){
  let btn=makeSection('button',parent)
  btn.dataset.move=o.k
  btn.innerHTML='<small>'+zero(j+1)+'</small>'+moveName(o)
  btn.setAttribute('aria-pressed',o===thisMove())
  btn.onclick=()=>chooseLesson(o.k)
 }
}
function classUI(newList=true){
 let d=thisMove(),isFeet=L.page==='feet',clip=secondary()
 let set=listFor(),num=set.indexOf(d)
 $('book').hidden=isFeet
 $('serial').textContent=(isFeet?'步法练习':clip?'学习图':'CCA')+'　'+zero(num+1)+' / '+set.length
 let src=partners[L.hand],s=classname(src)
 $('drillTitle').textContent=isFeet?moveName(d):moveName(d)+(d.k==='fold'?'　·　T 转短 T':'')
 $('swapLimb').setAttribute('aria-pressed',L.switchSide)
 $('lessonList').textContent=isFeet?'步法索引':'手位索引'
 $('focusRule').textContent=isFeet?'动作要点':(clip?'学习图':'CCA')+' · '+moveName(d)
 $('shapeNote').textContent=isFeet&&L.switchSide?flipText(d.rule):clip&&variants[d.k]||d.rule
 let extra=d.tip
 if(!isFeet&&d.k==='fold')extra+=' 先稳住 T，再快速折回、停住。'
 const angleConflict=!isFeet&&['high','low'].includes(d.k)
 if(angleConflict&&clip)extra='这与官网用双臂夹角描述的 45° 不同。开度仍待教练复核。'
 if(angleConflict&&!clip&&L.literal)extra='当前按两臂夹角 45° 的字面理解收窄。与官网配图不一致，请教练复核。'
 $('extraNote').textContent=(isFeet&&L.switchSide?flipText(extra):extra)
 $('where').textContent=isFeet?((d.k==='out'?'教学研究 · ':'分解片 · ')+d.at):[d.ref?'CCA '+(handbook.indexOf(d)+1)+' · '+d.name:'图示补充',d.at>=0?'图卡 '+fmt(d.at,true)+' · '+d.other:'无对应独立图卡'].join('　/　')
 if(!isFeet){
  if(angleConflict&&!clip){
   let s=makeSection('button',$('where'),'stopAt');s.textContent=L.literal?'恢复图示开度':'比较文字夹角'
   s.setAttribute('aria-pressed',L.literal)
   s.onclick=()=>{L.literal=!L.literal;classUI(false);setPhase(2.05)}
  }
  let h=makeSection('button',$('where'),'stopAt');h.textContent='看定型';h.onclick=()=>setPhase(2.05)
 }
 if(newList)bindCatalog()
 for(let btn of $('library').children)btn.setAttribute('aria-pressed',btn.dataset.move===d.k)
 let short=d.k==='fold'||d.k==='tee'
 $('phaseList').replaceChildren()
 const seq=isFeet?d.counts:[s,'到位','定住','准备回',s,'到位','定住','回收']
 for(let i=0;i<8;i++){
  let b=makeSection('button',$('phaseList'))
  let word=isFeet&&L.switchSide?flipText(seq[i]):seq[i]
  if(!isFeet&&(i===1||i===5))word=moveName(d)
  if(!isFeet&&short&&(i===3||i===7))word='肘点不移'
  b.innerHTML='<b>'+(i+1)+'</b><span>'+word+'</span>'
  b.onclick=()=>setPhase(i+(isFeet?0:i===3||i===7?.78:.18))
 }
 active('book',L.book);$('repeatDrill').setAttribute('aria-pressed',L.loop)
 for(let v of all('#labLens button'))v.hidden=isFeet?!['whole','legs'].includes(v.dataset.k):v.dataset.k==='legs'
 let canPaint=!isFeet&&!(L.hand==='clap'&&!clip)
 $('grips').parentNode.hidden=!canPaint
 $('grips').checked=U.paint=L.paint&&canPaint&&!L.pom
 $('gripKey').hidden=!U.paint
 $('colorsClass').checked=U.cue=L.cue
 $('pomClass').checked=L.pom;$('trailClass').checked=L.trail
 buildPhases();linkEvidence();classDraw()
}
function chooseLesson(k,newList=false,sw=false){
 classPause()
 if(L.page==='feet')L.feet=k
 else L.hand=k
 L.switchSide=sw;L.fresh=true;L.literal=false
 L.beat=L.page==='feet'?(k==='run'?2.5:3.25):2.05
 let side=L.page==='feet'?['lunge','back','run'].includes(k):['kay','frontX','buckets','candles','karate'].includes(k)&&!secondary()||k==='sideK'&&secondary()
 setAngle(side?'side':'wall');classUI(newList)
 if(window.innerWidth<820&&window.scrollY>120)window.scrollTo(0,$('lab').getBoundingClientRect().top+scrollY-6)
}
function changePage(p,key=null,clip=null,sw=false){
 if(p==='full')window.loadTeam()
 if(p==='demo'||p==='icu'){window.academy4?.go(p,key);return}
 if(p===L.page&&!key)return
 if(L.page==='demo')window.academy4?.leave()
 hold();classPause()
 if(document.body.classList.contains('wideStage'))expand()
 if(L.page==='full')L.prior={...U,pan:U.pan.slice()}
 L.page=p
 document.body.classList.toggle('training',p!=='full')
 document.body.classList.toggle('footPractice',p==='feet')
 document.body.classList.remove('labBig');$('classExpand').innerHTML=icon('expand')
 $('routine').hidden=p!=='full';$('lab').hidden=p==='full'
 window.scrollTo(0,0);active('pages',p)
 if(p==='full'){
  Object.assign(U,L.prior||{},{sex:U.sex,clothes:U.clothes})
  controlsStudio();refresh();updateNode(nodeAt());paintThumbs($('strip'));return
 }
 if(clip!==null)L.book=clip?'clip':'cca'
 if(p==='hands'&&key&&byCode[key]){
  if(!byCode[key].ref)L.book='clip'
  if(byCode[key].at<0)L.book='cca'
 }
 chooseLesson(key||(p==='feet'?L.feet:L.hand),true,sw)
}
function setVersion(on){
 S.ideal=on;$('ghostLabel').hidden=!on;active('basisMode',on?'corrected':'source')
 $('layerCaption').textContent=on?'教学推定 · 未经逐拍核准':'原始站位 · 动作估计'
 refresh();paintThumbs($('strip'));updateNode(nodeAt())
}
function versionLink(el,label,href){
 const a=makeSection('a',el);a.href=href;a.target='_blank';a.rel='noreferrer noopener';a.textContent=label
}
function evidencePanel(){
 classPause()
 const d=thisMove(),isFull=L.page==='full',feet=L.page==='feet'
 let p=poseAt(S.t,S.id),selected=isFull?byCode[p?.event?.lesson]:d
 const evt=isFull&&p?.k!==7&&p?.power>.4?p.event:null
 let txt1=feet?d.rule+' '+d.tip:isFull?(S.ideal?D.design[nodeAt()]:'当前为比赛还原。')+' '+(evt?'所选队员'+(p.power>.89?'定型参照':'过渡参照')+'「'+evt.name+'」。'+(evt.ref?(/^[0-9]/.test(evt.ref)?'分解片 ':'')+evt.ref+'。':'依据同一组别的比赛画面。')+' '+evt.ids.map(k=>zero(k)).join('、')+' 号按同一组参照，遮挡时仍留空。':'所选队员此刻没有明确的手位校正。'):d.rule+' '+d.tip
 if(isFull&&p?.role)txt1='【同组示范】这名队员在原片被遮住。此处为分组练习的公共模板，不是对本人动作的识别。'+txt1.replace('遮挡时仍留空。','')
 openModal('动作依据与使用范围','<p>'+txt1+'</p><div id="sourceLinks"></div><h3>两套 36 项不能按顺序互换</h3><p>CCA 网站公开的是 2019 年技术手位条目。学习图是非官方示范。先按动作对应，再保留原名。例如 CCA 小弓箭对应图卡短箭，CCA 短剑对应图卡小弓箭。官网另列侧上冲拳，图卡另列持烛式。两边均可单独练习。</p><h3>拳眼与出力</h3><p>大拳眼是拇指一侧，小拳眼是小指一侧。手套着色跟随拳头旋转。长 T 到短 T 固定肩到肘的方向，小臂经体前折回，在肩前停住。出手加速、制动定型，示范速度可以调节。看不到实际肌肉发力，速度、角度和轨迹为教学设计。</p><h3>同名也可能有差别</h3><p>高 V 和倒 V 的官网文字写两臂夹角 45°，插图和学习图都较宽。默认按官网图示估计，每臂离竖直约 41°。学习图约 45°，整套参照分解片及比赛约 36°。各数值均是建模取值，点击「比较文字夹角」查看字面读法。上 M 与 W 的官网文字相近，官网插图与学习图的上 M 都收拳至肩。O 和前 H 页在本次核对时均显示屈臂 H 图，因此对照正文及学习图。加油、K、侧 K、下 L 和 X 系列有差别，均须教练复核。手位练习中的切换路径仅为分解练习。</p><h3>步法与整套</h3><p>原地后收是教师口述结合分解片的教学复原，横移和后撤为分解组合，尚未核到 CCA 逐相位文字。单人分解片的两种角色不能直接代表 14 人。比赛页先校正队形，再按有依据的片段区分组别校正手位与脚下。其余保留动作估计，遮挡处不补绘假动作。高点与翻越只供观察。本页按需加载比赛与教学资料，练习时请保持网络连接。</p>')
 let box=$('sourceLinks')
 if(!feet&&selected?.ref&&(!isFull||evt))versionLink(box,(evt&&!evt.same?'相近手位 · ':'CCA · ')+selected.name+' 原文',linkCCA(selected.ref))
 versionLink(box,'CCA · 手位目录',sources.cca);versionLink(box,'ICU · 花球图谱',sources.icu)
 versionLink(box,'教育部 · 课程标准',sources.moe);versionLink(box,'花球步法研究 · 表 3',sources.paper);versionLink(box,'院校课程 · 上下 V',sources.school);versionLink(box,'ICU · 评分项目',sources.score);versionLink(box,'教练手册 · 拳眼',sources.eyes)
}
function exportPlan(){
 let rows=[['组','拍','秒','编号','队形','比赛 X','比赛 Z','教学 X','教学 Z','手位参照','脚下参照','原始证据','进度','参考片段或说明','说明']]
 for(let j=0;j<288;j++){
  const t=onBeat(j)
  if(t<BASE||t>=TOTAL)continue
  let f=frame(t)
  for(let i of PEOPLE){
   let o=poseAt(t,i,true),k=(f*14+i)*3,m=(f*14+i)*2
   let skip=!o||o.k===7||t>=121.04&&i===6
   const event=skip?null:D.changes.arms[adapted[k]-1]
   rows.push([1+Math.floor(j/8),1+j%8,t.toFixed(2),idName(i),about(nodeAt(t)).name,o?.X?.toFixed(1),o?.Z?.toFixed(1),planned[m]/10,planned[m+1]/10,event?.name||'',skip?'':['','并脚','开立','后收换脚','前弓步','单膝低位','前后开步','交替踢腿'][adapted[k+2]],skip?'缺测或遮挡':names[o.k],!event?'':adapted[k+1]>.89*255?'定型参照':'过渡参照',event?(event.ref?(/^[0-9]/.test(event.ref)?'分解片 ':'')+event.ref:'比赛分组'):'','教学推定，非米制，未逐拍核准'])
  }
 }
 csv('花球初级A-教学与比赛对照',rows)
}

function stepLesson(i){
 let data=listFor(),n=data.indexOf(thisMove()),o=data[(n+i+data.length)%data.length]
 chooseLesson(o.k)
}
for(let b of all('#pages button'))b.onclick=()=>changePage(b.dataset.k)
for(let b of all('#basisMode button'))b.onclick=()=>setVersion(b.dataset.k==='corrected')
for(let b of all('#sex button'))b.onclick=()=>{
 U.sex=b.dataset.k;active('sex',U.sex)
 if(L.page==='full')refresh();else if(L.page==='demo')window.academy4?.redraw();else classDraw()
}
for(let b of all('#labLens button'))b.onclick=()=>setAngle(b.dataset.k==='whole'?'wall':L.angle==='wall'?'single':L.angle,b.dataset.k)
for(let b of all('#angleList button'))b.onclick=()=>setAngle(b.dataset.k,b.dataset.k==='wall'?'whole':L.lens)
for(let b of all('#book button'))b.onclick=()=>{
 if(b.dataset.k===L.book)return
 L.book=b.dataset.k
 const k=listFor().includes(thisMove())?L.hand:(secondary()?'candles':'punchUp')
 chooseLesson(k,true,L.switchSide)
}
$('roles').onchange=e=>{
 S.roles=e.target.checked
 if(S.roles){S.assist=true;$('assist').checked=true;toast('仅补演明确分组 · 示例 01:30.52 的 05 号')}
 refresh()
}
$('ghost').onchange=e=>{S.ghost=e.target.checked;refresh()}
$('whyButton').onclick=evidencePanel;$('reference').onclick=evidencePanel
$('quickClass').onclick=()=>{
 let p=poseAt(S.t,S.id)
 if(p?.feet===3||p?.feet===4)changePage('feet',p.feet===3?'run':'lunge')
 else if(p?.event?.lesson&&p.power>.4)changePage('hands',p.event.lesson,false,!!p.event.swap)
 else changePage('hands','fold',false)
}
$('classPlay').onclick=classToggle
$('repeatDrill').onclick=()=>{$('repeatDrill').setAttribute('aria-pressed',L.loop=!L.loop)}
$('rate').onchange=e=>{L.rate=Number(e.target.value);L.stamp=performance.now()}
$('swapLimb').onclick=()=>{L.switchSide=!L.switchSide;classUI(L.page==='feet')}
$('movePrev').onclick=()=>stepLesson(-1);$('moveNext').onclick=()=>stepLesson(1)
$('grips').onchange=e=>{L.paint=e.target.checked;if(L.paint)L.pom=false;classUI(false)}
$('colorsClass').onchange=e=>{L.cue=e.target.checked;classUI(false)}
$('trailClass').onchange=e=>{L.trail=e.target.checked;classDraw()}
$('pomClass').onchange=e=>{L.pom=e.target.checked;if(L.pom)L.paint=false;classUI(false)}
$('position').oninput=e=>setPhase(+e.target.value)
$('before').onclick=()=>setPhase(L.beat-.125);$('after').onclick=()=>setPhase(L.beat+.125)
$('homeCam').onclick=()=>setAngle(L.angle,L.lens)
$('less').onclick=()=>{U.zoom=clamp(U.zoom/1.17,.57,4.2);classDraw()}
$('more').onclick=()=>{U.zoom=clamp(U.zoom*1.17,.57,4.2);classDraw()}
$('classExpand').onclick=()=>{
 let wide=document.body.classList.toggle('labBig')
 $('classExpand').innerHTML=icon(wide?'shrink':'expand')
 window.scrollTo(0,0);classDraw()
}
let pulling=null
$('model').onpointerdown=e=>{
 e.target.setPointerCapture(e.pointerId)
 pulling={x:e.clientX,y:e.clientY,az:U.angle,el:U.tilt,pan:U.pan.slice(),moving:e.shiftKey}
}
$('model').onpointermove=e=>{
 if(!pulling)return
 let x=e.clientX-pulling.x,y=e.clientY-pulling.y
 if(pulling.moving)U.pan=[pulling.pan[0]+x,pulling.pan[1]+y]
 else{U.angle=pulling.az+x*.009*(U.mirror?-1:1);U.tilt=clamp(pulling.el-y*.006,-1,1.1)}
 classDraw()
}
$('model').onpointerup=$('model').onpointercancel=()=>pulling=null
$('model').ondblclick=()=>setAngle(L.angle,L.lens)
$('model').onwheel=e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();U.zoom=clamp(U.zoom*Math.exp(-.002*e.deltaY),.57,4.2);classDraw()}
new ResizeObserver(classDraw).observe($('model'))
document.addEventListener('visibilitychange',()=>{if(document.hidden)classPause()})
window.addEventListener('keydown',e=>{
 if(L.page==='full'||L.page==='demo'||e.ctrlKey||e.altKey||e.metaKey||dialog.open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 let a={Space:classToggle,ArrowRight:()=>setPhase(L.beat+(e.shiftKey?1:.125)),ArrowLeft:()=>setPhase(L.beat-(e.shiftKey?1:.125)),ArrowDown:()=>stepLesson(1),ArrowUp:()=>stepLesson(-1),Home:()=>setPhase(0),KeyF:()=>$('classExpand').click(),KeyR:()=>$('homeCam').click(),Escape:()=>document.body.classList.contains('labBig')?$('classExpand').click():changePage('full')}[e.code]
 if(a){e.preventDefault();a()}
})
for(const id of ['directory','examples','exportBtn','helpBtn'])$(id).addEventListener('click',()=>{if(id==='helpBtn')classPause();else if(L.page!=='full')changePage('full')},{capture:true})
active('pages','full');active('basisMode','corrected');active('sex',U.sex)


// Short-loop coaching controls. Angular speed is geometric, and never a measure of muscle force.
function buildPhases(){
 const box=$('techSteps'),feet=L.page==='feet'
 box.replaceChildren()
 let entries=feet?({
  run:[['并脚',0],['提踵',1.13],['微屈',2],['后收',2.5],['落地',3]],
  side:[['开步',.86],['收并',1.98],['再开',2.86],['返回',5.07]],
  back:[['后撤',.91],['收并',1.98],['再撤',2.9],['还原',5.93]],
  lunge:[['出脚',1.1],['落步',2.04],['下沉',2.5],['定住',3.57],['收回',7.7]],
  out:[['侧开',1.16],['横移',2.22],['定住',3.42],['回中',6.06],['并脚',7.7]]
 })[L.feet]:[['预备',.28],['加速',.636],['制动',.826],['定型',1.22]]
 box.dataset.kind=feet?'feet':'hands'
 for(let [name,n] of entries){
  let b=makeSection('button',box)
  b.textContent=name;b.dataset.t=n;b.onclick=()=>setPhase(n)
  b.title='停在'+name+'阶段'
 }
 if(feet)return
 const graph=makeSection('div',box)
 graph.className='velocity'
 let rates=[],a=drillFrame(0)
 const bones=[8,9,10,11,16,17,18,19]
 let peak=0
 for(let i=1;i<=80;i++){
  let b=drillFrame(i/60),r=0
  for(let k of bones){
   let x=a.Q[k],y=b.Q[k]
   r+=Math.acos(clamp(abs(M.dot(x,y)+x[3]*y[3]),0,1))**2
  }
  r=Math.sqrt(r);peak=max(r,peak);rates.push(r);a=b
 }
 let path=rates.map((v,i)=>'M'+i+' 13v-'+(1+v*11/(peak||1)).toFixed(2)).join('')
 graph.innerHTML='<svg viewBox="0 0 80 14" preserveAspectRatio="none" aria-hidden="true"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width=".65"/></svg><i></i><span>相对转速</span>'
 graph.title='示范体双臂关节的相对转速，按这一动作归一化。不能代表用力大小。'
}
function paintPhases(t){
 const box=$('techSteps')
 let pick=-1
 if(L.page==='feet'){
  let u=0,dis=10
  for(let b of box.children){let d=abs(t-Number(b.dataset.t));if(d<dis){dis=d;pick=u}u++}
  if(L.feet==='run'&&t>=2.05&&t<6.25)pick=t%1>.15&&t%1<.75?3:4
 }else{
  let progress=t%4,out=progress>=3.44
  let a=out?progress-3:progress
  pick=a<.44?0:a<.72?1:a<1?2:3
  let g=box.querySelector('.velocity')
  if(g)g.style.setProperty('--numeric',clamp(a*.75,0,1))
 }
 let i=0;for(let b of box.querySelectorAll('button'))b.classList.toggle('now',i++===pick)
}

// Projected hand shapes are compared offline. The optional overlay edits rotations
// only on a transient ideal figure, never the archived observations or video.
window.match4=(()=>{
 const db=D.match,w=db.meta.width,weights=new Uint16Array(bytes(db.packed).buffer)
 const ref=(b,i)=>b*14+i, at=b=>6.52+.4*b
 const chosen=db.rows.map((r,i)=>r[6]==='ok'?i:-1).filter(n=>n>=0)
 let enabled=false,last=''
 const rownum=(t=S.t,i=S.id)=>ref(Math.round((t-6.52)/.4),i)
 const pct=(n,k)=>{let d=weights[n*w+k];return (d>=9950&&d<10000?'99.9':(d/100).toFixed(d<500?1:0))+'%'}
 const name=k=>db.keys[k].name+(db.keys[k].paired?(db.keys[k].side?' · 换侧':' · 原侧'):'')
 // Compare all sliding eight-count windows. Labels from the reviewed
 // choreography are used only after the ranking, as an opt-in display gate.
 const series=D.clips,swid=series.meta.width,swgt=new Uint16Array(bytes(series.packed).buffer)
 const matches=series.checks.map((c,r)=>({...c,end:Math.min(c.start+3.2,series.checks[r+1]?.start||Infinity)}))
 const clipRate=(index,i)=>swgt[index*swid+i]
 const clipPct=(index,i)=>{let x=clipRate(index,i);return(x===10000?'100':(x/100).toFixed(x<500||x>9900?1:0))+'%'}
 const reviewed=(c,i)=>{const r=series.rows[ref(c.b,i)];return r[4]==='likely'&&r[0]===c.expected[i]}
 const total=matches.reduce((n,c)=>n+c.expected.filter((_,i)=>reviewed(c,i)).length,0)
 let continuous=false
 function windowFor(b){
  let c=matches.findLast?.(c=>b>=c.b&&b<c.b+8)||[...matches].reverse().find(c=>b>=c.b&&b<c.b+8)
  return c||{b:Math.min(280,b),start:at(Math.min(280,b)),expected:null}
 }
 function clipGate(t,i){
  const c=matches.find(c=>t>=c.start-1.e-6&&t<c.end-1.e-6)
  if(!c||!reviewed(c,i))return null
  let f=frame(t),d=Math.min(t-c.start,c.end-t)
  if(sample(f,i)[0]!==1)return null
  // Feather in and out at the boundary of any short occlusions.
  for(let j=1;j<=4;j++)if(sample(f-j,i)[0]!==1||sample(f+j,i)[0]!==1){d=Math.min(d,(j-.5)/25);break}
  const ix=c.expected[i],k=series.keys[ix]
  return {b:c.b,t:(t-c.start)/.4,id:k.id,name:k.name,u:echo((d+.006)/.152),index:ix}
 }
 function applyClip(p,Q){
  if(!continuous||!window.academy4)return false
  let g=clipGate(p.time,p.i);if(!g)return false
  const o=academy4.bank.find(o=>o.id===g.id)
  const src=academy4.bodyAt(g.t,o,false)
  // Retarget only upper limbs relative to the receiving ribcage.
  for(let i of [7,8,9,10,11,15,16,17,18,19]){
   const rel=relativeQ(src.Q[i],src.Q[3])
   Q[i]=M.qmix(Q[i],composeQ(Q[3],rel),g.u)
  }
  p.material=g
  return true
 }
 function useClip(b,i){
  dialog.close();hold();clearLoop()
  const c=matches.find(c=>c.b===b)
  if(!c||!reviewed(c,i))return
  continuous=true;setVersion(true);mode('style','mode','body');mode('view','view','front')
  choose(i)
  if(!S.compare)$('compare').click()
  setLoop(c.start,c.start+3.2,'组合对照');go(c.start+.4,true);sync()
  toast('同拍组合 · 仅替换筛选通过且可见的手臂，站位和脚步保留')
 }
 function seriesDetails(forced=null){
  hold()
  const snap=Math.round((S.t-6.52)/.4),c=forced==null?windowFor(snap):matches[forced]
  const b=c.b,i=S.id,n=ref(b,i),r=series.rows[n]
  if(!r)return
  const safe=c.expected&&reviewed(c,i),missing=r[4]==='missing',t=clamp(S.t,c.start,c.start+3.19)
  const tabs='<div class="seg mTabs"><button id="mHandTab">本拍手位</button><button class="active">连续八拍</button></div>'
  let html=tabs+'<p class="mContext">'+fmt(c.start)+' – '+fmt(c.start+3.2)+'　·　可用 '+r[2]+' / 8 拍　·　'+series.meta.reason[r[4]]+'</p>'
  html+='<div class="mJumps">'+matches.map((v,j)=>'<button data-jump="'+j+'" class="'+(v.b===b?'active':'')+'">'+['起势分层','平举收腰','中区与两翼','转侧前推'][j]+'</button>').join('')+'</div>'
  function one(j){
   const k=series.keys[j]
   return '<div class="mChoice"><div><b>'+(k?k.name:'其他组合或库外')+'</b><div class="mTrack"><i style="width:'+clipRate(n,j)/100+'%"></i></div></div><strong>'+clipPct(n,j)+'</strong>'+(k?'<button data-trial="'+j+'">'+(safe&&j===r[0]?'跟练同拍':'试配对照')+' ›</button>':'')+'</div>'
  }
  if(missing)html+='<p>这一段可读拍数或关节覆盖不足，暂不排序，不按同组队员猜测本人动作。</p>'
  else html+='<h3>手臂、腿脚和髋部的相对匹配权重</h3>'+one(r[0])+one(r[1])+one(swid-1)
  if(c.expected)html+='<p>既有分组参照为「'+series.keys[c.expected[i]].name+'」。'+(safe?'首选与分组相符。可将这一段的手臂路线套到标准版中，保留原有脚下、重心与走位。':'本段仅供核查，保留原估计。')+'</p>'
  else html+='<p>这是从当前拍点向后取的八拍，片尾不足时往前补足。这里没有核对过的分组，只能试配查看。</p>'
  html+='<div class="dl">'+(safe?'<button id="mUseClip">套用本段手臂</button>':'')+'<button id="mSeeClip">回看这八拍原片</button></div><h3>全队同段</h3><div id="mTeam"></div><p>对 '+series.keys.length+' 个八拍组合比较位置和相邻拍的变化，关节覆盖 '+r[3]+'%。相对权重包括未列出的其余素材，未经概率校准。分组只用于事后核对。四处有参照的片段中共有 '+total+' 个队员片段可示范手臂。原片缺测不会补人。</p>'
  openModal('连续动作 · '+idName(i)+' 号',html)
  $('mHandTab').onclick=()=>{dialog.close();details()}
  for(let q of all('[data-trial]'))q.onclick=()=>{const j=+q.dataset.trial;dialog.close();academy4.fromMatch(series.keys[j].id,b,t,i,safe&&j===r[0])}
  if($('mUseClip'))$('mUseClip').onclick=()=>useClip(b,i)
  $('mSeeClip').onclick=()=>{
   dialog.close();continuous=false;enabled=false;clearLoop();setVersion(false)
   if(!S.compare)$('compare').click()
   setLoop(c.start,c.start+3.2,'组合原片')
  }
  for(let q of all('[data-jump]'))q.onclick=()=>{
   dialog.close();const j=+q.dataset.jump;go(matches[j].start+.4);seriesDetails(j)
  }
  for(let j=0;j<14;j++){
   let u=ref(b,j),z=series.rows[u],button=makeSection('button',$('mTeam'))
   const skipped=z[4]==='missing',good=!!c.expected&&reviewed(c,j)
   let tag=skipped?'缺测':['开步','转拳','上举','后收','中排','前后排','收腰','踢腿','单膝','前推'][z[0]]
   button.innerHTML='<small>'+idName(j)+'</small><b>'+tag+'</b><span>'+(good?'可套用':skipped?'—':clipPct(u,z[0])+' 待核')+'</span>'
   button.classList.toggle('eligible',good);button.setAttribute('aria-pressed',j===i)
   button.onclick=()=>{dialog.close();choose(j);seriesDetails(forced)}
  }
 }
 $('comboOn').onchange=e=>{continuous=e.target.checked;last='';refresh();if(continuous&&!clipGate(S.t,S.id))toast('仅在四处已核对的组合中套用。点「连续八拍」查看。')}
 $('comboOpen').onclick=()=>seriesDetails()


 function gate(t,i){
  let n=rownum(t,i),k=db.rows[n],b=Math.floor(n/14)
  if(!k||k[6]!=='ok')return null
  const d=t-at(b),sign=d<0?-14:14,next=db.rows[n+sign]
  const sustained=next&&next[6]==='ok'&&k[0]===next[0]
  const u=sustained?1:1-echo((abs(d)-.042)/.142)
  return u<=0?null:{m:k[5],u,n}
 }
 function apply(p,Q){
  if(!p.ideal||p.k!==1||p.role||S.mode!=='body')return
  if(applyClip(p,Q)||!enabled)return
  const g=gate(p.time,p.i)
  if(!g)return
  const ref=db.forms[g.m]
  for(let j=0;j<10;j++){
   let i=j<5?7+j:10+j
   Q[i]=M.qmix(Q[i],composeQ(Q[3],ref[j]),g.u)
  }
  p.match=g
 }
 function sync(){
  const n=rownum(),r=db.rows[n],valid=S.mode==='body'&&S.ideal,live=enabled&&valid&&gate(S.t,S.id)
  const seq=continuous&&valid&&clipGate(S.t,S.id)
  const tag=n+'-'+S.id+'-'+valid+'-'+enabled+'-'+!!live+'-'+continuous+'-'+seq?.id
  if(tag===last)return
  last=tag
  $('matchOn').checked=enabled&&valid
  $('matchOn').disabled=!valid
  $('comboOn').disabled=!valid;$('comboOn').checked=continuous&&valid
  $('comboOpen').disabled=!r
  $('matchKey').textContent='素材匹配 · '+idName(S.id)+' 号'
  $('matchBar').classList.toggle('applied',!!(seq||live))
  $('matchOpen').disabled=!r
  let line=''
  if(!r)line='在规定套拍点内查看'
  else if(r[6]==='missing')line='关节不足，保留缺测'
  else{
   const status=live?'已套用':r[6]==='ok'?'可示范':'待核'
   line='邻近拍点 '+fmt(at(Math.floor(n/14)))+'　'+name(r[0])+' '+pct(n,r[0])+' · '+status
  }
  if(seq)line='已套用组合手臂 · '+seq.name
  if(!valid)line+='　切到标准版素体可套用'
  $('matchCaption').textContent=line
 }
 function seek(n,playMaterial=true){
  hold();clearLoop()
  if(L.page!=='full')changePage('full')
  if(playMaterial){
   enabled=true;continuous=false;setVersion(true);mode('style','mode','body')
   mode('view','view','solo');restoreRig()
  }
  choose(n%14);go(at(Math.floor(n/14)));sync()
 }
 function next(n){
  // Prefer this performer's next accepted beat. Fall back to the next person
  // only if this role has no example in the production.
  const mine=chosen.filter(j=>j%14===S.id),pool=mine.length?mine:chosen
  const found=pool.find(k=>k>n)??pool[0]
  seek(found)
  toast(idName(found%14)+' 号 · '+name(db.rows[found][0])+' · 已套用示范手臂')
 }
 function compare(k){
  const c=db.keys[k];dialog.close()
  if(c.page){window.academy4.go('icu','icu-'+c.id,!!c.side);return}
  if(byCode[c.id])changePage('hands',c.id,false,!!c.side)
  else if(['ready','singleFront','lure'].includes(c.id))window.academy4.go('demo',({ready:'intro0',singleFront:'press',lure:'wing'})[c.id],!!c.side)
  else {mode('style','mode','body');mode('view','view','solo');refresh()}
 }
 function details(){
  hold()
  const n=rownum(),r=db.rows[n];if(!r)return
  const b=Math.floor(n/14),other=w-1,missing=r[6]==='missing'
  const top=missing?[]:r.slice(0,3)
  const one=k=>{
   const c=db.keys[k],book=c?.page?'ICU 第 '+c.page+' 页':c?.cca?'CCA 手位':'分解练习'
   const has=c&&(c.page||byCode[c.id]||['ready','singleFront','lure'].includes(c.id))
   const label=k===other?'其他动作或库外':name(k)
   return '<div class="mChoice"><div><b>'+label+'</b><div class="mTrack"><i style="width:'+weights[n*w+k]/100+'%"></i></div></div><strong>'+pct(n,k)+'</strong>'+(has?'<button data-ref="'+k+'">'+book+' ›</button>':'')+'</div>'
  }
  const active=r[6]==='ok'
  let html='<div class="seg mTabs"><button class="active">本拍手位</button><button id="mSeqTab">连续八拍</button></div><p class="mContext">第 '+(1+Math.floor(b/8))+' 组 · '+(1+b%8)+' 拍　'+fmt(at(b))+'　/　'+db.meta.reason[r[6]]+'</p>'
  if(!missing)html+='<h3>手臂轮廓的相对匹配权重</h3>'+top.map(one).join('')+one(other)
  else html+='<p>这拍缺少可用的肩、肘或腕位置，无法可靠排序。保留原片和缺测状态。</p>'
  html+='<p>局部关键点覆盖 '+r[3]+'%。前后 5 帧中有 '+r[4]+' 帧与首选相同。用可见的肩、肘、腕比较 '+db.keys.length+' 个方向模板。库外与未列出的其他候选也占权重。数值未经概率校准，不表示动作正确率。</p>'
  html+='<p>只能比较上肢的投影。转拳、前后遮挡、相近的举臂间距需要对照教学示范。'+(active?'可将这拍的上肢换成素材姿态，保留原来脚下、躯干和队形。':'这拍不自动替换。')+'</p>'
  html+='<div class="dl">'+(active?'<button id="mApply">在这拍套用</button>':'')+'<button id="mCheck">看原片这拍</button><button id="mNext">下一处可用素材</button></div><h3>全队同拍</h3><div id="mTeam"></div><p>'+chosen.length+' 个位置通过了本套的套用筛选。比赛还原和检测数据保持不变。切换拍速或手动更改起拍点，也不改变按原片时间索引的匹配。</p>'
  openModal('手位匹配 · '+idName(S.id)+' 号',html)
  $('mSeqTab').onclick=()=>{dialog.close();seriesDetails()}
  for(let e of all('.mChoice [data-ref]'))e.onclick=()=>compare(+e.dataset.ref)
  if(active)$('mApply').onclick=()=>{dialog.close();seek(n)}
  $('mCheck').onclick=()=>{
   dialog.close();enabled=false;continuous=false;setVersion(false)
   if(!S.compare)$('compare').click()
   go(at(b))
  }
  $('mNext').onclick=()=>{dialog.close();next(n)}
  for(let i=0;i<14;i++){
   let j=ref(b,i),v=db.rows[j],button=makeSection('button',$('mTeam'))
   let tag=v[6]==='missing'?'缺测':db.keys[v[0]].name
   button.innerHTML='<small>'+idName(i)+'</small><b>'+tag+'</b><span>'+(v[6]==='ok'?'可套用':v[6]==='missing'?'—':pct(j,v[0])+' 待核')+'</span>'
   button.classList.toggle('eligible',v[6]==='ok');button.setAttribute('aria-pressed',j===n)
   button.onclick=()=>{dialog.close();choose(i);details()}
  }
 }
 $('matchOn').onchange=e=>{enabled=e.target.checked;refresh();if(enabled&&!gate(S.t,S.id))toast('已启用 · 仅套用通过筛选的定型，点「下一处」查看')}
 $('matchGo').onclick=()=>next(rownum())
 $('matchOpen').onclick=details
 return {apply,sync,chosen,seek,gate,details,seriesDetails,clipGate,total}
})()

// One clock drives the posed body, the mirror, projection guides, and teaching cues.
window.academy4=(()=>{
 const data=D.school,bank=data.lessons,R=data.rate,cards=data.card,view=$('dance'),narrow=()=>window.innerWidth<750
 const photo=cards.map((c,i)=>{let pic=new Image();pic.onload=()=>{if(a.same&&item()===c)redraw()};pic.decoding="async";return pic})
 const a={entry:bank[0],time:1,rate:75,sw:false,loop:0,sound:false,solo:null,playing:false,fresh:true,group:'mix',memory:{mix:'accent',a:'advance',icu:'icu-fold'},view:'wall',lens:'whole',same:false,paint:false,bands:true,trail:true,poms:false,fid:0,clock:0,stamp:0,zoom:1,az:0,el:0,pan:[0,0],drag:null}
 const spot=()=>Math.floor(clamp(a.time+.000001,0,count()-1))
 const course=()=>a.entry,count=()=>course().keys.length,item=()=>cards.find(c=>a.entry.id==='icu-'+c.id)
 const texts=t=>a.sw?flipText(t):t
 const landing=()=>a.time>=count()-.00001?count()-1:spot()
 const range=()=>a.loop===1?[a.solo,Math.min(count(),a.solo+1.156)]:[0,count()]
 const steps4=()=>bank.filter(o=>o.cat===a.group)
 const labelAt=(t,j)=>baseTime()!=null?('第 '+(1+Math.floor(Math.round((baseTime()-6.52)/.4+j)/8))+' 组 · '+((Math.round((baseTime()-6.52)/.4)+j)%8+1)+' 拍'):'第 '+(j+1)+' 拍'
 const cssmode=(id,v)=>$(id).setAttribute('aria-pressed',!!v)
 const basisCache=new Map()
 let last='',lastFrame=-1,wasPlaying=false,lastSpeed='',soundCtx=null,lastClick='',originalSchool=$('vIdentity').innerHTML
 // The review player keeps its own position, loop and volume. This second
 // element reads the same in-memory Blob and never contacts the network.
 const race=$('aRace'),baseTime=()=>a.trial?a.trial.start:a.entry.start
 let showPins=true,linked=true,matchMirror=true,waiting=false,blocked=false,frameStep=false
 const hasLink=()=>L.page==='demo'&&baseTime()!=null
 const stampAt=t=>baseTime()+Math.min(t,count()-.001)*.4
 function pinRace(goal){
  const ctx=surface($('aPins'),2)
  if(!ctx||!showPins||blocked||race.error)return
  const {w,h,c}=ctx,scale=min(w/1280,h/360),flip=race.classList.contains('mirrored')
  const idx=frame(goal),solo=a.trial!=null,checkpoint=D.clips.checks.find(x=>x.start===a.entry.start)
  if(!solo&&(!a.entry.role||!checkpoint))return
  const key=D.clips.keys.findIndex(o=>o.id===a.entry.id),rw=clamp(scale*7.8,2.55,5.3)
  for(let i=0;i<14;i++){
   if(solo?i!==a.trial.person:checkpoint.expected[i]!==key)continue
   const m=sample(idx,i)
   if(m[0]!==1||!m[14])continue
   const x=w*.5+(flip?-1:1)*(m[14]*.5-640)*scale
   const y=h*.5+(m[15]*.5-180-m[6]*.151)*scale
   const ink='#063f36',light='#dcff82'
   if(solo){
    const d=clamp(m[6]*.31*scale,9,41),cy=h*.5+(m[2]-180)*scale
    c.save();c.strokeStyle=light;c.lineWidth=1.5
    c.beginPath();c.roundRect(x-d,cy-d*1.73,d*2,d*3.48,4);c.stroke()
    const u=max(10,cy-d*1.73-8)
    box(c,x-12,u-8,24,16,5,ink);txt(c,x,u,idName(i),10.5,light,650)
    c.restore()
   }else{
    polygon(c,[[x-rw,y-rw*1.53],[x+rw,y-rw*1.53],[x,y]],light)
    c.strokeStyle=ink;c.lineWidth=.86;c.stroke()
   }
  }
 }
 $('aAlign').onclick=()=>{showPins=!showPins;putClip()}
 function putClip(){
  const on=!!(linked&&hasLink())
  $('aVideo').hidden=!on
  $('academy').classList.toggle('withClip',on)
  if($('aSync')){
   cssmode('aSync',on)
   $('aSync').textContent=on?'收起比赛':'同屏看比赛'
  }
  if(!on){race.pause();return}
  if(!race.getAttribute('src')&&video.src)race.src=video.src
  const mirror=matchMirror?(!a.sw&&a.view!=='side'||a.sw&&a.view==='side'):false
  race.classList.toggle('mirrored',mirror)
  $('aFlipRace').textContent=mirror?'比赛镜像':'原片方向'
  $('aFlipRace').title=matchMirror?'跟随镜面和换边，点按固定原片方向':'固定原片方向，点按跟随镜面和换边'
  $('aAudio').textContent=race.muted?'原声关':'原声开'
  cssmode('aAudio',!race.muted)
  $('aAlign').hidden=!a.trial&&!a.entry.role&&!blocked
  cssmode('aAlign',showPins)
  $('aAlign').textContent=blocked?'原片暂停':a.trial?(a.trial.trust?'核对 ':'试配 ')+zero(a.trial.person+1)+' 号':(a.entry.role||'全队')
  syncClip(true)
 }
 function syncClip(force=false){
  if(!linked||!hasLink())return
  let goal=stampAt(a.time)
  $('aRealTime').textContent='比赛 '+fmt(goal)
  pinRace(goal)
  if(!race.readyState||race.error)return
  if(force||Math.abs(race.playbackRate-a.rate/150)>.0001&&!frameStep){
   try{race.playbackRate=a.rate/150;frameStep=false}
   catch(e){frameStep=true}
  }
  const manual=frameStep||blocked||!a.playing
  const error=Math.abs(goal-race.currentTime)
  if(error>(manual?.004:.068)||force&&error>.008){
   if(force||!a.playing||!race.seeking)race.currentTime=goal
  }
  if(manual){if(!race.paused)race.pause();return}
  if(race.paused&&!waiting){
   waiting=true
   race.play().catch(e=>{
    if(e.name==='AbortError')return
    blocked=true;race.muted=true;putClip()
   }).finally(()=>waiting=false)
  }
 }
 function synchronizeClock(){
  if(!hasLink()||!linked||race.paused||race.seeking||race.readyState<2||blocked||frameStep)return
  const time=(race.currentTime-baseTime())/.4
  // When footage is playing it is the master clock. A seek or stall cannot
  // teleport the rig across a loop boundary.
  if(time>=0&&abs(time-a.time)<.16)a.time=time
 }
 function showClip(on){
  linked=on;blocked=false
  if(!on)race.muted=true
  putClip();redraw()
 }
 $('aHideVideo').onclick=()=>showClip(false)
 $('aFlipRace').onclick=()=>{
  matchMirror=!matchMirror;putClip()
  toast(matchMirror?'比赛画面跟随镜面与换边':'固定原片方向')
 }
 $('aAudio').onclick=()=>{
  if(frameStep){toast('当前浏览器不支持这一慢速的原声，试试 75 BPM');return}
  blocked=false;race.muted=!race.muted;putClip()
  if(!race.muted&&a.rate===36)toast('部分浏览器在极慢速会静音，可用节拍提示音')
 }
 race.addEventListener('loadedmetadata',()=>{if(linked&&hasLink())syncClip(true)})
 race.addEventListener('error',()=>{if(linked&&hasLink())$('aAlign').textContent='原片无法解码'})
 video.addEventListener('loadedmetadata',()=>{if(linked&&hasLink())putClip()})
 function fromMatch(key,b,t,person,trust){
  linked=true
  goAcademy('demo',key)
  const start=6.52+.4*b
  a.trial={start,person,trust}
  $('aCode').textContent=(trust?'同拍核对':'素材试配')+'　'+zero(person+1)+' 号'
  bridge();renderCounts();activateButtons()
  seek(clamp((t-start)/.4,0,7.99),true)
  if(!trust)toast('候选试配 · 动作和口令仅代表素材')
 }


 function materialFrame(o,n){
  if(!o.raw)o.raw=new Int16Array(bytes(o.packet).buffer)
  const x=o.raw,j=n*95,r=Array.from(x.subarray(j,j+3),v=>v/1000),Q=[]
  for(let i=0;i<23;i++){
   const h=j+3+4*i,s=1/Math.hypot(x[h],x[h+1],x[h+2],x[h+3])
   Q.push([x[h]*s,x[h+1]*s,x[h+2]*s,x[h+3]*s])
  }
  return [r,Q]
 }
 function bodyAt(t,o=a.entry,swap=a.sw){
  const z=clamp(t*R,0,R*o.keys.length),lo=Math.floor(z),key=lo+'-'+swap
  if(o===a.entry&&z===lo&&basisCache.has(key))return basisCache.get(key)
  let [r,Q]=materialFrame(o,lo)
  if(z>lo){
   const [p,P]=materialFrame(o,lo+1),s=z-lo
   r=r.map((x,i)=>mix(x,p[i],s));Q=Q.map((q,i)=>M.qmix(q,P[i],s))
  }
  if(swap){
   r[0]*=-1
   Q=Q.map((x,j)=>{const q=Q[j<7?j:j<15?j+8:j-8];return [q[0],-q[1],-q[2],q[3]]})
  }
  const fig=M.FK({i:0,k:1,level:0,drill:true,time:t,points:[]},Q,r)
  if(o===a.entry&&z===lo)basisCache.set(key,fig)
  return fig
 }
 function tiny(o,t,sw=a.sw){
  const f=bodyAt(t,o,sw),toXY=v=>[(15-(v[0]-f.J[0][0])*.995+(v[2]-f.J[0][2])*.21).toFixed(2),(24.1-v[1]*1.105+v[2]*.035).toFixed(2)].join(' ')
  const point=i=>toXY(f.J[i]),limb=ns=>'<path d="M'+ns.map(i=>Array.isArray(i)?toXY(i):point(i)).join(' L')+'"/>'
  const head=toXY(M.add(f.J[6],[0,.386,0])).split(' ')
  return '<svg viewBox="0 0 30 27" aria-hidden="true" class="miniBody"><g stroke="currentColor" fill="none" stroke-width="1.38" stroke-linecap="round" stroke-linejoin="round">'+limb([8,16])+limb([4,0])+limb([12,20])+limb([14,13,12,0,20,21,22])+limb([f.tips[0],11,9,8])+limb([16,17,19,f.tips[1]])+'<path stroke-width="2.4" d="M'+point(3)+' L'+point(1)+'"/></g><circle fill="currentColor" cx="'+head[0]+'" cy="'+head[1]+'" r="1.46"/></svg>'
 }
 function grad(c,x,y,u,v,colors){
  const g=c.createLinearGradient(x,y,u,v)
  for(let [s,r] of colors)g.addColorStop(s,r)
  return g
 }
 function wall(c,w,h){
  const floor=x=>h*(.807-.049*x/w)
  c.fillStyle=grad(c,0,0,w,h,[[0,'#1c3940'],[.31,'#38655f'],[.72,'#2f5556'],[1,'#112b33']]);c.fillRect(0,0,w,h)
  let e=Math.max(8,w*.022),r=w-e,light=c.createRadialGradient(.272*w,.338*h,0,.29*w,.38*h,Math.max(h*.93,w*.69))
  light.addColorStop(0,'#94c9ae3c');light.addColorStop(.68,'#39646022');light.addColorStop(1,'#0b2c3290')
  c.save();c.beginPath();c.moveTo(e,0);c.lineTo(r,0);c.lineTo(r,floor(r));c.lineTo(e,floor(e));c.closePath();c.clip()
  c.fillStyle=light;c.fillRect(0,0,w,h)
  const level=x=>h*(.576-.034*x/w)
  polygon(c,[[0,level(0)],[w,level(w)],[w,h],[0,h]],grad(c,0,h*.55,0,h*.91,[[0,'#d5f3ce06'],[.59,'#bce9d822'],[1,'#bbfffd05']]))
  for(let j=0;j<3;j++)line(c,[e,level(e)-3*j],[r,level(r)-3*j],['#bfd2c624','#08252f34','#eefdf413'][j],j===1?2:1)
  for(let j=0;j<13;j++){
   let x=w*j*.085
   line(c,[x,level(x)],[x+(x-.55*w)*.316,floor(x)],'#cbffec0e')
  }
  for(let j of [.082,.492,.898]){
   const x=j*w
   line(c,[x,0],[x,floor(x)],'#0f303b67',1.5)
   line(c,[x+1.55,0],[x+1.55,floor(x)],'#ecfff945')
  }
  for(let j of [.104,.531,.563,.941]){
   let x=j*w,dx=w*(j===.531?.015:.043)
   polygon(c,[[x,0],[x+dx,0],[x+dx-h*.48,h],[x-h*.48,h]],grad(c,0,0,0,h*.86,[[0,'#c4ffff12'],[1,'#e3fff900']]))
  }
  c.restore()
  polygon(c,[[0,floor(0)],[w,floor(w)],[w,h],[0,h]],grad(c,0,h*.76,0,h,[[0,'#47716b'],[.3,'#375953'],[1,'#1b393f']]))
  for(let j=-1;j<14;j++){
   let x=w*.095*j
   line(c,[x,floor(x)],[x+(x-w*.47)*.68,h],'#daebe720')
  }
  for(let d of [.068,.16])line(c,[0,floor(0)+d*h],[w,floor(w)+d*h],'#e8fdee1f',1)
  for(let x of [e,r]){line(c,[x,0],[x,floor(x)],'#183c42',5);line(c,[x+1,0],[x+1,floor(x)],'#b8dbcd83',1.3)}
  line(c,[0,floor(0)],[w,floor(w)],'#11252c',5)
  line(c,[e,floor(e)-2],[r,floor(r)-2],'#d5efdfb3',1.6)
  line(c,[0,floor(0)+4],[w,floor(w)+4],'#cdf8ef32',1)
 }
 function staticCenter(){
  let offset=({open:[-.76,0,0],march:[0,0,1.67],press:[2.2,0,.28],wing:[0,0,-1.2]})[a.entry.gait]||[0,0,0]
  return [offset[0]*(a.sw?-1:1),0,offset[2]]
 }
 function makeCams(c,w,h,fig){
  const poses=[],offset=staticCenter(),paired=a.view==='wall'&&a.lens==='whole'
  if(a.lens.startsWith('wrist')){
   const j=+(a.lens==='wristR'),i=11+8*j,s=j?-1:1
   const slim=w<548,split=w*(slim?.452:.414),side=a.view==='side'
   const top=a.view==='above',m=fig.J[i]
   studioBackground(c,0,split,h,false,false);studioBackground(c,split,w-split,h,true,false)
   const center=M.add(m,M.mul(M.sub(fig.tips[j],m),.69))
   const fore=M.add(m,M.mul(M.sub(fig.J[i-2],m),.255))
   const margin=slim?84:120
   const leftCam=M.camera({cx:split*.5+a.pan[0],cy:h*.52+a.pan[1],az:(side?1.49:0)+a.az,el:(top?.982:.093)+a.el,flip:!side,origin:center,scale:min((split-18)/2.08,(h-margin)/2.13)*a.zoom})
   const rightCam=M.camera({cx:split+(w-split)*.5+a.pan[0],cy:h*.52+a.pan[1],az:(side?0:1.31*s)+a.az,el:(top?.23:.112)+a.el,flip:side,origin:fore,scale:min((w-split-22)/4.13,(h-margin)/4.08)*a.zoom})
   poses.push({cam:leftCam,fig,clip:[0,0,split,h],isolate:s*2,wrist:true})
   poses.push({cam:rightCam,fig,clip:[split,0,w,h],isolate:s*2,wrist:true})
   return poses
  }
  const scaleX=(a.entry.gait==='press'?36.8:a.entry.gait==='open'?33:31.75)
  if(paired){
   wall(c,w,h)
   const slim=w<h*1.16,sc=min(h/21.64,w/scaleX)*a.zoom
   const left=slim?.256:.284,right=slim?.737:.705
   const pos=[[left,slim?.611:.719,.816,-.206,true,.053],[right,slim?.821:.912,1,Math.PI+.244,false,.083]]
   for(let j=0;j<2;j++){
    let [x,y,k,az,flip,el]=pos[j],s=sc*k
    const cam=M.camera({cx:w*x+a.pan[0],cy:h*y+a.pan[1]+(a.zoom-1)*s*8.95/a.zoom,scale:s,az:az+(j?-a.az:a.az),el:el+a.el,flip,origin:offset,z0:j?12:-12})
    poses.push({cam,fig,reflection:!j})
   }
  }else{
   studioBackground(c,0,w,h,false,a.lens==='whole')
   let scale=min((w-36)/18.4,(h-40)/19.9),origin=[offset[0],9.48,offset[2]],isolate=0
   const side=a.view==='side',top=a.view==='above'
   if(side&&a.lens==='whole')origin[1]=9.29
   if(top){origin[1]=10.3;scale=min((w-32)/17,(h-59)/18.15)}
   if(a.lens==='chest'){
    origin=[offset[0],12.9,offset[2]]
    scale=min((w-41)/(a.entry.gait==='open'?17.2:15.4),(h-33)/12.78)
   }
   if(a.lens==='legs'){
    let d=detailTarget(fig,a.lens)
    origin=d.center;scale=min((w-44)/d.width,(h-38)/d.height)
   }
   const az=(side?1.45:0)+a.az,el=(top?.995:a.lens.startsWith('wrist')?.17:.045)+a.el
   const cam=M.camera({cx:w*.5+a.pan[0],cy:h*.505+a.pan[1],scale:scale*a.zoom,az,el,flip:!side,origin})
   poses.push({cam,fig,isolate})
  }
  return poses
 }
 function segment(){
  if(a.fixed!=null)return a.fixed
  const stop=a.time>count()-.0001?count():Math.floor(a.time+.0001)
  return min(count()-1,max(0,a.time-stop>.165?stop:stop-1))
 }
 function route(c,cam,t){
  const k=segment(),feet=a.lens==='legs'||(a.lens!=='chest'&&['kick','prance'].includes(a.entry.gait)),rotation=['candles','buckets'].includes(a.entry.keys[k])&&['candles','buckets'].includes(a.entry.keys[k+1])
  if(a.lens.startsWith('wrist')&&!rotation)return
  for(let j=0;j<2;j++){
   if(a.lens.startsWith('wrist')&&((j===0)!==(a.lens==='wristL')))continue
   const col=rotation&&a.paint?'#ffb253':limbColors[j],pts=[]
   for(let i=0;i<=R;i++){
    const f=bodyAt((k*R+i)/R)
    let v=feet?f.shoes[2*j+1]:f.tips[j]
    if(rotation){
     let axis=M.rotate(f.Q[11+8*j],[j?.50236:-.50236,.52205,.68927])
     v=M.add(f.tips[j],M.mul(axis,.736))
    }
    pts.push(cam.project(v))
   }
   let travelled=0
   for(let i=1;i<pts.length;i++)travelled+=len(pts[i],pts[i-1])
   if(travelled<max(5,cam.scale*.31))continue
   c.save()
   for(let i=1;i<=R;i++){
    const future=k+i/R>t
    c.globalAlpha=future?.24:.21+.61*(i/R)
    line(c,pts[i-1],pts[i],col,(future?1.13:1.82))
    if(i%4===0&&len(pts[i],pts[i-2])>4)circle(c,...pts[i],1.85,col)
   }
   c.globalAlpha=.72;circle(c,...pts[0],2.25,'#122c31',col,1.25)
   const j0=pts.findIndex(p=>len(p,pts[0])>travelled*.54)
   if(j0>0&&j0<R-1&&travelled>46){
    let p=pts[j0],d=pts[j0+1],angle=Math.atan2(d[1]-p[1],d[0]-p[0])
    c.translate(...p);c.rotate(angle);c.globalAlpha=.88
    polygon(c,[[4,0],[-3.5,3.2],[-2.1,0],[-3.5,-3.2]],col)
   }
   c.restore()
  }
 }
 function compareView(c,w,h){
  const card=item(),img=photo[card.page-1],small=w<590
  if(!img.src)img.src=data.images[card.page-1];const [r,q]=card.frame
  const fig=M.FK({i:0,k:1,level:0,drill:true,time:0,points:[]},q,r)
  const m=card.register[+(card.page===10&&a.view==='side')],side=m.side
  const W=small?w:w*.5,H=small?h*.5:h
  const x=small?0:W,y=small?H:0
  const [s,dx,dy]=m.params,[l,t,u,b]=m.bounds
  const f=min((W-22)/(u-l),(H-53)/(b-t))
  const x0=(W-(l+u)*f)*.5,y0=(H+27-(t+b)*f)*.5
  c.fillStyle='#fff';c.fillRect(0,0,w,h)
  c.save()
  c.beginPath();c.rect(0,28,W,H-28);c.clip()
  if(img.naturalWidth){
   const off=m.range[0],dw=m.range[1]-off
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
   c.drawImage(img,off*2,0,dw*2,990,x0+off*f,y0,dw*f,495*f)
  }
  c.restore()
  c.fillStyle=grad(c,x,y,x+W,y+H,[[0,'#395d5b'],[.86,'#1b3e42']]);c.fillRect(x,y,W,H)
  txt(c,14,17,'ICU 第 '+zero(card.page)+(img.naturalWidth?' 页   ·   局部':' 页   ·   参考臂线'),11.5,'#37615a',640,'left')
  txt(c,x+14,y+17,'白模   /   '+(side?'同向侧面':'同向正面'),11.5,'#d5f9ea',630,'left')
  const cam=M.camera({cx:x+x0+dx*f,cy:y+y0+dy*f,az:side?Math.PI*.5:0,el:0,scale:s*f,origin:[0,0,0]})
  M.render(c,w,h,[{fig,cam,clip:[x,y+28,x+W,y+H]}],{detail:true})
  if(a.lines||!img.naturalWidth){
   for(let j=0;j<m.observed.length;j++){
    const ink=j===0?'#e97427':'#0d9d89'
    for(let r of [0,1]){
     const pts=(r?m.rig:m.observed)[j].map(v=>[x0+v[0]*f+r*x,y0+v[1]*f+r*y])
     c.save();c.globalAlpha=.85
     for(let i=0;i<2;i++){
      line(c,pts[i],pts[i+1],'#ffffffbd',3.2)
      line(c,pts[i],pts[i+1],ink,1.8)
     }
     for(let [k,p] of pts.entries())circle(c,p[0],p[1],k===1?4.8:3.4,k===1?'#fff':ink,k===1?ink:'#fff',1.65)
     c.restore()
    }
   }
  }
 }
 function drawScene(){
  if(L.page!=='demo'||!view.clientWidth)return
  const ctx=surface(view,a.playing?clamp(window.devicePixelRatio||1,1.28,1.85):clamp(window.devicePixelRatio||1,1.82,2.35))
  if(!ctx)return
  let {c,w,h}=ctx
  U.paint=a.paint&&!a.poms;U.cue=a.bands
  if(a.same&&item()){compareView(c,w,h);return}
  const fig=bodyAt(a.time),poses=makeCams(c,w,h,fig)
  for(let {cam,clip} of poses){
   if(a.lens==='whole')grounding(c,fig,cam)
   if(a.trail){
    c.save()
    if(clip){c.beginPath();c.rect(clip[0],clip[1],clip[2]-clip[0],clip[3]-clip[1]);c.clip()}
    route(c,cam,a.time)
    c.restore()
   }
  }
  M.render(c,w,h,poses,{detail:true,quality:1,shadow:!a.playing})
  if(a.poms&&!a.lens.startsWith('wrist')&&a.lens!=='legs'){
   for(let {cam} of poses)for(let v of fig.tips)pom3d(c,cam.project(v),cam.scale*.83)
  }
  if(poses[0].wrist){
   const split=poses[0].clip[2],ss=w<520
   line(c,[split,0],[split,h],'#c4ffe525',1.2)
   txt(c,split*.5,h-(ss?44:28),(a.lens==='wristL'?'左':'右')+'拳 · 近看',ss?10.5:12,'#d2ece3',530)
   txt(c,(w+split)*.5,h-(ss?44:28),'手腕与前臂',ss?10.5:12,'#d2ece3',530)
  }else if(poses.length===2&&a.zoom<=1.04&&a.pan[1]===0){
   for(let {cam,reflection} of poses){
    let q=cam.project([fig.J[0][0],0,fig.J[0][2]])
    if(!reflection&&w<580)q[0]=min(q[0],w-128)
    txt(c,q[0],min(h-14,q[1]+h*.052),reflection?'镜中正面':'镜前背面',w<680?10.5:11.5,reflection?'#e3fff6c4':'#d4f5e5d5',540)
   }
  }
  if(!M.active()){
   box(c,w*.5-113,47,226,25,6,'#714516')
   txt(c,w*.5,59,'WebGL 2 不可用 · 轮廓兼容显示',12,'white',600)
  }
 }

 function activateButtons(){
  const x=a.same
  putClip()
  active('aView',a.view);active('aLens',a.lens)
  active('aGroup',a.group);active('pages',a.group==='icu'?'icu':'demo')
  cssmode('aSwap',a.sw)
  $('aTrail').checked=a.trail;$('aPom').checked=a.poms;$('aGrip').checked=a.paint;$('aBand').checked=a.bands
  $('aClick').innerHTML=icon(a.sound?'sound':'mute');cssmode('aClick',a.sound)
  $('aLoop').innerHTML=icon('repeat')+['整段循环','本拍循环','单次播放'][a.loop]
  cssmode('aLoop',a.loop!==2)
  $('glassRead').hidden=x;$('floorTag').hidden=x||a.lens.startsWith('wrist')&&!a.sw;$('dz').hidden=x
  $('bandKey').hidden=(!a.bands&&!a.paint)||x
  $('bandKey').classList.toggle('paint',a.paint)
  $('bandKey').innerHTML=a.paint?'<span><i></i><b>大拳眼 · 拇指侧</b></span><span><i></i><b>小拳眼 · 小指侧</b></span>':'<span><i></i><b>左手</b></span><span><i></i><b>右手</b></span>'
  $('aSeek').max=count()
  $('aSeek').setAttribute('aria-valuemax',count())
  $('floor').classList.toggle('aCompare',x)
  $('referenceTools').hidden=!x;$('chartTurn').hidden=item()?.page!==10
  $('chartTurn').textContent=a.view==='side'?'看正面':'看侧面'
  cssmode('checkLines',a.lines)
  $('floorTag').classList.toggle('isWideView',a.lens==='whole')
  if($('aCompare')){
   cssmode('aCompare',x)
   $('aCompare').textContent=x?'返回跟练':'原图对照'
  }
  $('floorTag').textContent=(a.sw?'已换边　':'')+(a.lens.startsWith('wrist')?'':a.lens==='whole'?({wall:'',front:'镜像正面',side:'侧面观察',above:'上方观察'})[a.view]:({legs:'腿脚',wristL:'左拳近看',wristR:'右拳近看',chest:'上身'})[a.lens])
 }
 function setCam(key='wall',part='whole',update=true){
  a.view=key;a.lens=part;a.zoom=1;a.az=a.el=0;a.pan=[0,0];a.same=false
  if(a.lens.startsWith('wrist')){a.paint=true;a.poms=false;a.bands=false}
  if(update){activateButtons();redraw()}
 }
 function newList(){
  const all=steps4(),host=$('aList')
  host.replaceChildren();host.dataset.group=a.group
  for(let [i,o] of all.entries()){
   let b=makeSection('button',host),card=cards.find(c=>'icu-'+c.id===o.id)
   const tag=a.group==='a'?fmt(o.start)+'　比赛起点':o.summary
   let label=card?card.name:o.name
   b.innerHTML='<em>'+zero(i+1)+'</em>'+tiny(o,o.target,false)+'<span><b>'+label+'</b><small>'+(card?card.en:tag)+'</small></span>'+(card?'':'<i>›</i>')
   b.title=card?('第 '+card.page+' 页　'+card.en):o.summary
   b.setAttribute('aria-pressed',o===a.entry)
   b.onclick=()=>{const compare=a.same;loadEntry(o,false);if(compare&&card)photoMode(true)}
  }
  $('aIndex').textContent=zero(all.indexOf(a.entry)+1)+'  /  '+zero(all.length)
  let hit=host.querySelector('[aria-pressed="true"]')
  if(hit&&host.scrollHeight>host.clientHeight){
   let y=hit.offsetTop-host.offsetTop
   if(y+hit.offsetHeight>host.clientHeight)host.scrollTop=y-2*hit.offsetHeight
  }
 }
 function renderCounts(){
  let o=a.entry
  $('aCounts').replaceChildren()
  $('aCounts').style.setProperty('--beats',count())
  for(let [j,label] of o.counts.entries()){
   const b=makeSection('button',$('aCounts'))
   const beat=baseTime()!=null?Math.round((baseTime()-6.52)/.4)+j:null
   const n=beat===null?j+1:(1+Math.floor(beat/8))+'·'+(1+beat%8)
   b.innerHTML='<span>'+n+'</span>'+tiny(o,j)+'<b>'+texts(label)+'</b>'
   b.setAttribute('aria-label',labelAt(null,j)+' '+texts(label))
   b.title=labelAt(null,j)+'　'+texts(o.prompt[j]);b.onclick=()=>seek(j,true)
  }
 }
 function source(){
  pause()
  let c=item(),o=course()
  let html=(a.trial?'<p>这次从比赛 '+fmt(a.trial.start)+' 起对照第 '+zero(a.trial.person+1)+' 号。资料和口令说明素材本身。'+(a.trial.trust?'原片分工与候选相符，动作间仍有差异。':'此处只试配候选，未认定实际动作。')+'</p>':'')+'<p>'+o.source+'</p>'
  if(c){
   html+='<img class="originalPage" alt="ICU 第 '+c.page+' 页 '+c.en+'" src="'+data.images[c.page-1]+'"><h3>'+c.en+'　/　'+c.name+'</h3><p>'+c.see+'</p>'
   if(c.angles)html+='<p>图上按肩和拳中心估读。画面左、右两臂偏离竖线约 '+c.angles[0]+'° 和 '+c.angles[1]+'°。这是单张照片的投影，不能作为比赛判分界线。</p>'
   html+='<p>参考对应项为'+(c.ref==='学习图补充'?'学习图持烛式':' CCA '+c.ref)+'。图谱给出定型，转入、回程、节拍和脚下站姿为本页教学编排。合手只表示相接位置。</p><div class="dl"><button id="pairPage">原图与白模并看</button><a href="'+sources.icu+'#page='+c.page+'" target="_blank" rel="noreferrer noopener">ICU 官方原页 ↗</a></div>'
  }else{
   if(o.stills.length)html+='<div class="sourceFrames">'+o.stills.map(s=>'<img alt="双人示范抽帧，左上角为原时间秒" src="'+data.stills[s]+'">').join('')+'</div><p>图中左上角是分解片秒数。比赛另按 150 BPM 的拍点定位。示范者的站位与角色按分组对应，脚下行程和动作之间的路线供训练使用。</p>'
   if(!o.stills.length)html+='<p>点选手位即可查看对应页和独立白模。</p><div class="dl">'+Array.from(new Set(o.keys)).map(k=>cards.find(d=>d.id===k)).filter(Boolean).map(d=>'<button data-open="'+d.id+'">第 '+d.page+' 页 · '+d.name+'</button>').join('')+'</div>'
   html+='<p>画面使用统一的成年教学模型，示范节奏仅作跟练参考，不能代替教练现场判断。</p>'
  }
  openModal(c?'图谱依据 · 第 '+zero(c.page)+' 页':o.name+' · 参考画面',html)
  if($('pairPage'))$('pairPage').onclick=()=>{dialog.close();photoMode(true)}
  for(let b of all('[data-open]'))b.onclick=()=>{dialog.close();goAcademy('icu','icu-'+b.dataset.open)}
 }
 function photoMode(on){
  pause();a.same=on
  if(on){
   a.sw=false;a.time=1;a.fresh=true;a.view=item().side?'side':'front';a.lens='whole'
   a.zoom=1;a.az=a.el=0;a.pan=[0,0];a.poms=false;basisCache.clear();renderCounts()
  }else setCam('wall','whole',false)
  activateButtons();redraw()
 }
 function toCompetition(){
  const q=course(),start=baseTime(),time=stampAt(a.time),person=a.trial?.person
  changePage('full')
  hold();clearLoop();setVersion(true);mode('style','mode','body');mode('view','view','front')
  if(!S.compare)$('compare').click()
  if(person!=null)choose(person)
  setLoop(start,start+count()*.4,'示范片段');go(time,true)
  toast('已定位比赛 · 按播放对照这八拍')
 }
 function bridge(){
  let host=$('aBridge'),o=course(),c=item()
  host.replaceChildren()
  function add(text,fn,id){let b=makeSection('button',host);b.textContent=text;b.onclick=fn;if(id)b.id=id;return b}
  if(c){
   add('原图对照',()=>photoMode(!a.same),'aCompare')
   add(c.id==='candles'?'学习图 · 持烛式':'CCA · '+c.ref,()=>changePage('hands',c.id,c.id==='candles',a.sw))
  }else if(o.cat==='a'||a.trial){
   add('看比赛同拍',toCompetition)
   let peer=({intro0:'intro1',intro1:'intro0',wing:'kick',kick:'wing'})[o.id]
   if(a.trial)add('回素材原段',()=>loadEntry(o,a.sw))
   else if(peer){
    let p=bank.find(b=>b.id===peer)
    add('换看'+p.role,()=>{let t=a.time;loadEntry(p,a.sw);seek(t,true)})
   }else if(o.id==='advance')add('对比短 T',()=>goAcademy('icu','icu-fold'))
   else add('转侧慢练',()=>{seek(2,true);a.rate=36;$('aRate').value=36;setCam('above');loop(1,2);start()})
   add('同屏看比赛',()=>showClip(!linked),'aSync')
  }else if(o.id==='prance'){
   add('步法分解',()=>changePage('feet','run',null,a.sw))
   add('切到腿脚',()=>setCam('side','legs'))
  }else{
   const pick=o.id==='accent'?'fold':o.id==='roll'?'candles':'upH'
   const c=cards.find(d=>d.id===pick)
   add('ICU · '+c.name,()=>goAcademy('icu','icu-'+pick))
   if(o.id==='accent')add('只练 T 转短 T',()=>{seek(2,true);loop(1,2);start()})
   else if(o.id==='roll')add('转拳特写',()=>{seek(1,true);setCam('front','wristR');loop(1,1);start()})
   else add('看两侧轨迹',()=>{a.trail=true;setCam('front')})
  }
 }
 function loadEntry(o,swap=false){
  pause()
  if(!o)return
  a.trial=null;a.entry=o;a.group=o.cat;blocked=false;if(o.cat!=='a')race.muted=true;a.memory[o.cat]=o.id
  a.time=o.target;a.sw=!!swap;a.fresh=true;a.fixed=null
  if(a.loop===1)a.loop=0
  a.solo=null;last='';lastSpeed='';basisCache.clear()
  let c=item()
  const close=c&&['buckets','candles'].includes(c.id)
  a.paint=!!close||o.id==='roll';a.bands=!a.paint
  a.poms=false
  setCam(close?'front':'wall','whole',false)
  $('aTitle').textContent=c?c.name+' · '+c.en:o.name
  $('aCode').textContent=c?'ICU  '+zero(c.page)+' / 14':o.cat==='a'?'初级 A　'+fmt(o.start,true):'连练 '+zero(steps4().indexOf(o)+1)
  $('academy').dataset.group=a.group
  bridge();renderCounts();newList();activateButtons();redraw()
  if(narrow()&&window.scrollY>135)window.scrollTo(0,Math.max(0,$('academy').getBoundingClientRect().top+scrollY-7))
 }
 function goAcademy(page='demo',key,swap=false){
  if(document.body.classList.contains('wideStage'))expand()
  hold();classPause()
  clearTimeout(infoTimer);$('toast').hidden=true
  if(L.page==='full')L.prior={...U,pan:U.pan.slice()}
  document.body.classList.add('training','inAcademy')
  document.body.classList.remove('labBig','footPractice')
  L.page='demo';$('routine').hidden=true;$('lab').hidden=true;$('academy').hidden=false
  $('vIdentity').innerHTML='<strong>花球啦啦操 · 镜面示范</strong><small>ICU 手位图谱　/　2025 花球初级 A</small>'
  let group=page==='icu'?'icu':a.group==='icu'?'mix':a.group
  const id=key||a.memory[group]
  loadEntry(bank.find(o=>o.id===id)||bank[0],swap)
  window.scrollTo(0,0)
 }
 function leave(){
  pause();race.muted=true;document.body.classList.remove('inAcademy','practiceWide')
  $('aBig').innerHTML=icon('expand')
  $('vIdentity').innerHTML=originalSchool
  $('academy').hidden=true;basisCache.clear()
 }
 function phases(k){
  let values=course().speed.slice(k*R,(k+1)*R+1),v=max(...values),peak=values.indexOf(v)
  if(v<5)return {values,mark:[0,12,26,40],names:['起点','保持','保持','下一拍']}
  let i=0,e=40
  while(i<peak&&values[i]<v*.13)i++
  while(e>peak&&values[e]<v*.13)e--
  return {values,mark:[max(0,i-2),max(i,round(.66*peak+.34*i)),min(e,round(.48*peak+.52*e)),40],names:['预备','加速','制动','定型']}
 }
 function updatePower(k){
  let o=a.entry,z=(a.time-k)*R,{values,mark,names}=phases(k)
  if(lastSpeed!==k){
   lastSpeed=k
   const peak=max(1,...values)
   let path=values.map((v,j)=>(j?'L':'M')+(j*5)+' '+(28-24*v/peak).toFixed(2)).join(' ')
   $('aPower').innerHTML='<svg viewBox="0 0 200 31" aria-hidden="true" preserveAspectRatio="none"><path d="M0 28H200" stroke="#c6dad0" stroke-width=".6"/><path d="'+path+'L200 28H0Z" fill="#e1f3e9"/><path d="'+path+'" fill="none" stroke="#20917a" stroke-width="1.48" vector-effect="non-scaling-stroke"/></svg><i></i>'
   $('aPhases').replaceChildren()
   for(let j=0;j<4;j++){
    let btn=makeSection('button',$('aPhases'));btn.textContent=names[j]
    btn.onclick=()=>{const v=k+mark[j]/R;seek(v,false,k)}
    btn.title=names[j]+' · '+texts(o.counts[k])+' → '+texts(o.counts[k+1]||o.counts[o.cat==='a'?k:0])
   }
  }
  const peak=values.indexOf(max(...values))
  const idx=z>=39.7?3:z<mark[1]-.114*(mark[1]-mark[0])?0:z<=peak?1:2
  $('aPower').style.setProperty('--fill',clamp(z/R*100,0,100)+'%')
  for(let [i,b] of [...$('aPhases').children].entries())b.classList.toggle('here',i===idx)
  $('dPhase').textContent=a.same?'图谱定型':a.time===0?'预备':names[idx]
 }
 function updateLabels(){
  const o=course(),num=spot(),k=segment(),tag=[a.sw,a.same,num,k,a.loop,a.view].join('/')
  if(last!==tag){
   last=tag
   const c=item(),v=(k===num&&a.time-num>.165&&num+1<count())?num+1:num
   $('dCount').textContent=baseTime()!=null?1+(Math.round((baseTime()-6.52)/.4)+num)%8:num+1
   $('dName').textContent=texts(o.counts[num])
   $('aOver').textContent=c?'ICU  /  '+zero(c.page)+'    '+c.en:labelAt(null,v)+(baseTime()!=null?'　'+fmt(baseTime()+.4*v):'　·　'+count()+' 拍连练')
   $('aAction').textContent=c?texts(c.see):texts(o.counts[v])
   $('aNote').textContent=c?(a.same?c.note:texts(c.cue)):(a.trial&&!a.trial.trust?'候选试配 · ':'')+texts(o.prompt[v])
   for(let [i,b] of [...$('aCounts').children].entries()){
    b.setAttribute('aria-pressed',i===num)
    b.classList.toggle('focusBeat',a.loop===1&&a.solo===i)
   }
  }
  $('microNow').textContent='拍内 '+(1+Math.floor((a.time%1)*R))+' / '+R+' 帧'
  $('aSeek').value=a.time
  $('aSeek').style.setProperty('--progress',a.time*100/count()+'%')
  updatePower(k)
 }
 function redraw(){
  if(L.page!=='demo')return
  syncClip();drawScene();updateLabels()
 }

 function blip(beat){
  if(!a.sound||!soundCtx)return
  try{
   let gain=soundCtx.createGain(),b=soundCtx.createBuffer(1,Math.ceil(soundCtx.sampleRate*.029),soundCtx.sampleRate),v=b.getChannelData(0)
   for(let j=0;j<v.length;j++)v[j]=(Math.random()*2-1)*Math.exp(-j/(soundCtx.sampleRate*.004))
   let src=soundCtx.createBufferSource(),band=soundCtx.createBiquadFilter()
   band.type='bandpass';band.frequency.value=beat===0?1690:1080;band.Q.value=1.52
   src.buffer=b;src.connect(band).connect(gain).connect(soundCtx.destination);gain.gain.value=beat===0?.42:.31;src.start()
  }catch(e){a.sound=false;activateButtons()}
 }
 function pause(){
  if(!race.paused)race.pause()
  if(a.fid)cancelAnimationFrame(a.fid)
  a.fid=0;a.playing=false;$('aPlay').innerHTML=icon('play')
 }
 function loop(key,k=segment()){
  a.loop=key;a.solo=key===1?k:null;a.fixed=key===1?k:null
  if(key===1){a.time=k;a.fresh=false}
  last='';a.stamp=performance.now()
  activateButtons();redraw()
 }
 function seek(t,anchor=false,fix=null){
  pause()
  if(a.same){a.same=false;activateButtons()}
  a.time=clamp(t,0,count()-.000005);a.fresh=false;a.fixed=fix
  if(a.loop===1){
   if(anchor||fix!==null)a.solo=fix??min(count()-1,Math.floor(a.time))
   if(a.time<a.solo||a.time>range()[1]){a.loop=0;a.solo=null;activateButtons()}
  }
  last='';redraw()
 }
 function cycle(ts){
  if(!a.playing||L.page!=='demo')return
  let [low,high]=range(),u=(ts-a.stamp)*a.rate/60000
  a.stamp=ts
  if(u>=0)a.time+=min(u,.38)
  synchronizeClock()
  if(a.time>=high){
   if(a.loop===2){a.time=count()-.000005;pause()}
   else{a.time=low+(a.time-low)%(high-low);lastClick=''}
  }
  const b=spot()
  if(b!==lastClick&&a.playing){blip(b);lastClick=b}
  redraw()
  if(a.playing)a.fid=requestAnimationFrame(cycle)
 }
 function start(){
  if(a.playing)return
  if(a.same)photoMode(false)
  let [lo,hi]=range()
  if(a.fresh||a.time>=hi-.0003||a.time<lo)a.time=lo
  a.fresh=false;a.playing=true;a.fixed=a.loop===1?a.solo:null
  $('aPlay').innerHTML=icon('pause');a.stamp=performance.now();lastClick=spot()
  if(abs(a.time-Math.round(a.time))<.09)blip(spot())
  redraw();a.fid=requestAnimationFrame(cycle)
 }
 function toggle(){if(a.playing){pause();redraw()}else start()}
 function skip(n=1){
  const compare=a.same,copy=steps4();loadEntry(copy[(copy.indexOf(a.entry)+copy.length+n)%copy.length]);if(compare&&item())photoMode(true)
 }
 function wide(){
  const enabled=document.body.classList.toggle('practiceWide')
  $('aBig').innerHTML=icon(enabled?'shrink':'expand')
  window.scrollTo(0,0);redraw()
 }
 function help(){
  pause();redraw()
  openModal('如何用这面镜子跟练','<h3>先跟背影，再看镜子</h3><p>右边是镜前示范者的背面，镜中是同一时刻的正面。青色腕带对应示范者左手，橙色是右手。切换拳眼后橙色指拇指一端，蓝色指小指一端。拳头特写的左格放大拳面，右格从另一个方向看腕和前臂。转拳练习中，橙线标出拇指侧的转动方向。</p><h3>把一拍拆开</h3><p>点下方小人停在拍点。选择预备、加速、制动或定型，点速度图检查拍内路线。速度图由手、腿和重心运动合成，每段单独归一化，只能看快慢。用本拍循环反复跟练，提示音可打开。空格播放，左右键逐拍，Shift 加左右键逐帧。</p><h3>核对定型</h3><p>ICU 图谱保留 14 项原页。点原图对照后，白模切到照片方向。姿势、拳眼和拍序的来源可点查看依据。素体是无衣纹的简化教学模型，训练服与素体共用骨骼。两种外观都不显示肌肉标注。</p><h3>比赛和规定套</h3><p>初级 A 分组练习参考双人分解画面，脚下行进缩短，空中与换臂时序是教学重建。镜墙下方是比赛画面。小三角标出分组，点组名可隐藏。试配时只框选当前队员，遮挡时不补框。画面默认静音，点原声关可听比赛原声。比赛镜像跟随换边，点按可固定为原片方向。看比赛同拍可回到全队与原片对照。全套复盘保留全队、单人、队形转场与手位匹配。匹配依据是关节投影，不能从被花球挡住的手推断真实转腕。未覆盖的套别和体操技巧需要独立的教学示范。</p>')
 }
 for(let b of all('#aView button'))b.onclick=()=>setCam(b.dataset.k,b.dataset.k==='wall'?'whole':a.lens)
 for(let b of all('#aLens button'))b.onclick=()=>setCam(b.dataset.k==='whole'?'wall':a.view==='wall'?'front':a.view,b.dataset.k)
 for(let b of all('#aGroup button'))b.onclick=()=>{if(a.group!==b.dataset.k)loadEntry(bank.find(o=>o.id===a.memory[b.dataset.k]))}
 for(let b of all('#outfit button'))b.onclick=()=>{
  U.clothes=b.dataset.k==='dress';active('outfit',b.dataset.k)
  if(L.page==='full')refresh();else if(L.page==='demo')redraw();else classDraw()
 }
 for(let [id,k] of [['aTrail','trail'],['aPom','poms'],['aBand','bands'],['aGrip','paint']]){
  $(id).onchange=e=>{
   if(a.same){a.same=false;setCam('wall','whole',false)}
   a[k]=e.target.checked
   if(a.paint&&k==='paint'){a.poms=false;a.bands=false}
   if(a.bands&&k==='bands')a.paint=false
   if(a.poms&&k==='poms'){a.paint=false;if(a.lens.startsWith('wrist'))setCam('wall','whole',false)}
   activateButtons();redraw()
  }
 }
 $('aSwap').onclick=()=>{if(a.same)photoMode(false);a.sw=!a.sw;last='';basisCache.clear();renderCounts();activateButtons();redraw()}
 $('aPlay').onclick=toggle
 $('aPrev').onclick=()=>seek((Math.ceil(a.time-.001)-1+count())%count(),true)
 $('aNext').onclick=()=>seek((Math.floor(a.time+.001)+1)%count(),true)
 $('aClick').onclick=async()=>{
  a.sound=!a.sound
  if(a.sound){
   try{if(!soundCtx)soundCtx=new (window.AudioContext||window.webkitAudioContext)();await soundCtx.resume();blip(0)}
   catch(e){a.sound=false;toast('当前环境不能播放节拍提示音')}
  }
  activateButtons()
 }
 $('aRate').onchange=e=>{a.rate=+e.target.value;a.stamp=performance.now();syncClip(true)}
 $('aSeek').oninput=e=>seek(+e.target.value)
 $('aLoop').onclick=()=>{const k=segment();loop((a.loop+1)%3,k);if(a.loop===1)toast('本拍循环 · '+texts(a.entry.counts[k])+' 到 '+texts(a.entry.counts[k+1]||a.entry.counts[a.group==='a'?k:0]))}
 $('aBack').onclick=()=>skip(-1);$('aAhead').onclick=()=>skip(1)
 $('checkLines').onclick=()=>{a.lines=!a.lines;activateButtons();redraw()}
 $('chartTurn').onclick=()=>{a.view=a.view==='side'?'front':'side';activateButtons();redraw()}
 $('fullPage4').onclick=source
 $('return4').onclick=()=>photoMode(false)
 $('aSource').onclick=source;$('read4').onclick=help
 $('aBig').onclick=wide
 $('aPower').onclick=e=>{let rect=$('aPower').getBoundingClientRect(),k=segment();seek(k+(e.detail?clamp((e.clientX-rect.left)/rect.width,0,1):.65),false,k)}
 $('aMicro').onclick=()=>{pause();$('aFrames').hidden=!$('aFrames').hidden;cssmode('aMicro',!$('aFrames').hidden);redraw()}
 $('microBack').onclick=()=>seek(Math.round(a.time*R-1)/R)
 $('microFwd').onclick=()=>seek(Math.round(a.time*R+1)/R)
 $('aMinus').onclick=()=>{a.zoom=clamp(a.zoom/1.174,.67,3.6);redraw()}
 $('aPlus').onclick=()=>{a.zoom=clamp(a.zoom*1.174,.67,3.6);redraw()}
 $('aReset').onclick=()=>setCam(a.view,a.lens)
 view.ondblclick=()=>setCam(a.view,a.lens)
 view.onpointerdown=e=>{
  if(a.same)return
  view.setPointerCapture(e.pointerId)
  a.drag={x:e.clientX,y:e.clientY,az:a.az,el:a.el,pan:[...a.pan],offset:e.shiftKey||e.button===1}
 }
 view.onpointermove=e=>{
  if(!a.drag)return
  const d=a.drag,x=e.clientX-d.x,y=e.clientY-d.y
  if(d.offset)a.pan=[d.pan[0]+x,d.pan[1]+y]
  else{a.az=d.az+x*.008;a.el=clamp(d.el-y*.006,-.65,a.view==='above'?.43:1.04)}
  redraw()
 }
 view.onpointerup=view.onpointercancel=view.onlostpointercapture=()=>a.drag=null
 view.onwheel=e=>{if(!e.ctrlKey&&!e.metaKey||a.same)return;e.preventDefault();a.zoom=clamp(a.zoom*Math.exp(-.002*e.deltaY),.66,4);redraw()}
 window.addEventListener('keydown',e=>{
  if(L.page!=='demo'||e.ctrlKey||e.metaKey||e.altKey||dialog.open||['SELECT','TEXTAREA','INPUT'].includes(e.target.tagName))return
  let fn=({Space:toggle,ArrowLeft:()=>$(e.shiftKey?'microBack':'aPrev').click(),ArrowRight:()=>$(e.shiftKey?'microFwd':'aNext').click(),ArrowDown:()=>skip(1),ArrowUp:()=>skip(-1),KeyR:()=>$('aReset').click(),KeyF:wide,Home:()=>seek(0,true),Escape:()=>a.same?photoMode(false):document.body.classList.contains('practiceWide')?wide():pause()})[e.code]
  if(fn){e.preventDefault();fn()}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&L.page==='demo')pause()})
 new ResizeObserver(()=>redraw()).observe(view)
 active('outfit','plain')
 return {a,bank,fromMatch,baseTime,showClip,go:goAcademy,redraw,leave,bodyAt,loadEntry,seek,pause,source,segment,start,setCam,photoMode}
})()
if(location.hash==='#hands')changePage('hands')
else if(location.hash==='#steps')changePage('feet')
else if(location.hash==='#full')window.match4.sync()
else {
 const k=decodeURIComponent(location.hash.slice(1))
 window.academy4.go(k==='icu'?'icu':'demo',k==='icu'?null:k)
}



loadMedia();window.studioStarted=true;
