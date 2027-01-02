// Halflicht: rendering, thema's, materialen, lucht en nabewerking
const V3 = THREE.Vector3, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt));
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi); let r = 0;
  for (let i = 0; i < 8; i++) { const a = i & 1, b = i >> 1 & 1, c = i >> 2; r += hash3(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); }
  return r * 2 - 1;
}

// ---------- thema's: dag, nacht en de schemer waarin ze samenkomen ----------
const THEMES = {
  day: { planet: 0xffffff, zee: 0x3fc4e4, top: 0x2f8fd8, mid: 0x9fd8ee, bot: 0xffe3ad, fog: 0xf6dcb8, sunCol: 0xfff0c0, light: 0xffe2b0, lightI: 3.3, hemiA: 0xbfe6ff, hemiB: 0xe8a070, hemiI: 2.1, rim: 0xffd28a,
    gA: 0x3f9a4a, gB: 0xd9ec6a, turf: 0x74b84a, rock: 0xd39a72, leaf: 0xff9db4, leaf2: 0xffc65c, trunk: 0x8a5a44, cloud: 0xfff6e6, seaA: 0xffc9a0, seaB: 0xfffaf0, stone: 0xf2dcc0, flower: 0xffffff, cap: 0xff6f59, sun: 1, moon: 0, star: 0, aurora: 0, glow: .25, mote: 0xfff3b8 },
  night: { planet: 0x8ea2f4, zee: 0x2f5fd0, top: 0x070b2e, mid: 0x1b3f86, bot: 0x4fb5c0, fog: 0x24508c, sunCol: 0xdfeaff, light: 0xc4dcff, lightI: 2.5, hemiA: 0x8fa8ff, hemiB: 0x5a4a9c, hemiI: 2.1, rim: 0x6fe9ff,
    gA: 0x1a6a62, gB: 0x6ff0b4, turf: 0x2c8a74, rock: 0x5b5fa8, leaf: 0x7a6cf0, leaf2: 0x35b9d6, trunk: 0x3c3563, cloud: 0x6f8fe0, seaA: 0x1b2f78, seaB: 0x6f9fe8, stone: 0x96a4dc, flower: 0x9df5ff, cap: 0x58f0e0, sun: 0, moon: 1, star: 1, aurora: 1, glow: 1.5, mote: 0xb8ffe6 },
  reef: { planet: 0xf4fffc, zee: 0x35c8d8, top: 0x1a86c4, mid: 0x46c8d8, bot: 0xc4f7dc, fog: 0x86e0dc, sunCol: 0xfff8d8, light: 0xfff3cf, lightI: 3.1, hemiA: 0xb4f4ff, hemiB: 0xf0b890, hemiI: 2.2, rim: 0xe4fff2,
    gA: 0x1f8f7a, gB: 0xa4f27a, turf: 0xe6cfa4, rock: 0xc98a8c, leaf: 0xff6488, leaf2: 0xffa03c, trunk: 0xd45a7c, cloud: 0xd8fcf6, seaA: 0x1d8fa8, seaB: 0x5cdccb, stone: 0xe8d6b4, flower: 0xffffff, cap: 0xff7f50, sun: .55, moon: 0, star: 0, aurora: 0, glow: .5, mote: 0xf0fff8 },
  abyss: { planet: 0x6f92ea, zee: 0x1f58b8, top: 0x02051a, mid: 0x08275a, bot: 0x12608a, fog: 0x0d3a68, sunCol: 0x9fe8ff, light: 0xa8dcff, lightI: 1.9, hemiA: 0x6a9cf0, hemiB: 0x7a38a0, hemiI: 1.9, rim: 0x5affe0,
    gA: 0x0f5a6a, gB: 0x3affc8, turf: 0x35609a, rock: 0x4a4aa0, leaf: 0xc650ff, leaf2: 0x2fe0c8, trunk: 0x5a389a, cloud: 0x2f5fae, seaA: 0x041238, seaB: 0x0f4a80, stone: 0x86a0e8, flower: 0x8dfff0, cap: 0xff5ac8, sun: 0, moon: 0, star: .5, aurora: .7, glow: 1.8, mote: 0x8affe8 },
  tide: { planet: 0xffe0e8, zee: 0x8a7ae0, top: 0x2a2a8a, mid: 0x9a5ac8, bot: 0xffb8a0, fog: 0xb088d0, sunCol: 0xffe0b8, light: 0xffd0b0, lightI: 2.9, hemiA: 0xc0b8ff, hemiB: 0xd080a8, hemiI: 2.2, rim: 0xffd0a8,
    gA: 0x3a8a90, gB: 0xc8ffa8, turf: 0xe8b8b0, rock: 0xb068a8, leaf: 0xff5a90, leaf2: 0xffb050, trunk: 0xa84a90, cloud: 0xffd0d8, seaA: 0x4a3a9a, seaB: 0xc07ac8, stone: 0xffe0d8, flower: 0xfff0d0, cap: 0xff7a90, sun: .7, moon: .8, star: .5, aurora: .5, glow: 1.4, mote: 0xffe8c0 },
  snow: { planet: 0xffffff, zee: 0x7fc4f0, top: 0x2f7fdc, mid: 0xa4d2fa, bot: 0xffe4e4, fog: 0xe4ecfa, sunCol: 0xfff4d8, light: 0xfff0dc, lightI: 2.9, hemiA: 0xb4d4ff, hemiB: 0xe8b8d0, hemiI: 1.6, rim: 0xf4faff,
    gA: 0x8fb8dc, gB: 0xffffff, turf: 0xe6f0fc, rock: 0x90a8d4, leaf: 0x2c9a84, leaf2: 0x4fb494, trunk: 0x8a5a4a, cloud: 0xffffff, seaA: 0xa8c8f0, seaB: 0xffffff, stone: 0xc8dcfa, flower: 0xff8fb0, cap: 0xf04860, sun: 1, moon: 0, star: 0, aurora: 0, glow: .3, mote: 0xffffff },
  polar: { planet: 0xa8acff, zee: 0x5058d0, top: 0x0a0530, mid: 0x30207a, bot: 0x9060d0, fog: 0x4a3a98, sunCol: 0xdfeaff, light: 0xc0d0ff, lightI: 2.3, hemiA: 0x8f98ff, hemiB: 0x40b8b0, hemiI: 1.7, rim: 0x7affd8,
    gA: 0x5a6ac8, gB: 0xd0ecff, turf: 0xb4c0f2, rock: 0x5648a8, leaf: 0x2a86a8, leaf2: 0x5a5ad8, trunk: 0x3c3070, cloud: 0x8080e0, seaA: 0x2a2078, seaB: 0x7a70d8, stone: 0xb8c6f6, flower: 0x9df5ff, cap: 0x58f0e0, sun: 0, moon: 1, star: 1, aurora: 1.9, glow: 1.6, mote: 0xd8f0ff },
  dawn: { planet: 0xffe8e8, zee: 0xc090e0, top: 0x4a4ab0, mid: 0xf08ab0, bot: 0xffd890, fog: 0xf0b0c0, sunCol: 0xffc890, light: 0xffd0a0, lightI: 3.0, hemiA: 0xd0c0ff, hemiB: 0xf090a0, hemiI: 2.0, rim: 0xffe0b0,
    gA: 0xb090c8, gB: 0xfff0e0, turf: 0xffe4e4, rock: 0xa880b8, leaf: 0x3a9a90, leaf2: 0xff9ab0, trunk: 0x7a4a60, cloud: 0xffe0d8, seaA: 0xc080c0, seaB: 0xffd8d0, stone: 0xffe0e0, flower: 0xffffff, cap: 0xff6a80, sun: .6, moon: 1, star: .5, aurora: 1.2, glow: 1.2, mote: 0xfff4e0 },
  noon: { planet: 0xfff6e0, zee: 0xf0b860, top: 0x2b7f9c, mid: 0x9fd2cc, bot: 0xffe0a8, fog: 0xdcd8b4, sunCol: 0xfff0b8, light: 0xffe8bc, lightI: 3.0, hemiA: 0xd8f0e8, hemiB: 0xb08060, hemiI: 1.9, rim: 0xffe9b8,
    gA: 0x6a8a48, gB: 0xdcd87c, turf: 0xb9a866, rock: 0x9c6a58, leaf: 0xd98a3a, leaf2: 0xc8643c, trunk: 0x7a4a32, cloud: 0xfff6e2, seaA: 0x8fbcb4, seaB: 0xfff2d8, stone: 0xe6d6b4, flower: 0xfff4d0, cap: 0xd8543c, sun: 1, moon: 0, star: 0, aurora: 0, glow: .4, mote: 0xffe8a0 },
  jade: { planet: 0x8ad8c8, zee: 0x1f7a70, top: 0x050c26, mid: 0x183a62, bot: 0x5a9aa4, fog: 0x254a68, sunCol: 0xd0fff0, light: 0xb8ffe8, lightI: 2.2, hemiA: 0x80c8e0, hemiB: 0x6a4a80, hemiI: 1.9, rim: 0x80ffd8,
    gA: 0x145a50, gB: 0x80f0b0, turf: 0x3c7474, rock: 0x46486e, leaf: 0xd0a040, leaf2: 0x52a8b4, trunk: 0x2c3c50, cloud: 0x4a86a0, seaA: 0x0a1a38, seaB: 0x2c5c80, stone: 0x8cb0bc, flower: 0xb0ffe0, cap: 0xffc050, sun: 0, moon: 1, star: 1, aurora: .8, glow: 1.6, mote: 0xb0ffd8 },
  gild: { planet: 0xffe8c8, zee: 0xc08860, top: 0x1f3a6a, mid: 0xb0708a, bot: 0xffcf80, fog: 0xd09a80, sunCol: 0xffe0a0, light: 0xffd090, lightI: 3.0, hemiA: 0xd0d8ff, hemiB: 0xc07060, hemiI: 2.1, rim: 0xffd890,
    gA: 0x8a7a50, gB: 0xffe8a0, turf: 0xc8a070, rock: 0x8a5a68, leaf: 0xffb040, leaf2: 0xe07060, trunk: 0x5a3c40, cloud: 0xffd8b0, seaA: 0x8a5070, seaB: 0xffc090, stone: 0xf8d8b0, flower: 0xfff0c0, cap: 0xff8050, sun: 1, moon: 1, star: .7, aurora: .5, glow: 1.2, mote: 0xffe0a0 },
  blossom: { planet: 0xfff0f8, zee: 0xf0a8d0, top: 0x6a9cf0, mid: 0xe0c8ff, bot: 0xffd0d8, fog: 0xf0d4ec, sunCol: 0xfff0e8, light: 0xffeee0, lightI: 2.9, hemiA: 0xe8e0ff, hemiB: 0xffb0b8, hemiI: 2.1, rim: 0xffffff,
    gA: 0xc090c8, gB: 0xffd8f0, turf: 0xe8d4f4, rock: 0xc090c0, leaf: 0xff8fb0, leaf2: 0xffc078, trunk: 0xfff0e8, cloud: 0xffffff, seaA: 0xf0b0d0, seaB: 0xffe8f4, stone: 0xfff0f8, flower: 0xffffff, cap: 0xff6a90, sun: 1, moon: 0, star: 0, aurora: 0, glow: .4, mote: 0xfff0ff },
  neon: { planet: 0x9a70e0, zee: 0x5020a0, top: 0x0a0420, mid: 0x34105e, bot: 0xd0308a, fog: 0x3c1a6a, sunCol: 0xf0d0ff, light: 0xd8b8ff, lightI: 2.1, hemiA: 0x8a7aff, hemiB: 0xd03a90, hemiI: 1.9, rim: 0x50f0ff,
    gA: 0x5a2aa0, gB: 0xff70e0, turf: 0x4a3088, rock: 0x3c2470, leaf: 0xff4fb0, leaf2: 0x35d8ff, trunk: 0x5a4ab0, cloud: 0x6a40b0, seaA: 0x200848, seaB: 0x8a2a90, stone: 0x8a78e0, flower: 0x80ffff, cap: 0x40f0e0, sun: 0, moon: 1, star: 1, aurora: .6, glow: 2, mote: 0xffa0f0 },
  prism: { planet: 0xffe0f8, zee: 0xa080e0, top: 0x3030a0, mid: 0xc060c0, bot: 0xffc0a0, fog: 0xc088d0, sunCol: 0xffe0d0, light: 0xffd8d0, lightI: 2.9, hemiA: 0xd8c8ff, hemiB: 0xff88b0, hemiI: 2.2, rim: 0xffe0ff,
    gA: 0x9050b0, gB: 0xffc0e8, turf: 0xc0a0e0, rock: 0x8a58a8, leaf: 0xff70a8, leaf2: 0x80d0ff, trunk: 0xc0a8e0, cloud: 0xffd0e8, seaA: 0x7040a8, seaB: 0xff9ac8, stone: 0xf0d8ff, flower: 0xffffff, cap: 0xff80a0, sun: 1, moon: 1, star: .7, aurora: .8, glow: 1.4, mote: 0xffd8ff },
  dusk: { planet: 0xffdcd8, zee: 0xb07ad0, top: 0x35247a, mid: 0xd4588e, bot: 0xffb469, fog: 0xd9789a, sunCol: 0xffd9a0, light: 0xffb98a, lightI: 3.1, hemiA: 0xc8b0ff, hemiB: 0xb070a0, hemiI: 2.2, rim: 0xffc08a,
    gA: 0x4a8f7c, gB: 0xffe29a, turf: 0x6fae86, rock: 0xa06a94, leaf: 0xff7da8, leaf2: 0xffb45c, trunk: 0x5f3f5c, cloud: 0xffc2b8, seaA: 0x7a4aa8, seaB: 0xffb3a8, stone: 0xf0c0c0, flower: 0xfff0d0, cap: 0xff8f6a, sun: 1, moon: 1, star: .7, aurora: .35, glow: 1.2, mote: 0xffe0a0 }
};
const WORLD = [null, { name: 'The Islands', d: 'day', n: 'night', u: 'dusk' }, { name: 'The Deep', d: 'reef', n: 'abyss', u: 'tide' }, { name: 'The Winter', d: 'snow', n: 'polar', u: 'dawn' }, { name: 'The Clockwork', d: 'noon', n: 'jade', u: 'gild' }, { name: 'The Mirror City', d: 'blossom', n: 'neon', u: 'prism' }, { name: 'The Seam', d: 'day', n: 'night', u: 'dusk' }];
const isNum = k => ['lightI', 'hemiI', 'sun', 'moon', 'star', 'aurora', 'glow'].includes(k);
for (const t of Object.values(THEMES)) for (const k in t) if (!isNum(k)) t[k] = new THREE.Color(t[k]);

const C = () => ({ value: new THREE.Color() });
const U = { uTime: { value: 0 }, uWater: { value: 0 }, uFall: { value: 0 }, uCam: { value: new THREE.Matrix4() }, uRim: C(), uGA: C(), uGB: C(), uP: { value: new V3(0, -99, 0) }, uQ: { value: new V3(0, -99, 0) }, uGlow: { value: 1 },
  uTop: C(), uMid: C(), uBot: C(), uSunCol: C(), uSun: { value: 1 }, uMoon: { value: 0 }, uStar: { value: 0 }, uAur: { value: 0 }, uSeaA: C(), uSeaB: C(), uFogC: C(), uMote: C(), uCloud: C(), uHid: { value: new THREE.Vector4(0, 0, 0, 0) }, uHidB: { value: new THREE.Vector4(0, 0, 0, 0) }, uHidC: { value: new THREE.Vector4(0, 0, 0, 0) }, uHidT: { value: 1e9 }, uKind: { value: 1 } };
// vrij zicht: alles wat boven de grond uitsteekt en tussen de camera, de spelers en het pad vooruit staat, lost op.
// uHid: speler op het scherm (x, y, straal, diepte). uHidB: punt vooruit (x, y), voethoogte, grens voor wat pal voor de lens hangt. uHidC: partner
const ZICHT0 = 'uniform vec4 uHid,uHidB,uHidC;uniform float uHidT;', ZICHT = `if(uHid.z>0.){float vz=vViewPosition.z;if(vz<uHid.w-.3||vz<uHidC.w-.3){float wy=(uCam*vec4(-vViewPosition,1.)).y;if(wy>uHidB.z){float a=1.;
  if(vz<uHid.w-.3){vec2 pa=gl_FragCoord.xy-uHid.xy,ba=uHidB.xy-uHid.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1.),0.,1.);a=length(pa-ba*h)/uHid.z;}
  if(vz<uHidC.w-.3)a=min(a,length(gl_FragCoord.xy-uHidC.xy)/uHidC.z);
  a=smoothstep(.76,1.,a);if(wy<uHidT)a=min(a,smoothstep(0.,.08,vz/uHid.w-uHidB.w));
  if(a<.995&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=a)discard;}}}`;
const themed = [];                       // [materiaal, sleutel, vermenigvuldiging, emissief]

const RIM = `vec3 vd=normalize(vViewPosition);float rm=pow(clamp(1.-dot(normal,vd),0.,1.),3.);outgoingLight+=uRim*rm*RIMK;if(uWater>0.){vec3 wq=(uCam*vec4(-vViewPosition,1.)).xyz;vec2 q=wq.xz*.55+wq.y*.2;float tt=uTime*.9;for(int i=0;i<3;i++)q+=vec2(sin(q.y*1.7+tt),cos(q.x*1.5-tt*1.1))*.55;float ca=pow(max(0.,1.-abs(sin(q.x)*.5+sin(q.y)*.5)),7.);outgoingLight+=diffuseColor.rgb*uRim*ca*uWater;}`;
// vloeren en blokken: elke wereld zijn eigen steen, met voegen, slijtage en een lichte rand
const VLOER = `varying vec3 vSl,vSp,vSn;uniform float uKind;
float sh2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float sn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh2(i),sh2(i+vec2(1,0)),f.x),mix(sh2(i+vec2(0,1)),sh2(i+vec2(1,1)),f.x),f.y);}
vec3 vloer(vec3 c){vec3 p=vSp,h=vSl;vec2 q=p.xz+h.xz*3.1;if(vSn.y<.6){float d=clamp(-p.y/1.1,0.,1.);float s=sn2(vec2((p.x+p.z)*1.4,p.y*5.5));c*=mix(1.02,.66,d)*(.9+.2*s);return c;}
 float e=min(h.x-abs(p.x),h.z-abs(p.z)),v=sn2(q*1.7)*.6+sn2(q*6.)*.4,k=.9+.17*v;
 if(uKind<1.5||uKind>5.5){vec2 g=q/1.25;g.x+=mod(floor(g.y),2.)*.5;vec2 f=abs(fract(g)-.5);float m=max(f.x,f.y);k*=mix(.8,1.,smoothstep(.49,.455,m))*(.94+.12*sh2(floor(g)+7.));c=mix(c,c*vec3(.62,.95,.55),.5*smoothstep(.55,.8,sn2(q*.9+4.))*smoothstep(1.,.1,e));}
 else if(uKind<2.5){k*=.95+.06*sin(q.y*8.+sin(q.x*1.5)*1.4+v*5.);vec2 g=floor(q*1.1),f=fract(q*1.1)-.5-(vec2(sh2(g),sh2(g+3.))-.5)*.5;float a=atan(f.y,f.x),r=length(f);k*=1.+step(.72,sh2(g+9.))*smoothstep(.1,.08,r)*(.16+.1*sin(a*9.));}
 else if(uKind<3.5){float r1=abs(sn2(q*.8)-.5);k*=mix(.84,1.,smoothstep(.0,.022,r1));k*=.97+.05*sn2(q*vec2(.6,5.));c=mix(c,vec3(1.)*max(c.r,max(c.g,c.b)),.55*smoothstep(.42+.25*sn2(q*2.),.1,e));}
 else if(uKind<4.5){vec2 g=q/1.9,f=abs(fract(g)-.5);float m=max(f.x,f.y);k*=mix(.74,1.,smoothstep(.497,.475,m));float rv=length(f-.415);k*=1.+.35*smoothstep(.034,.02,rv)-.3*smoothstep(.05,.036,rv)*smoothstep(.03,.038,rv);k*=.96+.07*sn2(q*vec2(22.,1.3));}
 else{vec2 g=q/.72;g.x+=mod(floor(g.y),2.)*.5;vec2 f=abs(fract(g)-.5);k*=mix(.86,1.,smoothstep(.49,.44,max(f.x,f.y)))*(.95+.1*sh2(floor(g)));}
 k*=mix(1.2,1.,smoothstep(.05,.13,e));k*=mix(.84,1.,smoothstep(.0,.028,abs(e-.22)));return c*k;}
`;
function lam(key, o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: !!o.vc, flatShading: !!o.flat, transparent: !!o.alpha, opacity: o.alpha || 1, side: o.side || THREE.FrontSide });
  if (typeof key === 'string') themed.push([m, key, o.em || 0]); else { m.color.set(key); if (o.em) { m.emissive.set(key).multiplyScalar(o.em); } }
  const kind = o.wind || '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform float uTime;uniform vec3 uP,uQ;varying float vH;\n' + s.vertexShader;
    let w = '';
    if (kind === 'tree') w = `vec3 ip=vec3(0.);
      #ifdef USE_INSTANCING
      ip=instanceMatrix[3].xyz;
      #endif
      float hh=max(0.,position.y-1.);transformed.x+=sin(uTime*1.3+ip.x+position.y*.7)*.045*hh;transformed.z+=cos(uTime*1.1+ip.z+position.x)*.03*hh;`;
    if (kind === 'grass') w = `vH=position.y;vec3 ip=instanceMatrix[3].xyz;vec3 wp=(modelMatrix*vec4(ip,1.)).xyz;float b=position.y*position.y;
      float g=sin(uTime*1.7+wp.x*.35+wp.z*.5)+.5*sin(uTime*3.1+wp.x*1.1);
      vec3 off=vec3(g*.13,0.,cos(uTime*1.3+wp.z*.4)*.08);
      vec3 d1=wp-uP;float k1=(1.-smoothstep(.2,1.25,length(d1.xz)))*step(abs(d1.y),1.6);off+=vec3(normalize(d1.xz+.001).x,-.55,normalize(d1.xz+.001).y)*k1*.8;
      vec3 d2=wp-uQ;float k2=(1.-smoothstep(.2,1.25,length(d2.xz)))*step(abs(d2.y),1.6);off+=vec3(normalize(d2.xz+.001).x,-.55,normalize(d2.xz+.001).y)*k2*.8;
      mat3 gI=mat3(instanceMatrix);transformed+=(off*b)*gI/dot(gI[0],gI[0]);`;
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + w);
    if (!kind && !o.alpha) { s.vertexShader = 'attribute vec3 aSl;varying vec3 vSl,vSp,vSn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSl=aSl;vSp=position;vSn=normal;'); s.fragmentShader = VLOER + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vSl.x>.3)diffuseColor.rgb=vloer(diffuseColor.rgb);'); }
    if (o.licht) { Object.assign(s.uniforms, o.licht); s.vertexShader = 'varying vec3 vWd;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wd=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wd=instanceMatrix*wd;
      #endif
      vWd=(modelMatrix*wd).xyz;`); s.fragmentShader = 'varying vec3 vWd;uniform float uDo;uniform vec3 uP,uL;\n' + s.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
      float zi=max(1.-smoothstep(2.5,4.7,distance(vWd.xz,uP.xz)),1.-smoothstep(1.7,3.6,distance(vWd.xz,uL.xz)));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.004,.007,.022),(1.-zi)*uDo);`); }
    if (kind === 'grass') s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
    const zicht = !o.vast && kind !== 'grass' && !m.userData.vrij; if (zicht) s.fragmentShader = ZICHT0 + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + ZICHT);
    if (o.ev) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb;');
    s.fragmentShader = 'uniform vec3 uRim,uGA,uGB;uniform float uWater,uTime;uniform mat4 uCam;varying float vH;\n' + s.fragmentShader.replace('#include <opaque_fragment>', RIM.replace('RIMK', kind === 'grass' ? '0.' : (o.rim ?? .55).toFixed(2)) + '\n#include <opaque_fragment>');
    if (kind === 'grass') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(uGA,uGB,smoothstep(0.,1.05,vH));').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  };
  m.customProgramCacheKey = () => kind + (o.rim ?? .55) + (o.ev ? 'e' : '') + (o.licht ? 'l' : '') + (o.vast ? 'g' : '') + (m.userData.vrij ? 'v' : '') + (o.alpha ? 'a' : '');
  return m;
}
const glowMat = (c, k = 2, o = {}) => { const m = new THREE.MeshBasicMaterial({ transparent: !!o.alpha, opacity: o.alpha || 1, depthWrite: !o.alpha, side: o.side || THREE.FrontSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }); m.color.set(c).multiplyScalar(k);
  m.onBeforeCompile = s => { if (m.userData.vrij) return; Object.assign(s.uniforms, { uHid: U.uHid, uHidB: U.uHidB, uHidC: U.uHidC, uHidT: U.uHidT, uCam: U.uCam }); s.vertexShader = 'varying vec3 vViewPosition;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvViewPosition=-mvPosition.xyz;'); s.fragmentShader = ZICHT0 + 'uniform mat4 uCam;varying vec3 vViewPosition;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + ZICHT); }; m.customProgramCacheKey = () => 'gl' + (m.userData.vrij ? 'v' : ''); return m; };

const MAT = {
  turf: lam('turf', { vc: 1, rim: .15, vast: 1 }), rock: lam('rock', { vc: 1, flat: 1, rim: .5, vast: 1 }), top: lam('turf', { vc: 1, rim: .15 }), leaf: lam('leaf', { vc: 1, wind: 'tree', rim: .7 }), leaf2: lam('leaf2', { vc: 1, wind: 'tree', rim: .7 }),
  trunk: lam('trunk', { rim: .4, hid: 1 }), cloud: lam('cloud', { rim: .4, em: .35, vast: 1 }), stone: lam('stone', { rim: .35 }), grass: lam(0xffffff, { wind: 'grass', side: THREE.DoubleSide }),
  flower: lam('flower', { em: .5, side: THREE.DoubleSide }), cap: lam('cap', { em: -1, rim: .6, hid: 1 }), stem: lam(0xfff1dd, { rim: .3, hid: 1 }),
  sand: lam('turf', { rim: .2 }), ice: lam('stone', { rim: .9, em: .12 }), shade: lam('rock', { rim: .5 }),
  gold: glowMat(0xffb02e, 2.2), silver: glowMat(0x6fdcff, 2.2), goud: lam(0xe9a63a, { em: .14, rim: 1.1, hid: 1 }), zilver: lam(0xa9c6de, { em: .1, rim: 1.1, hid: 1 }), muur: lam(0xa8683c, { em: .08, rim: .8, hid: 1 })
};

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, 34, 150);
const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 2);
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 });
const LDIR = new V3(.55, 1, -.32).normalize(), SKYDIR = new V3(.16, .3, -1).normalize();
scene.add(sun, sun.target, hemi);

const tmpT = {};
function mixTheme(a, b, k) { if (k <= 0) return THEMES[a]; if (k >= 1) return THEMES[b]; const A = THEMES[a], B = THEMES[b]; for (const q in A) { if (isNum(q)) tmpT[q] = lerp(A[q], B[q], k); else (tmpT[q] ||= new THREE.Color()).copy(A[q]).lerp(B[q], k); } return tmpT; }
function applyTheme(t) {
  U.uRim.value.copy(t.rim); U.uGA.value.copy(t.gA); U.uGB.value.copy(t.gB); U.uTop.value.copy(t.top); U.uMid.value.copy(t.mid); U.uBot.value.copy(t.bot); U.uSunCol.value.copy(t.sunCol);
  U.uSun.value = t.sun; U.uMoon.value = t.moon; U.uStar.value = t.star; U.uAur.value = t.aurora; U.uSeaA.value.copy(t.seaA); U.uSeaB.value.copy(t.seaB); U.uFogC.value.copy(t.fog); U.uMote.value.copy(t.mote); U.uGlow.value = t.glow;
  scene.fog.color.copy(t.fog); sun.color.copy(t.light); sun.intensity = t.lightI; hemi.color.copy(t.hemiA); hemi.groundColor.copy(t.hemiB); hemi.intensity = t.hemiI;
  for (const [m, k, em] of themed) { m.color.copy(t[k]); if (em) m.emissive.copy(t[k]).multiplyScalar(em < 0 ? t.glow * .8 : em); }
}

// ---------- lucht ----------
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*n2(p);p=p*2.03+7.1;a*=.5;}return r;}`;
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, uDir: { value: SKYDIR } },
  vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vD;uniform vec3 uTop,uMid,uBot,uSunCol,uDir;uniform float uTime,uSun,uMoon,uStar,uAur;${NOISE}
  void main(){vec3 d=normalize(vD);float h=d.y;vec3 c=mix(uBot,uMid,smoothstep(-.04,.2,h));c=mix(c,uTop,smoothstep(.14,.75,h));
   vec3 sd=normalize(uDir+vec3(-.2,-.05,0.)*uMoon*uSun);float s=dot(d,sd);
   c+=uSunCol*uSun*(smoothstep(.9962,.9975,s)*2.2+pow(max(s,0.),60.)*.55+pow(max(s,0.),7.)*.28);
   vec3 md=normalize(uDir+vec3(.03,.14,0.)*uSun);float m=dot(d,md);float disc=smoothstep(.9945,.9953,m);
   vec2 mp=(d.xy-md.xy)*22.;float cr=smoothstep(.35,.7,fbm(mp*1.7+3.));
   c=mix(c,vec3(.86,.92,1.)*(1.02-cr*.34),disc*uMoon);c+=vec3(.45,.65,1.)*uMoon*(pow(max(m,0.),70.)*.38*(1.-disc)+pow(max(m,0.),9.)*.2);
   vec2 sp=vec2(atan(d.x,-d.z)*34.,h*46.);vec2 id=floor(sp);float r=h2(id);vec2 o=vec2(h2(id+3.),h2(id+9.))*.7+.15;
   float st=smoothstep(.10*(.4+r),0.,length(fract(sp)-o))*step(.72,r)*(.55+.45*sin(uTime*2.+r*60.));c+=st*uStar*smoothstep(.05,.4,h)*(1.-disc)*1.6;
   float x=atan(d.x,max(abs(d.z),.001));float a=fbm(vec2(x*2.4+uTime*.03,uTime*.05));float band=smoothstep(.0,.12,h-.2-a*.28)*smoothstep(.55,.05,h-.2-a*.28);
   float ray=.45+.55*n2(vec2(x*26.+uTime*.35,uTime*.2));c+=mix(vec3(.1,.95,.65),vec3(.55,.3,1.),smoothstep(.25,.7,h))*band*ray*uAur*.5;
   float cl=fbm(vec2(x*2.6+uTime*.006,h*9.-uTime*.004));cl=smoothstep(.5,.85,cl)*smoothstep(.02,.18,h)*smoothstep(.75,.3,h);c=mix(c,mix(uBot,vec3(1.),.45),cl*.5*(1.-uStar*.75));
   gl_FragColor=vec4(c,1.);}` }));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

// ---------- wolkenzee ----------
const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, uniforms: U,
  vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vW;uniform float uTime;uniform vec3 uSeaA,uSeaB,uFogC,uBot;${NOISE}
  void main(){vec2 p=vW.xz*.035;float t=uTime*.03;float a=fbm(p+t);float b=fbm(p*1.9-t*.7+a*1.6);float e=fbm(p*1.9-t*.7+a*1.6+vec2(.12,-.16));
   vec3 c=mix(uSeaA,uSeaB,smoothstep(.25,.72,b));c+=(b-e)*1.1*uSeaB;float d=length(vW.xz-cameraPosition.xz);c=mix(c,uBot,smoothstep(40.,190.,d));gl_FragColor=vec4(c,1.-smoothstep(120.,330.,d));}` }));
sea.position.y = -20; sea.renderOrder = -5; scene.add(sea);

// ---------- zwevende deeltjes in de lucht ----------
const MOTES = 260, mg = new THREE.BufferGeometry(); { const p = new Float32Array(MOTES * 3); const r = rng(5); for (let i = 0; i < MOTES * 3; i++) p[i] = r(); mg.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uC: { value: new V3() }, uPx: { value: 1 } },
  vertexShader: `uniform float uTime,uPx,uStar,uFall;uniform vec3 uC;varying float vA;void main(){vec3 b=vec3(34.,16.,34.);vec3 q=position*b+vec3(sin(uTime*.4+position.y*40.),uTime*mix(-.35,.25,uStar)-uTime*uFall+sin(uTime*.6+position.x*30.),cos(uTime*.3+position.x*50.));
   vec3 w=uC+mod(q-uC,b)-b*.5;vA=uFall>.5?.9:mix(.55,.5+.5*sin(uTime*2.2+position.z*90.),uStar);vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;vA*=smoothstep(1.5,4.5,-v.z);gl_PointSize=min(uPx*(26.+30.*position.x)/max(.5,-v.z),uPx*22.);}`,
  fragmentShader: `uniform vec3 uMote;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(uMote*(a*a*1.5+smoothstep(.16,.05,d)),a*vA);}` }));
motes.frustumCulled = false; scene.add(motes);

// ---------- vonkjes en explosies ----------
const FX = (() => {
  const N = 900, P = new Float32Array(N * 3), K = new Float32Array(N * 3), S = new Float32Array(N), D = []; let n = 0;
  for (let i = 0; i < N; i++) D.push({ l: 0 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('kleur', new THREE.BufferAttribute(K, 3)); g.setAttribute('maat', new THREE.BufferAttribute(S, 1));
  const uPx = { value: 1 };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx },
    vertexShader: `attribute vec3 kleur;attribute float maat;uniform float uPx;varying vec3 vK;void main(){vK=kleur;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;vK*=smoothstep(.4,2.2,-v.z);gl_PointSize=min(maat*uPx*460./max(.5,-v.z),uPx*110.);}`,
    fragmentShader: `varying vec3 vK;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(vK*(a+smoothstep(.22,.05,d)*1.4),a);}` }));
  pts.frustumCulled = false; scene.add(pts);
  const col = new THREE.Color();
  return { uPx,
    emit(x, y, z, vx, vy, vz, c, size = .2, life = .8, grav = 0) { const d = D[n]; n = (n + 1) % N; col.set(c); Object.assign(d, { x, y, z, vx, vy, vz, s: size, l: life, m: life, g: grav, r: col.r, gg: col.g, b: col.b }); },
    burst(x, y, z, c, num = 24, sp = 5, size = .28, life = .9, grav = 6) { for (let i = 0; i < num; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), v = sp * (.35 + Math.random() * .65); this.emit(x, y, z, Math.cos(a) * q * v, u * v + sp * .35, Math.sin(a) * q * v, Array.isArray(c) ? c[i % c.length] : c, size * (.5 + Math.random()), life * (.5 + Math.random() * .7), grav); } },
    update(dt) { for (let i = 0; i < N; i++) { const d = D[i]; if (d.l > 0) { d.l -= dt; d.vy -= d.g * dt; const f = Math.exp(-1.6 * dt); d.vx *= f; d.vz *= f; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const k = clamp(d.l / d.m); P[i * 3] = d.x; P[i * 3 + 1] = d.y; P[i * 3 + 2] = d.z; K[i * 3] = d.r * k; K[i * 3 + 1] = d.gg * k; K[i * 3 + 2] = d.b * k; S[i] = d.s * (.3 + .7 * k); } else S[i] = 0; } for (const a in g.attributes) g.attributes[a].needsUpdate = true; } };
})();

// ---------- renderer en nabewerking ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const camera = new THREE.PerspectiveCamera(60, 1, .1, 900);
// beeldtrappen: van mooi naar licht. Het spel kiest zelf de hoogste trap die op deze telefoon soepel loopt
const TRAP = [[1, 4, 1536, 1], [.86, 4, 1536, 1], [.78, 2, 1024, 2], [.68, 2, 1024, 2], [.58, 2, 768, 2], [.5, 0, 768, 3]], Trap = { i: 1, get q() { return TRAP[this.i][0]; }, get ms() { return TRAP[this.i][1]; }, get sk() { return TRAP[this.i][3]; },
  zet(i) { this.i = Math.max(0, Math.min(TRAP.length - 1, i | 0)); const s = TRAP[this.i][2], S = sun.shadow; if (S.mapSize.x !== s) { S.mapSize.set(s, s); S.map?.dispose(); S.map = null; } } };
const Post = (() => {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const sm = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v;float hl(float x){return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u?0.:clamp(x,0.,12.);}vec3 heel(vec3 c){return vec3(hl(c.r),hl(c.g),hl(c.b));}' + f, depthTest: false, depthWrite: false });
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  let A, B, M, dn = [], W = 1, H = 1, sc_ = 0;
  const mix = sm({ a: { value: null }, b: { value: null }, mode: { value: 0 }, k: { value: .5 }, t: U.uTime, asp: { value: 1 }, sl: { value: 1 } }, `uniform sampler2D a,b;uniform float mode,k,t,asp,sl;void main(){float m,e;if(mode<1.5){float q=v.x-(k+sl*((v.y-.5)*-.16+sin(v.y*7.+t*.9)*.012+sin(v.y*19.-t*1.7)*.004));m=smoothstep(-.002,.002,q);e=exp(-abs(q)*90.);}else{vec2 p=(v-.5)*vec2(asp,1.);float q=k+sin(atan(p.y,p.x)*7.+t*2.)*.012-length(p);m=smoothstep(-.003,.003,q);e=exp(-abs(q)*60.);}
    gl_FragColor=vec4(mix(heel(texture2D(a,v).rgb),heel(texture2D(b,v).rgb),m)+vec3(1.6,1.25,1.1)*e,1.);}`);
  const down = sm({ s: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, `uniform sampler2D s;uniform vec2 px;uniform float th;void main(){vec3 c=heel(texture2D(s,v+px*vec2(-1,-1)).rgb)+heel(texture2D(s,v+px*vec2(1,-1)).rgb)+heel(texture2D(s,v+px*vec2(-1,1)).rgb)+heel(texture2D(s,v+px).rgb);c*=.25;c=min(c,vec3(8.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.7,l);}gl_FragColor=vec4(c,1.);}`);
  const up = sm({ s: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D s;uniform vec2 px;void main(){vec3 c=texture2D(s,v).rgb*4.;c+=(texture2D(s,v+px*vec2(1,0)).rgb+texture2D(s,v-px*vec2(1,0)).rgb+texture2D(s,v+px*vec2(0,1)).rgb+texture2D(s,v-px*vec2(0,1)).rgb)*2.;c+=texture2D(s,v+px).rgb+texture2D(s,v-px).rgb+texture2D(s,v+px*vec2(1,-1)).rgb+texture2D(s,v+px*vec2(-1,1)).rgb;gl_FragColor=vec4(c/16.,1.);}`);
  up.blending = THREE.AdditiveBlending; up.transparent = true;
  const fin = sm({ s: { value: null }, b: { value: null }, t: U.uTime, fl: { value: 0 }, iris: { value: 2 }, asp: { value: 1 } }, `uniform sampler2D s,b;uniform float t,fl,iris,asp;void main(){vec3 c=heel(texture2D(s,v).rgb)+heel(texture2D(b,v).rgb)*.17;vec2 p=v-.5;c*=1.-dot(p,p)*.55;
    float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.05);c+=fl;vec3 h=.62+.38*(1.-exp(-(max(c,.62)-.62)/.38));c=mix(max(c,0.),h,step(.62,c));
    c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(v*913.+t,vec2(12.9898,78.233)))*43758.5)-.5)*.016;
    float r=length(p*vec2(asp,1.));c*=smoothstep(iris,iris-.02,r);gl_FragColor=vec4(c,1.);}`);
  const pass = (m, t, clear) => { quad.material = m; renderer.setRenderTarget(t); if (clear !== false) renderer.clear(); renderer.render(qs, qc); };
  return { fin: fin.uniforms, mix: mix.uniforms,
    size(w, h) { W = w; H = h; for (const r of [A, B, M, ...dn]) r?.dispose(); A = rt(w, h, { depthBuffer: true, samples: Trap.ms }); B = null; M = null; dn = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 5; i++) { dn.push(rt(Math.max(2, a), Math.max(2, b))); a >>= 1; b >>= 1; } fin.uniforms.asp.value = mix.uniforms.asp.value = w / h; },
    render(themeA, themeB, mode, k) {
      const draw = (t, th) => { applyTheme(th); renderer.setRenderTarget(t); renderer.clear(); renderer.render(scene, camera); };
      let src = A; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = ++sc_ % Trap.sk === 0; draw(A, themeA);
      if (mode) { B ||= rt(W, H, { depthBuffer: true, samples: Trap.ms > 2 ? 2 : Trap.ms }); M ||= rt(W, H); renderer.shadowMap.autoUpdate = false; draw(B, themeB); mix.uniforms.a.value = A.texture; mix.uniforms.b.value = B.texture; mix.uniforms.mode.value = mode; mix.uniforms.k.value = k; pass(mix, M); src = M; }
      let s = src; dn.forEach((d, i) => { down.uniforms.s.value = s.texture; down.uniforms.px.value.set(.5 / s.width * 1.5, .5 / s.height * 1.5); down.uniforms.th.value = i ? 0 : .95; pass(down, d); s = d; });
      for (let i = dn.length - 1; i > 0; i--) { up.uniforms.s.value = dn[i].texture; up.uniforms.px.value.set(1 / dn[i].width, 1 / dn[i].height); pass(up, dn[i - 1], false); }
      fin.uniforms.s.value = src.texture; fin.uniforms.b.value = dn[0].texture; pass(fin, null);
    } };
})();
function resize() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2) * Trap.q;
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w * d), Math.round(h * d), false); Post.size(Math.round(w * d), Math.round(h * d));
  camera.aspect = w / h; camera.fov = w < h ? 66 : 50; camera.updateProjectionMatrix(); motes.material.uniforms.uPx.value = FX.uPx.value = h * d / 800;
}
let maat = false; addEventListener('resize', () => { maat = true; });
