/* Le ciel est calculé, pas filmé : hauteur du soleil, nuages, pluie, neige et brume viennent des mesures. */
const F = `precision highp float;uniform vec2 R;uniform float T,H,X,N,P,S,B,O,W;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float b(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 ciel(float y){vec3 nh=vec3(.012,.025,.075),nb=vec3(.055,.085,.19),ah=vec3(.10,.17,.37),ab=vec3(.74,.36,.20),jh=vec3(.055,.30,.62),jb=vec3(.25,.52,.76);
 float a=smoothstep(-14.,-1.,H),j=smoothstep(-2.,14.,H);return mix(mix(mix(nb,nh,y),mix(ab,ah,smoothstep(0.,.62,y)),a),mix(jb,jh,smoothstep(0.,.9,y)),j);}
void main(){vec2 q=gl_FragCoord.xy/R,p=(gl_FragCoord.xy-vec2(.5*R.x,0.))/min(R.y,R.x*1.5);float jour=smoothstep(-6.,8.,H),k=N;vec3 c=ciel(q.y);
 float et=0.;if(jour<.6){vec2 g=gl_FragCoord.xy/3.2,i=floor(g);float e=h(i);et=step(.9965,e)*smoothstep(.55,.05,length(fract(g)-.5))*(.55+.45*sin(T*1.3+e*900.))*(1.-jour/.6);c+=et*(1.-k)*.9;}
 float ar=R.x/min(R.y,R.x*1.5);vec2 s=vec2(X*ar*.46,R.y/min(R.y,R.x*1.5)*(.97-.50*X*X));float ds=length(p-s);vec3 cs=mix(vec3(1.,.52,.24),vec3(1.,.93,.78),smoothstep(0.,22.,H));
 float vis=smoothstep(-5.,1.,H)*(1.-smoothstep(.25,.88,k));c+=cs*(exp(-ds*9.)*.62+exp(-ds*2.6)*.26)*vis;c=mix(c,vec3(1.,.97,.88),smoothstep(.042,.034,ds)*vis*smoothstep(-2.,1.,H));
 vec2 u=vec2(p.x*1.25+T*.006*(1.+W*4.),p.y*2.3);float d=b(u*1.5+b(u*2.1+T*.004)*.9),m=smoothstep(.80-k*.62,1.08-k*.50,d+.13*q.y);float rel=b(u*1.5+vec2(.10,.16));
 vec3 nu=mix(vec3(.045,.06,.115),mix(vec3(.46,.31,.32),vec3(.47,.56,.68),smoothstep(2.,16.,H)),jour);nu*=mix(1.16,.52,smoothstep(.22,.78,rel))*mix(1.,.72,max(P,O));m=max(m,smoothstep(.72,.98,k)*.94);c=mix(c,nu,m*mix(.80,.98,k));
 c=mix(c,mix(vec3(.10,.12,.17),vec3(.42,.47,.53),jour),B*(.62+.3*b(p*vec2(1.4,3.)+T*.02)));
 if(P>.01){for(int i=0;i<3;i++){float z=1.+float(i)*.7;vec2 r=p*vec2(34.,3.1)*z;r.x+=p.y*(3.+W*22.)*z;r.y+=T*(4.6+z);vec2 id=floor(r);float e=h(id+float(i)*17.);r.y+=e*7.;vec2 f=fract(vec2(r.x,r.y));c+=step(1.-.62*P,h(floor(r)+float(i)*3.1))*smoothstep(.16,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.5,f.y)*.15*(.55+.45*jour);}}
 if(S>.01){for(int i=0;i<5;i++){float z=3.2+float(i)*2.1;vec2 r=p*z+vec2(T*.05*(1.+W*3.)+float(i)*3.7,T*(.16+.035*float(i)));vec2 id=floor(r);float e=h(id+float(i)*9.);vec2 f=fract(r)-.5-vec2(sin(T*.7+e*40.)*.17,e*.5-.25);c+=step(1.-.8*S,h(id*1.7+4.))*smoothstep(.075,.02,length(f))*.62;}}
 if(O>.01){float e=floor(T*.45),g=h(vec2(e,3.));c+=step(.72,g)*exp(-fract(T*.45)*9.)*O*.22*vec3(.8,.85,1.);}
 float l=dot(pow(clamp(c,0.,1.),vec3(2.2)),vec3(.2126,.7152,.0722)),mx=mix(.168,1.,smoothstep(.10,.03,ds)*vis);if(l>mx)c*=pow(mx/l,1./2.2);
 c+=(h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
export function creerCiel(toile, bouge) {
  const g = toile.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!g) return null;
  const s = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); return o; }, pr = g.createProgram(); g.attachShader(pr, s(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); g.attachShader(pr, s(g.FRAGMENT_SHADER, F)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(pr, 'a'), 2, g.FLOAT, false, 0, 0);
  const U = Object.fromEntries([...'RTHXNPSBOW'].map((k) => [k, g.getUniformLocation(pr, k)])); let but = null, la = null, temps = 40, avant = 0, id = 0, perdu = false;
  const dessiner = () => { if (perdu || !la) return; for (const k of 'HXNPSBOW') g.uniform1f(U[k], la[k]); g.uniform1f(U.T, temps); g.uniform2f(U.R, toile.width, toile.height); g.drawArrays(g.TRIANGLES, 0, 3); toile.dataset.dessins = +(toile.dataset.dessins ?? 0) + 1; };
  const tour = (t) => { id = 0; const dt = Math.min((t - avant) / 1000, 0.06); if (t - avant < 30) { id = requestAnimationFrame(tour); return; } avant = t; if (bouge) temps += dt; let reste = 0; for (const k of Object.keys(la)) { const e = but[k] - la[k]; la[k] += e * Math.min(1, dt * 7); reste = Math.max(reste, Math.abs(e)); } dessiner(); if ((bouge || reste > 0.01) && !document.hidden) id = requestAnimationFrame(tour); };
  const lancer = () => { if (!id && la) id = requestAnimationFrame(tour); };
  const taille = () => { const e = Math.min(1, 1100 / Math.max(innerWidth, innerHeight)) * Math.min(devicePixelRatio, 1.25); toile.width = Math.round(innerWidth * e); toile.height = Math.round(innerHeight * e); g.viewport(0, 0, toile.width, toile.height); dessiner(); };
  addEventListener('resize', taille); document.addEventListener('visibilitychange', () => { if (!document.hidden) lancer(); }); toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdu = true; toile.hidden = true; }); taille();
  return { montrer(x) { but = x; if (!la) { la = { ...x }; dessiner(); } lancer(); }, animer(x) { bouge = x; lancer(); } };
}
/* Des mesures aux réglages du dessin. */
export const reglages = (sol, genre, nuages, mm, vent, vue) => ({ H: sol.haut, X: Math.max(-1, Math.min(1, (sol.azimut - 180) / 105)), N: genre === 'clair' ? Math.min(nuages / 100, 0.2) : Math.max(nuages / 100, { peu: 0.35 }[genre] ?? 0.85), P: { bruine: 0.35, pluie: Math.min(1, 0.55 + mm / 8), orage: 1 }[genre] ?? 0, S: genre === 'neige' ? 0.9 : 0, B: genre === 'brouillard' ? 1 : vue < 3000 ? 0.5 : 0, O: genre === 'orage' ? 1 : 0, W: Math.min(1, vent / 70) });
