varying vec3 vPos,vNormal,lit;
varying float lightReach;
uniform vec3 explorer;
uniform sampler2D tissue;
uniform float time;
uniform float scan;
float sat(float a){return clamp(a,0.,1.);}
float spec(vec3 n,vec3 v,vec3 l,float p) {
  return pow(sat(dot(n,normalize(l+v))),p);
}
void main(){
  vec3 p=vPos;
  vec3 n=normalize(vNormal);
  vec3 eye=cameraPosition-p;
  float dist=length(eye);
  vec3 v=eye/dist;
  vec3 w=n*n; w=w*w; w=w/(w.x+w.y+w.z);
  vec3 q=p*.079;
  vec3 a=texture2D(tissue,q.zy).rgb-.5;
  vec3 b=texture2D(tissue,q.xz).rgb-.5;
  vec3 c=texture2D(tissue,q.xy).rgb-.5;
  float blood=dot(vec3(a.b,b.b,c.b),w);
  vec3 grad=vec3(w.y*b.r+w.z*c.r,w.x*a.g+w.z*c.g,w.x*a.r+w.y*b.g);
  vec3 ns=normalize(n+grad*.41);
  vec3 nd=normalize(n+grad*.18);
  float face=sat(dot(v,nd));
  float rim=pow(1.-face,2.35);
  vec3 head=explorer-p;
  float h=length(head);
  vec3 l=head/max(.01,h);
  float diffuse=sat(.45+.55*dot(nd,l));
  float lamp=diffuse/(1.+.067*h*h);
  float ao=lit.x;
  float warm=lit.y*1.50;
  float cold=lit.z*1.37;
  float noise=1.+blood*.61;
  float r=warm*(.61+.85*ao)+lamp*.56+ao*.31;
  r*=1.+blood*.33;
  // A dark plum shadow rolls into vermilion and peach on backlit folds.
  vec3 under=vec3(.065,.012,.069)+ao*vec3(.12,.013,.031);
  vec3 rose=vec3(.88,.243,.263);
  vec3 glow=vec3(1.18,.675,.466);
  vec3 col=mix(under,rose,smoothstep(.05,1.16,r)*.95);
  col=mix(col,glow,smoothstep(.83,1.76,r));
  col*=vec3(1.+blood*.22,noise,noise);
  col+=cold*vec3(.13,.28,.335)*(.45+.7*ao)+lamp*vec3(.042,.099,.149);
  col+=rim*((.12+warm)*vec3(.6,.245,.159)+cold*vec3(.05,.48,.6))*(.3+ao);
  // Fine reflections of moist membranes. Two soft sources and headlamp.
  vec3 top=normalize(vec3(-.43*sign(p.x),.82,.37));
  vec3 sky=normalize(vec3(.29,.73,-.68));
  vec3 sun=normalize(l+vec3(.25,.72,.25));
  float s=spec(ns,v,sun,97.)*.43+spec(ns,v,sun,430.)*.53;
  s+=spec(nd,v,top,22.)*.095+spec(ns,v,top,145.)*.36+spec(ns,v,top,490.)*.68;
  s+=spec(ns,v,sky,220.)*.46+spec(nd,v,sky,28.)*.086;
  float wet=(.24+warm*.65+cold*.48+lamp*.98)*(.52+rim*1.65+ao*.73);
  col+=vec3(1.,.85,.77)*s*wet;
  float f=1.-exp(-max(dist-5.,0.)*.04);
  vec3 haze=mix(vec3(.56,.076,.158),vec3(.083,.149,.266),sat(cold*1.86+f*.67));
  col=mix(col,haze,f*.77);
  col+=vec3(.035,.17,.23)*smoothstep(14.,42.,dist);
  col+=vec3(.026,.138,.183)*cold;
  col*=vec3(1.04,1.,.98);
  col+=pow(sat(1.-abs(dot(v,ns))),3.)*vec3(.5,.19,.11)*(.27+warm+lamp);
  if(scan>0.){
    float band=(scan-h);
    col+=vec3(.24,.94,.89)*(.68*exp(-abs(band)*3.6)+.18*exp(-abs(band-.7)*.7));
  }
  // Fade the lining into the open void, including headlamp and scan light.
  float light=smoothstep(0.,1.,lightReach);
  gl_FragColor=vec4(col*light,1.);
}
