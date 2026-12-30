// A single orthographic sun map covers the court. Only the static scene is baked.
const projectionGLSL=`
vec3 lightSpace(vec3 p){
 return vec3(dot(p,vec3(.6,0.,-.8))/32.,dot(p,vec3(-.64,.6,-.48))/32.,dot(p,vec3(-.48,-.8,-.36))/50.);
}`
const vertexGLSL=`#version 300 es
layout(location=0)in vec3 position;
layout(location=1)in vec3 normal;
layout(location=2)in vec4 paint;
layout(location=3)in mat3 pose;
layout(location=6)in vec3 offset;
layout(location=9)in vec4 joints;
layout(location=10)in vec4 weights;
uniform vec4 bones[189];
// The world and articulated bot parts have separate previous transforms.
layout(location=11)in mat3 oldPose;
layout(location=14)in vec3 oldOffset;
uniform mat3 oldAxes;
uniform vec3 oldEye;
uniform vec2 oldLens;
uniform vec3 exposure;
out vec3 oldClip;

uniform float bend;
uniform mat3 axes;
uniform vec3 eye;
uniform vec2 lens;
uniform int layer;
out vec3 P,N,localPoint;
out vec4 C;
${projectionGLSL}
void main(){
 localPoint=position;P=position;N=normal;C=paint;
 if(layer==4){
  if(paint.w>=20.){
   vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);
   for(int k=0;k<4;k++){
    int j=int(joints[k])*3;
    a+=weights[k]*bones[j];b+=weights[k]*bones[j+1];c+=weights[k]*bones[j+2];
   }
   mat3 rot=mat3(a.xyz,b.xyz,c.xyz);
   vec3 p=position,n=normal;
   // Enlarge the inner bore more than the outer shell through ADS.
   // Keep the base and adjacent parts at their physical size.
   if(paint.w==21. && joints.x==17. && bend>0. && p.y>.0513){
    vec2 axis=vec2(.00118,.0773);
    float rim=1.-smoothstep(.0126,.016,length(p.xy-axis));
    float f=1.+bend*(.36+.155*rim);
    p.xy=axis+(p.xy-axis)*f;
    p.y=max(p.y,.052);
    n.xy/=f;
   }
   P=pose*(p*rot+vec3(a.w,b.w,c.w))+offset;
   N=pose*(n*rot);
  }else{
   P=pose*position+offset;
   N=pose*normal;
  }
 }
 if(layer==3){
  P=pose*position+offset;
  vec3 scale2=vec3(dot(pose[0],pose[0]),dot(pose[1],pose[1]),dot(pose[2],pose[2]));
  N=pose*(normal/max(scale2,vec3(.00001)));
 }
 vec3 q=(P-eye)*axes;
 float n=(layer==2||layer==4)?.012:.04;
 gl_Position=layer==0?vec4(lightSpace(P),1.):vec4(q.xy*lens,-q.z*1.0004-2.0004*n,-q.z);
 bool sky=layer==1 && paint.a==4.;
 if(sky)gl_Position.z=gl_Position.w*.999999;
 oldClip=vec3(0.);
 if(exposure.z>0.){
  vec3 last=layer==3?oldPose*position+oldOffset:P;
  vec3 prev=(last-(sky?eye:oldEye))*oldAxes;
  oldClip=vec3(prev.xy*oldLens,-prev.z);
 }
}`
const fragmentGLSL=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
in vec3 P,N,localPoint;
in vec4 C;
layout(location=0)out vec4 color;
layout(location=1)out vec4 motion;
in vec3 oldClip;
uniform vec3 exposure;
uniform vec3 eye;
uniform int layer;
uniform float clock,flash;
uniform int theme;
uniform vec3 feet[10];
uniform vec4 palm;
uniform vec2 pressure;
uniform sampler2DShadow depthMap;

uniform int combatAccent;
uniform highp sampler2D gloveColor,gloveNormal,gloveORM;
uniform highp sampler2D mpTex,x4Tex,x4Detail,bfTex,sgTex,karTex,karDetail;
uniform highp sampler2D uzoTex,surfaceTex,logoTex;

${projectionGLSL}
float shade(vec3 p){
 vec3 s=lightSpace(p)*.5+.5;
 if(max(abs(s.x-.5),abs(s.y-.5))>.499)return 1.;
 s.z-=.00048;
 vec2 d=vec2(.52,-.52)/vec2(textureSize(depthMap,0));
 return .25*(texture(depthMap,s+vec3(d.xx,0))+texture(depthMap,s+vec3(d.xy,0))+texture(depthMap,s+vec3(d.yx,0))+texture(depthMap,s+vec3(d.yy,0)));
}
float hash(vec2 p){
 vec3 t=fract(p.xyx*vec3(.1031,.103,.0973));
 t+=dot(t,t.yzx+33.33);
 return fract((t.x+t.y)*t.z);
}
float noise(vec2 p){
 vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
 return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
}
// Depth falloff starts beyond the nearby fighting space. A low bank of
// sea mist drifts along the coastline, below the cable station in the hills.
vec3 landscapeAir(vec3 c, vec3 p){
 float d=length(p-eye);
 float path=max(d-7.,0.);
 bool hill=theme==2;
 vec3 tint=hill?vec3(.99,.802,.642):vec3(.714,.855,.922);
 float depth=path*(hill?.0158:.0175);
 float low=(1.-smoothstep(-2.,5.,p.y))*smoothstep(13.,38.,d);
 if(low>0.){
  float drift=noise(p.xz*.074+vec2(.019,.006)*clock);
  depth+=low*(.045+.162*drift);
  if(hill)tint=mix(tint,vec3(.712,.788,.863),smoothstep(.22,6.,-p.y));
 }
 float air=(1.-exp(-depth))*.87;
 return mix(c,tint,air);
}
// Reconstruct a tangent frame after skinning. Derivative normalization
// handles mirrored islands without another per-vertex stream on the hands.
vec3 mappedNormal(vec3 n,vec2 uv,vec2 slopes){
 vec3 a=dFdx(P),b=dFdy(P);
 vec2 du=dFdx(uv),dv=dFdy(uv);
 vec3 x=cross(b,n),y=cross(n,a);
 vec3 t=x*du.x+y*dv.x,bt=x*du.y+y*dv.y;
 float d=max(dot(t,t),dot(bt,bt));
 vec3 bump=(t*slopes.x+bt*slopes.y)*inversesqrt(max(d,1.e-19));
 return normalize(n*sqrt(max(.16,1.-dot(slopes,slopes)))+bump);
}
void main(){
 // Store signed shutter displacement in RG. B is logarithmic view depth.
 // Project after interpolation so large triangles retain perspective accuracy.
 motion=vec4(128./255.,128./255.,1.,0.);
 if(exposure.z>0. && oldClip.z>.01){
  vec2 delta=gl_FragCoord.xy-.5*(oldClip.xy/oldClip.z+1.)*exposure.xy;
  vec2 v=delta*exposure.z;
  v/=max(1.,length(v));
  motion=vec4((128.+127.*v)/255.,clamp((5.-log2(gl_FragCoord.w))/13.,0.,1.),1.);
 }
 if(abs(C.a-36.)<.5){
  vec2 uv=N.xy;
  if(dot(uv,uv)>1.06)discard;
  vec2 at=uv*vec2(1.,.81)+N.z;
  at.x+=.008*sin(clock*1.38+N.z+uv.y*4.);
  float tuft=noise(at*5.);
  float leaf=noise(at*vec2(29.,36.)+tuft);
  float t=dot(uv,uv)+.63*(.5-tuft)+.55*(.5-leaf);
  if(t>.666||leaf<.159)discard;
  if(layer==0){color=vec4(1.);return;}
  float sun=shade(P+vec3(0.,.03,0.));
  vec3 green=C.rgb*(.44+.33*tuft+.41*leaf+.146*uv.y+.194*sun);
  green+=vec3(.088,.072,.027)*smoothstep(.52,.89,leaf)*sun;
  color=vec4(landscapeAir(green,P),1.);return;
 }
 if(layer==0){color=vec4(1);return;}
 vec3 v=normalize(P-eye),sun=vec3(.48,.80,.36);
 vec3 base=C.rgb;
 int mat=int(C.a+.5);
 // A solid orange lens is baked into the MP7 atlas. Open its inner optic;
 // retain the original bezel and let the game reticle show through the glass.
 if(mat==21&&abs(localPoint.z)<.044&&length(localPoint.xy-vec2(.00118,.0773))<.01178)discard;
 if(mat==4){
  float h=clamp(v.y,0.,1.);
  vec3 sky=mix(vec3(.96,.958,.88),vec3(.20,.63,.92),1.-exp(-4.9*h));
  sky=mix(sky,vec3(.08,.34,.71),smoothstep(.32,1.,h));
  if(theme==1){
   sky=mix(vec3(.97,.87,.73),vec3(.25,.48,.65),1.-exp(-4.8*h));
   sky=mix(sky,vec3(.095,.245,.42),smoothstep(.32,1.,h));
  }
  if(theme!=1){
   bool evening=theme==2;
   vec3 low=evening?vec3(1.,.812,.637):vec3(.86,.933,.95);
   vec3 high=evening?vec3(.225,.436,.623):vec3(.085,.426,.736);
   sky=mix(low,high,1.-exp(-4.31*h));
   vec2 p=v.xz/max(.052,h)*vec2(1.09,1.77)+vec2(.004*clock,3.1);
   float drift=noise(p*.93);
   float body=noise(p+drift*.83)*.53+.24*noise(p*2.7)+.15*noise(p*5.7)+.08*noise(p*14.1);
   float density=smoothstep(.45,.718,body)*smoothstep(.035,.175,h);
   vec3 light=evening?vec3(1.,.851,.698):vec3(1.,.992,.941);
   sky=mix(sky,mix(vec3(.696,.776,.853),light,smoothstep(.423,.72,drift)),density*.93);
   vec3 toward=normalize(vec3(.52,evening?.23:.65,.79));
   float sunDot=max(0.,dot(toward,v));
   sky+=light*(.32*pow(sunDot,19.)+.38*pow(sunDot,260.)+.8*smoothstep(.99961,.99976,sunDot));
   // Extend the sea beyond the physical surface, up to its horizon.
   if(v.y<0.)sky=mix(low,evening?vec3(.40,.616,.722):vec3(.28,.602,.737),smoothstep(.0,.019,-v.y));
   color=vec4(sky,1.);return;
  }
  vec2 st=v.xz/max(.025,h)*vec2(1.35,3.)+vec2(clock*.007,5.);
  float cloud=noise(st)*.65+.24*noise(st*2.5)+.11*noise(st*5.);
  sky=mix(sky,vec3(1.,.995,.94),smoothstep(.55,.79,cloud)*.72*smoothstep(.04,.23,h));
  if(theme==1){
   float haze=noise(st*.55+cloud*.6);
   sky=mix(sky,vec3(1.,.92,.8),.39*smoothstep(.28,.75,haze)*smoothstep(.04,.21,h));
  }
  color=vec4(sky+vec3(.22,.16,.09)*pow(max(0.,dot(sun,v)),5.),1.); return;
 }
 if(mat==5){
  vec2 uv=P.xz*vec2(.48,3.8);
  float w=noise(uv+clock*.57)*noise(uv*.83-clock*.39);
  float haze=smoothstep(22.,150.,length(P-eye));
  vec3 water=mix(vec3(.026,.386,.466),vec3(.16,.46,.62),smoothstep(18.,46.,length(P.xz)));
  float glint=pow(max(0.,dot(normalize(vec3(.52,0.,.79)),v)),38.);
  water+=.13*w+smoothstep(.44,.73,w)*(.32+glint*.54)+vec3(.42,.27,.12)*glint;
  if(theme==0){
   float strand=length(P.xz*vec2(.87,1.))+noise(P.xz*.62)*1.38;
   float crest=fract(strand*.41+.166*clock+.14*w);
   float shoal=1.-smoothstep(23.,29.,strand);
   water+=vec3(.01,.182,.083)*shoal;
   water=mix(water,vec3(.83,.942,.912),shoal*smoothstep(.44,.78,crest)*smoothstep(.25,.55,w)*.82);
  }
  color=vec4(mix(water,theme==2?vec3(.482,.646,.739):vec3(.39,.652,.75),haze*.88),1.);return;
 }
 if(mat==39){
  vec2 u=vec2(N.x*1.5,N.y-.5);
  bool moon=length(u-vec2(.5,0.))<.25&&length(u-vec2(.5625,0.))>.20;
  vec2 a=u-vec2(.8625,0.);
  float t=mod(atan(a.y,a.x),1.256637)-.6283185;
  bool star=length(a)<.038627/max(.001,cos(abs(t)+.628318));
  vec3 cloth=moon||star?vec3(.966,.95,.9):base;
  color=vec4(cloth*(.85+.145*sin(6.7*N.x-2.42*clock+N.y*.28)),1.);
  return;
 }
 if(mat==3){color=vec4(base,1.);return;}
 vec3 n=normalize(N);
 float sunLevel=max(0.,dot(n,sun));
 float s=(layer==2||layer==4)?1.:shade(P+n*.018);
 float ao=1.;
 if(mat==1){
  vec2 uv=P.xz*(theme==1?.32:.66);
  vec2 edges=abs(fract(uv)-.5);
  vec2 width=max(fwidth(uv),vec2(.0001));
  float line=min(1.,min((.5-edges.x)/width.x,(.5-edges.y)/width.y));
  if(theme==1)base*=.987+.03*hash(floor(uv))-.14*(1.-line);
  for(int i=0;i<10;i++){
   if(feet[i].x>80.)break;
   vec2 delta=P.xz-feet[i].xz;
   ao*=1.-.51*max(0.,1.-dot(delta,delta)*2.1);
   delta-=vec2(-.5,-.38);
   ao*=1.-.26*max(0.,1.-dot(delta,delta)*1.65);
  }
 }
 if(layer==1&&mat!=1)ao*=.815+.185*smoothstep(0.,.68,P.y);
 if(pressure.y>0. && layer==1 && n.y>.8 && abs(P.y-pressure.x)<.02){
  vec2 delta=P.xz-palm.xy;
  float u=dot(delta,vec2(-palm.w,palm.z));
  float side=sign(u);
  float t=pressure.y-(side>0.?.045:0.);
  float load=smoothstep(.19,.28,t)*(1.-smoothstep(.46,.55,t));
  vec2 q=vec2((abs(u)-.211)/.102,(dot(delta,palm.zw)-.086-side*.021)/.157);
  ao*=1.-.65*load*(1.-smoothstep(.0,1.32,dot(q,q)));
 }
 // Dominant-plane texture coordinates in metres. Fade fine patterns with
 // screen footprint so they remain attached to the surface during movement.
 float wet=0.;
 if(layer==1&&theme==1){
  vec2 uv=abs(n.y)>.65?P.xz:vec2(abs(n.z)>.65?P.x:P.z,P.y);
  vec2 px=max(fwidth(uv),vec2(.0001));
  float grit=noise(uv*46.)-.5;
  float mottle=noise(.79*uv+noise(uv*3.8));
  float pores=grit*(1.-smoothstep(.012,.055,max(px.x,px.y)));
  float streak=noise(uv*vec2(8.,.74));
  base*=.88+.19*mottle+.089*pores;
  if(mat==1){
   // Scored concrete, painted exclusion zones, drains and paired rubber paths.
   vec2 edge=abs(uv);
   float lane=min(abs(edge.x-5.35),abs(edge.y-12.35));
   float stripe=1.-smoothstep(.044,.044+min(px.y,.038),lane);
   float drain=abs(edge.x-12.97);
   float wear=smoothstep(.13,.39,mottle+.54*pores);
   float tread=abs(abs(edge.x-1.68+.29*sin(.38*uv.y))-.794);
   float marks=(1.-smoothstep(.075,.174,tread))*(.44+noise(uv*vec2(68.,1.2))*.56);
   base*=.76+.217*mottle+.058*pores-.21*marks;
   vec2 seam=abs(fract(uv*.32+.5)-.5)/.32;
   base*=.72+.28*smoothstep(.0,.023+min(.09,px.y),min(seam.x,seam.y));
   if(drain<.193){
    base=vec3(.16,.19,.21)+.16*step(.14,drain)+.16*mix(1.-smoothstep(.2,.32,abs(fract(uv.y*12.)-.5)),.51,smoothstep(.024,.09,px.y));
   }
   vec2 border=vec2(23.,20.)-edge;
   float band=min(border.x,border.y);
   if(band<1.2){
    stripe=max(stripe,step(abs(band-1.11),.045));
    if(band<.92)base=mix(base,vec3(.21,.24,.24),.83*wear);
    if(band<.81&&band>.27)stripe=step(.465,fract((uv.x+uv.y)*1.35));
   }
   if(abs(edge.x-5.61)<.043&&fract(uv.y*.43)>.33)stripe=1.;
   base=mix(base,vec3(.99,.69,.21),stripe*wear*.93);
   ao*=.61+.39*smoothstep(.0,1.45,band);
   wet=.29*(1.-smoothstep(.18,.44,mottle));
  }else if(mat==0){
   vec2 seam=abs(fract(uv*vec2(.54,.97)+.5)-.5);
   float line=1.-smoothstep(.003,.013+min(.05,px.y),min(seam.x,seam.y));
   float bolt=length((seam-.086)*vec2(1.85,1.));
   base*=.86+.22*streak-.19*line+.094*pores-.34*(1.-smoothstep(.013,.026+min(.019,px.y),bolt));
  }else if(mat==9||mat==12){
   bool vert=mat==9;
   float freq=vert?4.4:10.5;
   float t=(vert?uv.x:uv.y)*freq,grad=freq*(vert?px.x:px.y);
   float fold=smoothstep(.19,.335,abs(fract(t)-.5));
   float rib=.75+.23*fold+.17*sin(t*6.283)*4.*fold*(1.-fold);
   base*=mix(rib,.86,smoothstep(.26,.75,grad))*(.93+.13*streak);
  }else if(mat==10){
   vec2 t=uv*vec2(1.12,2.48);
   vec2 mull=abs(fract(t)-.5);
   float pane=1.-smoothstep(.429,.489,max(mull.x,mull.y));
   vec3 glass=mix(vec3(.17,.256,.31),vec3(.64,.79,.84),smoothstep(.07,.47,reflect(v,n).y));
   base=mix(vec3(.105,.14,.16),glass*(.69+.36*hash(floor(t))),pane);
   if(hash(floor(t)+3.)>.89)base+=pane*vec3(.58,.39,.14);
  }else{
   base*=.91+.16*streak;
  }
  if(abs(n.y)<.6)ao*=.69+.31*smoothstep(.01,.46+.18*streak,P.y);
 }
 // All natural surfaces use world metres. Small details lose contrast as
 // their footprint falls below a pixel to avoid sparkle during a flick.
 if(layer==1&&theme!=1){
  vec2 uv=abs(n.y)>.67?P.xz:vec2(abs(n.x)>.72?P.z:P.x,P.y);
  vec2 px=max(vec2(.0001),fwidth(uv));
  float width=max(px.x,px.y);
  float grain=(noise(uv*52.)-.5)*(1.-smoothstep(.011,.042,width));
  float wear=noise(uv*1.8+.32*noise(uv*6.1));
  float pock=noise(uv*13.1);
  // Timber at the seaward parapet, a narrow basalt gutter inland.
  // Use the same collision and contact-darkened floor across all finishes.
  float verge=max(abs(P.x)-(theme==2?18.1:19.1),abs(P.z)-16.1);
  if(mat==1&&P.z>16.1){
   vec2 run=P.xz*vec2(.32,5.);
   run.x+=.34*mod(floor(run.y),3.);
   vec2 end=(.5-abs(fract(run)-.5))*vec2(3.125,.2);
   float joint=1.-smoothstep(.002,.009+width,min(end.x,end.y));
   float rings=noise(uv*vec2(1.7,48.)+wear*4.);
   float nail=1.-smoothstep(.008,.014+width,length(end-vec2(.048,.036)));
   base*=vec3(.864,.684,.547)*(.79+.18*hash(floor(run))+.23*rings+.16*grain);
   base*=1.-(.39*joint+.55*nail)*(1.-smoothstep(.016,.094,width));
  }else if(mat==30||mat==1||mat==31){
   bool rough=mat==30;
   bool summit=theme==2;
   vec2 grid=rough?vec2(2.53,4.83):mat==31?vec2(1.31,2.11):summit?vec2(1.36,2.71):vec2(1.13,1.89);
   vec2 t=uv*grid;
   t+=vec2(pock-.5,wear-.5)*(rough?.41:.043);
   t.x+=(rough?hash(vec2(floor(t.y),3.)):.5*mod(floor(t.y),2.));
   if(rough)t.x+=.11*sin(t.x*2.21+floor(t.y));
   vec2 edge=.5-abs(fract(t)-.5);
   float d=min(edge.x/grid.x,edge.y/grid.y);
   float seed=hash(floor(t));
   float joint=rough?.012+.022*seed:.004;
   float mortar=1.-smoothstep(joint*.37,joint+width*.75,d);
   float relief=smoothstep(.001,.028+width*.5,d);
   float chip=.5+grain*.65+.28*(pock-.5);
   float lightEdge=1.-step(.5,fract(t.y));
   if(rough){
    base*=.59+.54*seed+.32*(pock-.5)+grain*.29;
    base=mix(base,vec3(.76,.724,.644)*(.77+.32*chip),mortar*.87);
    base*=.77+.23*relief+(1.-relief)*lightEdge*.24;
   }else{
    base*=.865+.121*seed+.115*grain+.086*wear;
    base*=1.-mortar*.29+.094*(1.-relief)*lightEdge;
   }
   if(!summit){
    float damp=noise(uv*.61)+.22*chip-.42*smoothstep(.0,1.35,P.y);
    float moss=smoothstep(.78,1.07,damp+.23*mortar);
    base=mix(base,vec3(.27,.36,.121)*(.7+chip*.51),.82*moss);
    base*=.84+.25*wear;
    // A weathered stone rosette in the open forecourt. Use the underlying
    // mortar and contact shadows, so it stays flush with the paving.
    if(mat==1){
     vec2 q=uv-vec2(0.,7.86);
     float r=length(q);
     if(r<2.49){
      vec2 arm=abs(q);
      float diag=.707107*(arm.x+arm.y);
      float ray=max(max(arm.x,arm.y),diag);
      float lateral=min(min(arm.x,arm.y),.707107*abs(arm.x-arm.y));
      float spoke=1.-smoothstep(.41,.43+width,lateral+ray*.236);
      float band=1.-smoothstep(.11,.128+width,abs(r-2.16));
      float trim=1.-smoothstep(.022,.032+width,abs(abs(r-2.16)-.227));
      float inlay=max(band,max(spoke,trim));
      vec3 stone=mix(vec3(.36,.55,.526),vec3(.734,.543,.295),step(.48,seed)*band);
      base*=mix(vec3(1.),stone,inlay*(.51+.37*wear));
     }
    }
   }else if(mat==1){
    float lane=abs(abs(P.x)-7.7);
    if(lane<.23||abs(abs(P.z)-10.4)<.23)base*=vec3(.57,.62,.65);
    if(lane<.038)base=vec3(.83,.64,.33);
    // A narrow inlaid path leads up to the lift from the plaza.
    if(P.z>-3.7&&P.z<12.5){
     float span=abs(P.x+2.405);
     if(span<1.031)base*=vec3(.74,.798,.822);
     if(abs(span-.92)<.045)base*=vec3(1.36,1.16,.718);
    }
   }
   if(mat==1&&verge>-.64){
    vec2 edgeUV=abs(P.x)-(theme==2?18.1:19.1)>abs(P.z)-16.1?uv.yx:uv;
    if(verge<0.){
     vec2 st=edgeUV*vec2(3.8,6.25);
     st.x+=.5*mod(floor(st.y),2.);
     vec2 gap=.5-abs(fract(st)-.5);
     base*=vec3(.57,.643,.69)*(.86+.32*hash(floor(st)));
     base*=.72+.28*smoothstep(.003,.075+width*4.,min(gap.x,gap.y));
    }else base*=vec3(.91,.933,.94);
   }
  }else if(mat==32||mat==33){
   vec2 t=mat==32?uv:uv.yx;
   float seam=abs(fract(t.y*6.4)-.5);
   float wood=noise(t*vec2(2.,37.)+wear*2.5);
   base*=.8+wood*.24+grain*.16+.13*hash(vec2(8.,floor(t.y*6.4)));
   base*=1.-.28*smoothstep(.43,.49,seam)*(1.-smoothstep(.04,.1,width));
  }else if(mat==35){
   base*=.67+.46*wear+.22*pock+.25*grain;
   base*=mix(.51,1.,smoothstep(-2.4,-1.36,P.y));
   if(n.y>.4)base=mix(base,vec3(.27,.354,.16),smoothstep(.5,.94,wear+.21*grain)*.67);
  }else if(mat==37){
   vec2 pane=fract(vec2(uv.x*3.,uv.y*3.7));
   if(pane.x<.48&&pane.y>.24&&pane.y<.8)base*=.39;
  }else if(mat==38)base*=.93+.135*wear;
  else base*=.956+.088*wear+.12*grain;
  if(n.y<.6)ao*=.64+.36*smoothstep(.0,.59+.18*wear,P.y);
 }
 vec3 ambient=mix(vec3(.48,.47,.52),vec3(.685,.78,.94),n.y*.5+.5);
 vec3 lit=ao*base*(ambient+vec3(.55,.425,.264)*s*sunLevel);
 if(theme==1&&layer==1){
  vec3 hemi=mix(vec3(.32,.32,.33),vec3(.61,.74,.87),n.y*.5+.5);
  lit=base*ao*(hemi+vec3(.692,.499,.284)*sunLevel*s);
  if(mat==10)lit=mix(lit,base,.76);
  if(mat==1)lit=mix(lit,vec3(.67,.76,.79)*ao,wet*(.26+.74*pow(1.-abs(dot(n,v)),2.)));
 }
 if(theme!=1&&layer==1){
  vec3 fill=mix(vec3(.38,.361,.332),vec3(.69,.807,.982),n.y*.5+.5);
  vec3 key=theme==2?vec3(.864,.565,.291):vec3(.698,.547,.352);
  lit=base*ao*(fill*.913+key*s*sunLevel);
  if(mat==34){
   vec3 reflected=reflect(v,n);
   float y=reflected.y;
   float silhouette=.084*noise(reflected.xz*9.)+.16*noise(reflected.xz*3.);
   lit=mix(base*.61,vec3(.712,.823,.846),.086+.62*smoothstep(silhouette-.13,silhouette+.039,y));
   lit+=vec3(.19,.117,.041)*smoothstep(.31,.41,y)*noise(reflected.xz*9.);
   lit*=.90+.103*fract(P.y*1.6);
   lit+=vec3(.2,.142,.085)*pow(1.-abs(dot(n,v)),3.);
  }
  if(mat==38)lit=base*(.785+.16*sunLevel);
  if(mat==37)lit=base*(.726+.404*sunLevel);
 }
 if(layer==3){
  float rim=pow(1.-abs(dot(n,v)),3.);
  float spec=pow(max(0.,dot(reflect(v,n),sun)),22.);
  if(mat==8){
   lit=mix(vec3(.046,.076,.12),vec3(.17,.32,.42),smoothstep(-.1,.55,reflect(v,n).y));
   lit+=vec3(.36,.52,.60)*rim+.62*spec;
  }else if(mat!=3){
   lit*=.86+.14*smoothstep(.01,.5,P.y);
   lit+=vec3(.11,.17,.21)*rim+spec*.22;
   lit*=.96+.063*noise(vec2(P.x+P.z,P.y)*112.);
  }
 }
 if(mat>=20&&mat<=25){
  // Keep both optional texture reads inside the Karambit material.
  vec3 surface;
  float finish=.5;
  bool receiver=mat==22||mat==21||(mat==20&&C.x<.5)||(mat==25&&C.x<.666667)||mat==24;
  if(mat==22){
   vec3 detail=texture(x4Detail,C.xy,-.14).rgb;
   n=mappedNormal(n,C.xy,(detail.rg*2.-1.)*.78);
   finish=clamp(detail.b,.22,.95);
   surface=texture(x4Tex,C.xy,-.14).rgb;
   surface*=vec3(.82,.84,.86);
  }else if(mat==24){
   // Use the plain steel beside the engraving on both material layers.
   vec2 steel=C.xy;
   float blank=smoothstep(.573,.586,steel.x)*(1.-smoothstep(.665,.684,steel.x))
              *smoothstep(.721,.737,steel.y)*(1.-smoothstep(.831,.845,steel.y));
   vec2 plain=vec2(.69+.15*(steel.x-.63),steel.y);
   surface=mix(texture(karTex,steel,-.25).rgb,texture(karTex,plain,-.25).rgb,blank);
   vec3 detail=mix(texture(karDetail,steel).rgb,texture(karDetail,plain).rgb,blank);
   surface*=mix(1.,.63,smoothstep(.15,.72,surface.g));
   n=mappedNormal(n,C.xy,(detail.rg*2.-1.)*.78);
   finish=clamp(detail.b,.22,.88);
  }else{
   surface=mat==21?texture(mpTex,C.xy,-.22).rgb:mat==23?texture(bfTex,C.xy).rgb:mat==25?texture(sgTex,C.xy,-.22).rgb:texture(uzoTex,C.xy,-.22).rgb;
   if(receiver){
    vec2 tile=mat==21?2.*C.xy:mat==20?2.*C.xy+vec2(2.,0.):C.xy*vec2(1.5,1.)+vec2(1.);
    vec2 uv=tile/vec2(3.,2.);
    vec3 detail=texture(surfaceTex,uv).rgb;
    n=mappedNormal(n,tile,(detail.rg*2.-1.)*.74);
    finish=clamp(detail.b,.21,.91);
   }
  }
  vec3 r=reflect(v,n);
  float rim=pow(1.-min(1.,abs(dot(n,v))),3.);
  float key=max(0.,dot(n,normalize(vec3(-.42,.75,.48))));
  float highlight=pow(max(dot(r,normalize(vec3(-.58,.7,.41))),0.),receiver?mix(67.,14.,finish):30.);
  float metal=receiver?mix(.89,.36,finish):mat>20?.72:.12;
  if(mat==22)metal=mix(.78,.12,smoothstep(.33,.76,finish));
  float strip=1.-smoothstep(.01,.23,abs(dot(r,vec3(.48,.68,.44))-.21));
  lit=surface*(.81+.41*key+.15*n.y+.2*metal*strip);
  if(receiver){
   // Broad sky reflection over a darker horizon. Rougher paint scatters
   // the band while polished edges pick up a narrower cool highlight.
   float sky=smoothstep(-.08-.35*finish,.11+.63*finish,r.y);
   float gloss=1.-finish;
   lit+=surface*(.14*key-.082)+vec3(.062,.081,.107)*sky*gloss;
   lit+=vec3(.105,.115,.119)*gloss*gloss*max(0.,1.-abs(r.y-.38)*4.2);
  }
  lit+=vec3(.06,.075,.095)*metal*(.44+key);
  lit+=vec3(.91,.95,1.)*(.09*rim+metal*(.32*highlight+.096*strip+.07*rim));
  lit+=vec3(.67,.32,.15)*flash*max(0.,-P.z-.18);
 }
 if(mat==18){
  float grain=hash(floor((localPoint.xy+localPoint.z*vec2(.74,-.86))*3100.))-.5;
  float edge=pow(clamp(1.-abs(dot(n,v)),0.,1.),3.);
  lit+=vec3(.09,.103,.11)*edge+.024*grain+.21*pow(max(0.,dot(reflect(v,n),sun)),26.)*s;
 }
 if(mat==7){
  vec2 uv=C.xy;
  float w=uv.y;
  vec2 q=uv*vec2(6.,2.);
  float flow=noise(q+2.*noise(q*.9));
  float veins=noise(vec2(q.x*1.7,q.y*3.8)+flow*4.);
  float bright=smoothstep(.2,.85,flow*.52+veins*.48+.16*sin(q.x*1.72+q.y));
  vec3 ruby=mix(vec3(.30,.002,.045),vec3(1.,.043,.102),bright);
  vec3 tint=mix(ruby,vec3(1.,.12,.17),.54*(1.-smoothstep(0.,.33,w)));
  float glint=pow(max(0.,dot(reflect(v,n),normalize(vec3(.45,.72,.8)))),16.);
  float stripe=pow(max(0.,cos(uv.x*16.+w*2.8+dot(n,v)*4.)),12.);
  lit=tint*(.93+.26*abs(n.z)) + vec3(1.,.42,.42)*(.35*glint+.21*stripe);
  lit*=.82+.23*smoothstep(.12,.7,veins);
  if(C.z<.1)lit=vec3(.46,.017,.046)+.32*stripe;
  if(C.z>.92)lit=vec3(1.,.37,.32)+.46*stripe;
 }
 if(mat==13||mat==59||mat==58){
  // Tangent frame follows the deformed triangle. UV island handedness
  // can change between the fingers and across the mirrored vault hand.
  vec2 uv=C.xy;
  vec3 texel=texture(gloveColor,uv).rgb;
  float value=dot(texel,vec3(.30,.56,.14));
  vec3 material=texture(gloveORM,uv).rgb;
  if(mat==58){
   // Panel coverage is baked in the unused blue channel of the surface map.
   vec3 dye=combatAccent==0?vec3(.42,1.19,1.18):combatAccent==1?vec3(1.17,1.22,1.28):vec3(1.43,.31,.38);
   texel=mix(texel,dye*value,smoothstep(.08,.91,material.b));
  }
  if(mat==59){
   vec3 dye=combatAccent==0?vec3(.45,1.28,1.25):combatAccent==1?vec3(1.27,1.31,1.34):vec3(1.53,.46,.51);
   texel=mix(texel,dye*value,smoothstep(.035,.96,material.b));
  }
  vec2 slope=texture(gloveNormal,uv).rg*2.-1.;
  slope.y=-slope.y;
  if(mat==58)slope.x*=2.;
  if(mat==59)slope*=vec2(1.8,1.2);
  vec2 surface=material.rg;
  vec3 dp=dFdx(P),dq=dFdy(P);
  vec2 du=dFdx(uv),dv=dFdy(uv);
  vec3 xp=cross(dq,n),yp=cross(n,dp);
  vec3 t=xp*du.x+yp*dv.x,b=xp*du.y+yp*dv.y;
  float scale=inversesqrt(max(1.e-19,max(dot(t,t),dot(b,b))));
  vec3 face=normalize(n+.87*scale*(t*slope.x+b*slope.y));
  vec3 h=normalize(sun-v);
  float f=clamp(dot(-v,face),0.,1.),r=clamp(surface.y,.28,.98);
  float spec=pow(max(0.,dot(h,face)),mix(78.,6.,r*r));
  float occlusion=surface.x*C.z;
  float edge=pow(1.-f,3.);
  if(mat==59){
   // Broad skylight on the weave, tighter reflection on the molded guard.
   // Vertex cavity and the material mask modulate both lobes together.
   float fabric=smoothstep(.57,.85,r);
   float grazing=edge*(.6+.4*face.y);
   float wrap=max(0.,.14+.86*dot(face,sun));
   vec3 ambient=mix(vec3(.48,.44,.405),vec3(.91,.97,1.),.5+.5*face.y);
   lit=texel*(ambient+vec3(.54,.484,.42)*wrap);
   lit+=vec3(.94,.97,1.)*(grazing*mix(.16,.104,fabric)+
        spec*mix(.145,.046,fabric));
  }else{
   vec3 shadeColor=mix(vec3(.48,.51,.56),vec3(.87,.93,1.),.5+.5*face.y);
   vec3 keyLight=vec3(.55,.48,.40)*max(0.,dot(face,sun));
   lit=texel*(shadeColor+keyLight)+vec3(.25,.29,.33)*edge*(1.-.63*r);
   lit+=vec3(1.,.94,.85)*(.024+.40*(1.-r)*(1.-r))*spec;
  }
  lit=(lit+.012)*occlusion+vec3(.18,.064,.017)*flash*max(0.,-P.z-.19);
 }else if(mat==6||mat==11){
  vec3 q=localPoint;
  vec2 st=vec2(q.x+.41*q.z,q.y-.59*q.z);
  float edge=pow(clamp(1.-abs(dot(n,v)),0.,1.),3.);
  if(mat==11){
   vec2 weave=st*vec2(2810.,2880.);
   vec2 fade=1.-smoothstep(vec2(1.5),vec2(4.),fwidth(weave));
   float cloth=1.+.034*dot(fade,cos(weave))+.094*(noise(st*590.)-.5);
   float rib=cos(1720.*q.y)*(1.-smoothstep(.001,.004,fwidth(q.y)));
   lit=base*(.74+.255*dot(n,sun)+.11*n.y)*cloth+edge*.052;
   if(q.y<.081)lit*=1.+.043*rib;
   lit+=vec3(.025,.038,.061)*(1.-sunLevel);
  }else{
   lit=base*(.78+.27*dot(n,sun)+.12*noise(st*356.))+.067*edge;
  }
 }
 // Printed panels retain contrast in shadow and still receive distance haze.
 if(mat==40)lit=texture(logoTex,C.xy).rgb*(.81+.16*s);
 if(mat==41)lit=mix(lit,base,.58);
 if(mat==2){
  float edge=pow(max(0.,1.-abs(dot(n,v))),3.);
  lit+=vec3(.11,.15,.18)*edge+.35*pow(max(0.,dot(reflect(v,n),sun)),24.)*s;
 }
 if((layer==2||layer==4)&&mat!=6&&mat<9)lit+=vec3(1.,.46,.17)*flash*max(0.,-P.z-.24);
 float fog=(layer==2||layer==4)?0.:smoothstep(9.,123.,length(P-eye));
 if(theme==1&&layer==1){
  float air=1.-exp(-.016*max(0.,length(P-eye)-10.));
  lit=mix(lit,vec3(.79,.826,.84),air*.92);
 }else if(layer==1){
  lit=landscapeAir(lit,P);
 }else lit=mix(lit,vec3(.73,.867,.94),fog*.88);
 color=vec4(lit+(hash(gl_FragCoord.xy)-.5)*.014,1.);
}`
