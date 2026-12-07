// @ts-nocheck -- Refmania'dan (aynı stüdyo) taşınan ürün çizim kütüphanesi: düz JS şablon dizeleri.
/* eslint-disable */
// Mağaza kataloğu ürün çizimleri: her ürün 200×200 bir SVG dizesi olarak üretilir (kurgusal markalar, logo yok).
// Kimlikler (gradyan id'leri) ürün başına önekle benzersiz yapılır; web'de aynı sayfadaki SVG'ler birbirine karışmaz.
function pxC(hex,k){ // k<1 koyulaştır, k>1 aç
  const n=parseInt(hex.slice(1),16); let r=n>>16&255,g=n>>8&255,b=n&255;
  if(k>1){ const t=Math.min(1,k-1); r+=(255-r)*t; g+=(255-g)*t; b+=(255-b)*t; } else { r*=k; g*=k; b*=k; }
  return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
}
const PXL=(id,stops,x1=0,y1=0,x2=0,y2=1)=>`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(s=>`<stop offset="${s[0]}" stop-color="${s[1]}"${s[2]!=null?` stop-opacity="${s[2]}"`:''}/>`).join('')}</linearGradient>`;
const PXR=(id,stops,cx=.5,cy=.5,r=.5,fx,fy)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx!=null?` fx="${fx}" fy="${fy}"`:''}>${stops.map(s=>`<stop offset="${s[0]}" stop-color="${s[1]}"${s[2]!=null?` stop-opacity="${s[2]}"`:''}/>`).join('')}</radialGradient>`;
// metal tonları
const PX_METAL={celik:['#f4f6f8','#aeb6c0','#e9edf1','#7d8794'],altin:['#fff3c4','#d6a531','#ffe08a','#9c6f12'],rose:['#ffe4da','#d08f78','#f6c3b0','#94584a'],siyah:['#6b7079','#23262b','#4a4e55','#0e1012'],titan:['#e7e9ec','#8d939b','#c9cdd2','#5d636b'],platin:['#ffffff','#c7ccd3','#eef1f4','#9aa1aa']};
function pxMetal(id,m,horiz){ const t=PX_METAL[m]||PX_METAL.celik; return PXL(id,[[0,t[0]],[.35,t[1]],[.55,t[2]],[1,t[3]]],0,0,horiz?1:0,horiz?0:1); }
const pxShadow=(cx,cy,rx,ry,o=.28)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#shd)" opacity="${o}"/>`;
const PX_DEFS=`${PXR('shd',[[0,'#000',.9],[.6,'#000',.25],[1,'#000',0]])}${PXL('gl',[[0,'#fff',.55],[.45,'#fff',.08],[1,'#fff',0]],0,0,1,1)}`;
function pxWrap(inner,defs,bg){ return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>${PX_DEFS}${defs||''}</defs>${bg||''}${inner}</svg>`; }

// ---------------- çizerler ----------------
const PX={};
PX.watch=(p,r)=>{ // kol saati
  const m=p.metal||'celik', dial=p.c1||'#18202c', sq=p.shape==='kare', chrono=p.chrono, strap=p.strap||'deri';
  const sc=strap==='metal'?`url(#mt2)`:strap==='kaucuk'?p.c2||'#222':p.c2||'#5a3a22';
  const strapP=`<path d="M78 30 Q100 22 122 30 L118 72 L82 72 Z" fill="${sc}"/><path d="M82 128 L118 128 L122 172 Q100 180 78 172 Z" fill="${sc}"/>`+
    (strap==='metal'?[0,1,2,3,4].map(i=>`<path d="M${80+i*.6} ${36+i*8}h${40-i*1.2}" stroke="#0003" stroke-width="1.2"/><path d="M${81} ${134+i*8}h38" stroke="#0003" stroke-width="1.2"/>`).join(''):
     strap==='deri'?`<path d="M84 40 L86 70 M116 40 L114 70 M86 132 L84 166 M114 132 L116 166" stroke="#fff3" stroke-width="1" stroke-dasharray="3 3"/>`:`<path d="M90 36h20M90 46h20M90 56h20M90 140h20M90 150h20M90 160h20" stroke="#0004" stroke-width="2.5" stroke-linecap="round"/>`);
  const caseP=sq?`<rect x="62" y="62" width="76" height="76" rx="16" fill="url(#mt)"/><rect x="69" y="69" width="62" height="62" rx="11" fill="url(#dl)"/>`
               :`<circle cx="100" cy="100" r="40" fill="url(#mt)"/><circle cx="100" cy="100" r="35" fill="url(#mt3)"/><circle cx="100" cy="100" r="31" fill="url(#dl)"/>`;
  const ticks=[...Array(12)].map((_,i)=>{ const a=i*Math.PI/6, R1=sq?26:28, R2=i%3?R1-4:R1-7; return `<line x1="${100+Math.sin(a)*R1}" y1="${100-Math.cos(a)*R1}" x2="${100+Math.sin(a)*R2}" y2="${100-Math.cos(a)*R2}" stroke="${p.ink||'#e9edf2'}" stroke-width="${i%3?1.4:2.6}" stroke-linecap="round"/>`; }).join('');
  const sub=chrono?[[-12,4],[12,4],[0,15]].map(([x,y])=>`<circle cx="${100+x}" cy="${100+y}" r="6.5" fill="none" stroke="${p.ink||'#e9edf2'}" stroke-opacity=".55" stroke-width="1"/><line x1="${100+x}" y1="${100+y}" x2="${100+x+3}" y2="${100+y-4}" stroke="${p.ink||'#e9edf2'}" stroke-width="1"/>`).join(''):`<rect x="117" y="96" width="9" height="8" rx="1.5" fill="#f4f4f0"/><text x="121.5" y="102.6" font-size="6" text-anchor="middle" font-family="Arial" fill="#222">${1+Math.floor(r()*28)}</text>`;
  return pxWrap(`${pxShadow(100,186,40,6)}${strapP}<rect x="${sq?136:137}" y="94" width="7" height="12" rx="2" fill="url(#mt)"/>${caseP}${ticks}${sub}
    <text x="100" y="${sq?86:84}" font-size="5.5" text-anchor="middle" font-family="Georgia,serif" letter-spacing="1" fill="${p.ink||'#e9edf2'}" opacity=".85">${p.mark||''}</text>
    <line x1="100" y1="100" x2="${100+Math.sin(5.2)*18}" y2="${100-Math.cos(5.2)*18}" stroke="${p.ink||'#f1f3f6'}" stroke-width="3" stroke-linecap="round"/>
    <line x1="100" y1="100" x2="${100+Math.sin(1.1)*25}" y2="${100-Math.cos(1.1)*25}" stroke="${p.ink||'#f1f3f6'}" stroke-width="2" stroke-linecap="round"/>
    <line x1="100" y1="106" x2="${100+Math.sin(2.6)*27}" y2="${100-Math.cos(2.6)*27}" stroke="${p.c3||'#e3434b'}" stroke-width="1" stroke-linecap="round"/><circle cx="100" cy="100" r="2.4" fill="${p.c3||'#e3434b'}"/>
    ${sq?`<rect x="69" y="69" width="62" height="62" rx="11" fill="url(#gl)" opacity=".7"/>`:`<circle cx="100" cy="100" r="31" fill="url(#gl)" opacity=".7"/>`}`,
    pxMetal('mt',m)+pxMetal('mt3',m,1)+(strap==='metal'?pxMetal('mt2',m,1):'')+PXR('dl',[[0,pxC(dial,1.35)],[.7,dial],[1,pxC(dial,.6)]],.45,.4,.65));
};
PX.sneaker=(p,r)=>{ // spor ayakkabı (yandan)
  const up=p.c1||'#f4f4f4', ac=p.c2||'#e3434b', sole=p.c3||'#fafafa', hi=p.high;
  const top=hi?62:84;
  return pxWrap(`${pxShadow(100,158,78,7)}
    <path d="M24 136 Q22 118 40 112 L70 104 Q86 ${top} 112 ${top-6} Q126 ${top-8} 136 ${top+4} Q146 ${top+18} 160 112 Q182 118 182 132 L184 142 L26 146 Z" fill="url(#up)"/>
    <path d="M70 104 Q86 ${top} 112 ${top-6}" fill="none" stroke="#0002" stroke-width="2"/>
    <path d="M60 128 Q96 ${top+40} 150 ${top+24} L156 ${top+34} Q110 ${top+52} 68 134 Z" fill="${ac}"/>
    ${[0,1,2,3,4].map(i=>`<path d="M${84+i*9} ${top+10+i*4} l11 -5" stroke="${pxC(up,.55)}" stroke-width="2.2" stroke-linecap="round"/>`).join('')}
    <path d="M136 ${top+4} Q150 ${top-2} 152 ${top+12} L148 ${top+22}" fill="${pxC(up,.85)}"/>
    <path d="M22 140 Q24 132 34 132 L180 134 Q188 136 186 146 Q184 156 170 156 L36 156 Q22 154 22 140 Z" fill="url(#so)"/>
    <path d="M30 147 H178" stroke="#0001" stroke-width="2"/><path d="M40 156 H172" stroke="${pxC(sole,.6)}" stroke-width="3"/>
    <path d="M40 116 Q70 104 100 ${top+6}" stroke="#fff6" stroke-width="3" fill="none"/>`,
    PXL('up',[[0,pxC(up,1.12)],[1,pxC(up,.82)]])+PXL('so',[[0,'#fff'],[1,pxC(sole,.86)]]));
};
PX.oxford=(p)=>{ const c=p.c1||'#3b2416';
  return pxWrap(`${pxShadow(100,152,74,7)}<path d="M28 138 Q26 120 46 116 Q80 108 96 96 Q118 84 142 92 Q160 98 172 122 Q178 134 176 142 L30 146 Z" fill="url(#lt)"/>
  <path d="M96 96 Q110 112 140 112" stroke="#0004" stroke-width="2" fill="none"/><path d="M108 100 l14 6 M112 95 l14 6" stroke="#d9c7a8" stroke-width="1.6"/>
  <path d="M26 142 L178 142 Q180 152 170 152 L34 152 Q24 150 26 142Z" fill="#1a110b"/><path d="M50 118 Q80 108 96 98" stroke="#fff5" stroke-width="3" fill="none"/>
  <ellipse cx="60" cy="122" rx="20" ry="5" fill="#fff" opacity=".18"/>`,PXL('lt',[[0,pxC(c,1.35)],[.5,c],[1,pxC(c,.55)]]));
};
PX.headphones=(p)=>{ const c=p.c1||'#20242b', a=p.c2||'#b8bec7';
  return pxWrap(`${pxShadow(100,180,60,6)}<path d="M50 112 Q46 36 100 34 Q154 36 150 112" fill="none" stroke="url(#bd)" stroke-width="11" stroke-linecap="round"/>
  <path d="M56 108 Q54 46 100 44 Q146 46 144 108" fill="none" stroke="${pxC(c,.6)}" stroke-width="3"/>
  ${[44,156].map((x,i)=>`<rect x="${x-17}" y="96" width="34" height="62" rx="17" fill="url(#cp)"/><rect x="${x-13+(i?-4:4)}" y="104" width="26" height="46" rx="13" fill="${pxC(c,.7)}"/><ellipse cx="${x+(i?6:-6)}" cy="118" rx="5" ry="14" fill="#fff" opacity=".18"/><rect x="${x-3}" y="88" width="6" height="12" rx="2" fill="${a}"/>`).join('')}`,
  PXL('bd',[[0,pxC(c,1.4)],[1,c]])+PXL('cp',[[0,pxC(c,1.5)],[.5,c],[1,pxC(c,.6)]],0,0,1,0));
};
PX.earbuds=(p)=>{ const c=p.c1||'#f3f4f6';
  return pxWrap(`${pxShadow(100,172,52,6)}<rect x="52" y="74" width="96" height="92" rx="34" fill="url(#cs)"/><path d="M52 106 H148" stroke="#0002" stroke-width="1.5"/><circle cx="100" cy="140" r="2.5" fill="#6bdc8a"/>
  ${[78,122].map((x,i)=>`<g transform="rotate(${i?18:-18} ${x} 70)"><rect x="${x-7}" y="40" width="14" height="44" rx="7" fill="url(#bd)"/><circle cx="${x}" cy="46" r="11" fill="url(#bd)"/><circle cx="${x}" cy="46" r="5" fill="#2a2d33"/></g>`).join('')}
  <rect x="58" y="80" width="40" height="22" rx="11" fill="#fff" opacity=".35"/>`,PXL('cs',[[0,pxC(c,1.1)],[1,pxC(c,.8)]])+PXL('bd',[[0,pxC(c,1.1)],[1,pxC(c,.78)]],0,0,1,0));
};
PX.phone=(p)=>{ // ön ve arka görünüm
  const f=p.c1||'#2c3038', wall=p.c2||'#5b7cff', cam=p.cam||3, round=p.rad||14;
  const back=`<g transform="rotate(-8 128 100)"><rect x="96" y="28" width="66" height="138" rx="${round}" fill="url(#bk)"/><rect x="104" y="36" width="${cam>2?30:22}" height="${cam>2?30:22}" rx="9" fill="${pxC(f,.7)}"/>
    ${[...Array(cam)].map((_,i)=>`<circle cx="${112+(i%2)*14}" cy="${44+Math.floor(i/2)*14}" r="5.2" fill="#111"/><circle cx="${112+(i%2)*14}" cy="${44+Math.floor(i/2)*14}" r="2.4" fill="#3a4a70"/>`).join('')}
    <rect x="96" y="28" width="66" height="138" rx="${round}" fill="url(#gl)" opacity=".5"/></g>`;
  const front=`<g transform="rotate(4 74 104)"><rect x="40" y="34" width="68" height="140" rx="${round}" fill="${pxC(f,.6)}"/><rect x="43" y="37" width="62" height="134" rx="${round-3}" fill="url(#wl)"/>
    <rect x="${p.notch?62:70}" y="41" width="${p.notch?24:8}" height="${p.notch?7:8}" rx="4" fill="#000"/>
    ${[0,1,2,3].map(i=>[0,1,2,3].map(j=>`<rect x="${50+j*13.5}" y="${62+i*16}" width="9" height="9" rx="2.6" fill="#fff" opacity=".${(i*4+j)%3?55:8}"/>`).join('')).join('')}
    <rect x="62" y="164" width="24" height="2" rx="1" fill="#fff" opacity=".7"/><rect x="43" y="37" width="62" height="134" rx="${round-3}" fill="url(#gl)" opacity=".5"/></g>`;
  return pxWrap(`${pxShadow(104,182,64,6)}${back}${front}`,PXL('bk',[[0,pxC(f,1.35)],[.5,f],[1,pxC(f,.7)]],0,0,1,1)+PXL('wl',[[0,pxC(wall,1.3)],[.6,wall],[1,pxC(wall,.45)]],0,0,.6,1));
};
PX.laptop=(p)=>{ const c=p.c1||'#c6cbd2', w=p.c2||'#3d6bff';
  return pxWrap(`${pxShadow(100,170,84,6)}<path d="M40 46 Q40 40 46 40 H154 Q160 40 160 46 L160 128 H40 Z" fill="${pxC(c,.55)}"/><rect x="45" y="45" width="110" height="78" rx="2" fill="url(#sc)"/>
  <path d="M45 100 Q80 84 110 96 T155 90 V123 H45Z" fill="#fff" opacity=".12"/><path d="M24 132 H176 L168 150 Q166 154 160 154 H40 Q34 154 32 150 Z" fill="url(#bs)"/><path d="M86 132 H114 L112 136 H88 Z" fill="${pxC(c,.7)}"/>
  <rect x="45" y="45" width="110" height="78" fill="url(#gl)" opacity=".5"/>`,PXL('sc',[[0,pxC(w,1.25)],[1,pxC(w,.4)]],0,0,1,1)+PXL('bs',[[0,pxC(c,1.15)],[1,pxC(c,.75)]]));
};
PX.tablet=(p)=>{ const c=p.c1||'#2a2e35', w=p.c2||'#ff7a59';
  return pxWrap(`${pxShadow(100,176,70,6)}<rect x="44" y="30" width="112" height="146" rx="12" fill="${pxC(c,.7)}"/><rect x="50" y="36" width="100" height="134" rx="7" fill="url(#sc)"/>
  <circle cx="100" cy="33" r="1.4" fill="#000"/><path d="M50 120 Q90 100 150 118 V170 H50Z" fill="#fff" opacity=".1"/>
  <g transform="rotate(-28 160 120)"><rect x="156" y="60" width="7" height="104" rx="3.5" fill="#f2f3f5"/><path d="M156 164 L159.5 174 L163 164Z" fill="#c9ccd1"/></g>
  <rect x="50" y="36" width="100" height="134" rx="7" fill="url(#gl)" opacity=".45"/>`,PXL('sc',[[0,pxC(w,1.3)],[1,pxC(w,.45)]],0,0,1,1));
};
PX.glasses=(p)=>{ const f=p.c1||'#1d1f24', l=p.c2||'#2e3d4f', av=p.aviator;
  const lens=x=>av?`<path d="M${x-26} 92 Q${x-26} 82 ${x-14} 82 H${x+14} Q${x+26} 82 ${x+24} 96 Q${x+20} 124 ${x} 124 Q${x-24} 124 ${x-26} 92Z"`:`<rect x="${x-27}" y="80" width="54" height="40" rx="16"`;
  return pxWrap(`${pxShadow(100,150,72,5)}<path d="M20 90 Q14 92 16 112 M180 90 Q186 92 184 112" stroke="${f}" stroke-width="4" fill="none"/>
  ${[64,136].map(x=>`${lens(x)} fill="url(#ln)" stroke="${f}" stroke-width="${av?2.5:6}"/>`).join('')}<path d="M90 92 Q100 84 110 92" stroke="${f}" stroke-width="${av?2.5:5}" fill="none"/>
  ${av?`<path d="M40 82 H160" stroke="${f}" stroke-width="2"/>`:''}${[64,136].map(x=>`<path d="M${x-18} 88 Q${x-6} 84 ${x+4} 86" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}`,
  PXL('ln',[[0,pxC(l,1.6),.95],[1,pxC(l,.5),.98]]));
};
PX.perfume=(p)=>{ const liq=p.c1||'#e8b04b', cap=p.c2||'#1b1b1b', sh=p.shape||0;
  const body=sh===1?`<path d="M62 92 L100 76 L138 92 L138 168 Q138 174 132 174 H68 Q62 174 62 168Z"`:sh===2?`<circle cx="100" cy="132" r="42"`:`<rect x="60" y="80" width="80" height="94" rx="10"`;
  return pxWrap(`${pxShadow(100,180,52,6)}<rect x="84" y="48" width="32" height="30" rx="${sh===2?14:4}" fill="url(#cp)"/><rect x="90" y="72" width="20" height="10" fill="#d8d8d8"/>
  ${body} fill="url(#gls)" stroke="#ffffff" stroke-opacity=".7" stroke-width="1.5"/>${body} fill="url(#lq)" opacity=".88" transform="translate(100 136) scale(.84) translate(-100 -128)"/>
  <rect x="78" y="118" width="44" height="26" rx="2" fill="#fff" opacity=".85"/><text x="100" y="134" font-size="9" font-family="Georgia,serif" text-anchor="middle" letter-spacing="1.5" fill="#222">${p.mark||'N°5'}</text>
  <rect x="66" y="86" width="9" height="78" rx="4" fill="#fff" opacity=".45"/>`,
  PXL('cp',[[0,pxC(cap,1.6)],[.5,cap],[1,pxC(cap,.6)]],0,0,1,0)+PXL('gls',[[0,'#ffffff',.6],[1,'#dfe6ee',.35]])+PXL('lq',[[0,pxC(liq,1.25)],[1,pxC(liq,.7)]]));
};
PX.bag=(p)=>{ const c=p.c1||'#7a4a2a', h=p.c2||'#d6a531', k=p.kind||'el';
  if(k==='sirt') return pxWrap(`${pxShadow(100,182,50,6)}<path d="M64 60 Q64 30 100 30 Q136 30 136 60 V164 Q136 176 124 176 H76 Q64 176 64 164Z" fill="url(#bb)"/><path d="M80 34 Q100 18 120 34" stroke="${pxC(c,.6)}" stroke-width="6" fill="none"/>
    <rect x="74" y="110" width="52" height="46" rx="10" fill="${pxC(c,.85)}"/><path d="M74 122 H126" stroke="${h}" stroke-width="2.5"/><rect x="94" y="116" width="12" height="4" rx="2" fill="${h}"/><path d="M70 60 Q100 52 130 60" stroke="#fff3" stroke-width="3" fill="none"/>`,PXL('bb',[[0,pxC(c,1.25)],[1,pxC(c,.7)]],0,0,1,0));
  if(k==='valiz') return pxWrap(`${pxShadow(100,186,46,5)}<rect x="88" y="16" width="24" height="10" rx="3" fill="#333"/><rect x="96" y="20" width="8" height="24" fill="#555"/><rect x="62" y="40" width="76" height="132" rx="12" fill="url(#bb)"/>
    ${[78,100,122].map(x=>`<path d="M${x} 44 V168" stroke="${pxC(c,.75)}" stroke-width="3"/>`).join('')}<circle cx="74" cy="178" r="6" fill="#222"/><circle cx="126" cy="178" r="6" fill="#222"/><rect x="66" y="46" width="10" height="120" rx="5" fill="#fff" opacity=".25"/>`,PXL('bb',[[0,pxC(c,1.3)],[1,pxC(c,.72)]],0,0,1,0));
  return pxWrap(`${pxShadow(100,174,62,6)}<path d="M74 80 Q74 44 100 44 Q126 44 126 80" stroke="${pxC(c,.7)}" stroke-width="7" fill="none"/>
    <path d="M46 84 H154 L162 166 Q162 172 156 172 H44 Q38 172 38 166Z" fill="url(#bb)"/><path d="M46 84 H154 L156 104 Q100 118 44 104Z" fill="${pxC(c,.8)}"/>
    <rect x="92" y="98" width="16" height="12" rx="2" fill="url(#hw)"/><path d="M50 90 L46 160" stroke="#fff3" stroke-width="4"/>${[0,1,2,3,4,5,6,7].map(i=>`<circle cx="${50+i*14}" cy="167" r=".9" fill="#0005"/>`).join('')}`,
    PXL('bb',[[0,pxC(c,1.3)],[1,pxC(c,.68)]],0,0,1,1)+pxMetal('hw','altin'));
};
PX.garment=(p)=>{ const c=p.c1||'#2a3448', k=p.kind||'ceket', a=p.c2||'#f2f2f2';
  const hanger=`<path d="M100 22 q8 0 8 8 q0 6 -8 10 L40 62 H160 L100 40" fill="none" stroke="#9aa1aa" stroke-width="3"/>`;
  if(k==='tisort'||k==='hoodie') return pxWrap(`${pxShadow(100,184,60,5)}${hanger}<path d="M66 50 Q100 ${k==='hoodie'?36:64} 134 50 L172 74 L160 108 L144 100 V176 H56 V100 L40 108 L28 74 Z" fill="url(#cl)"/>
    ${k==='hoodie'?`<path d="M76 50 Q100 30 124 50 Q118 76 100 78 Q82 76 76 50Z" fill="${pxC(c,.75)}"/><path d="M94 78 V102 M106 78 V102" stroke="${a}" stroke-width="2"/><path d="M70 136 H130 V160 H70Z" fill="${pxC(c,.88)}"/>`:`<path d="M82 54 Q100 70 118 54" stroke="${pxC(c,.7)}" stroke-width="4" fill="none"/>`}
    <text x="100" y="${k==='hoodie'?126:112}" font-size="13" font-family="Arial Black,Arial" font-weight="900" text-anchor="middle" fill="${a}" letter-spacing="1">${p.mark||''}</text><path d="M60 102 V170" stroke="#fff2" stroke-width="5"/>`,PXL('cl',[[0,pxC(c,1.2)],[1,pxC(c,.78)]],0,0,1,0));
  if(k==='mont') return pxWrap(`${pxShadow(100,186,58,5)}${hanger}<path d="M62 50 Q100 44 138 50 L170 80 L164 170 H144 L142 110 V180 H58 V110 L56 170 H36 L30 80 Z" fill="url(#cl)"/>
    ${[0,1,2,3,4,5].map(i=>`<path d="M58 ${70+i*18} H142" stroke="${pxC(c,.72)}" stroke-width="2"/>`).join('')}<path d="M100 52 V180" stroke="${a}" stroke-width="2.5"/><path d="M72 48 Q100 30 128 48 L122 58 Q100 50 78 58Z" fill="${pxC(c,.7)}"/>`,PXL('cl',[[0,pxC(c,1.25)],[1,pxC(c,.75)]],0,0,1,0));
  return pxWrap(`${pxShadow(100,186,58,5)}${hanger}<path d="M62 50 L100 60 L138 50 L168 78 L162 172 H146 L144 112 V182 H56 V112 L54 172 H38 L32 78 Z" fill="url(#cl)"/>
    <path d="M86 54 L100 120 L114 54 L106 52 L100 62 L94 52Z" fill="${a}"/><path d="M97 64 L100 70 L103 64 L101 112 L100 116 L99 112Z" fill="${p.c3||'#7a1f2b'}"/>
    <path d="M86 54 L76 92 L100 124 L62 64Z M114 54 L124 92 L100 124 L138 64Z" fill="${pxC(c,.8)}"/><circle cx="100" cy="140" r="2.2" fill="#111"/><circle cx="100" cy="156" r="2.2" fill="#111"/><path d="M116 98 h14" stroke="${pxC(c,.6)}" stroke-width="2"/><path d="M118 94 l4 -6 l3 6" fill="#fff" opacity=".9"/>`,
    PXL('cl',[[0,pxC(c,1.25)],[1,pxC(c,.75)]],0,0,1,0));
};
PX.tv=(p)=>{ const c=p.c1||'#16181c';
  return pxWrap(`${pxShadow(100,170,70,5)}<rect x="14" y="44" width="172" height="100" rx="4" fill="${c}"/><rect x="17" y="47" width="166" height="94" fill="url(#sk)"/>
  <path d="M17 112 L60 84 L88 104 L122 72 L183 116 V141 H17Z" fill="url(#mn)"/><circle cx="148" cy="66" r="9" fill="#fff6d0"/><path d="M17 128 H183 V141 H17Z" fill="#2f6e4a" opacity=".6"/>
  <rect x="17" y="47" width="166" height="94" fill="url(#gl)" opacity=".35"/><path d="M84 144 L76 164 H124 L116 144" fill="${pxC(c,1.6)}"/>`,
  PXL('sk',[[0,p.c2||'#ff9a5a'],[1,'#7b5cff']])+PXL('mn',[[0,'#3c4a8a'],[1,'#151a33']]));
};
PX.console=(p)=>{ const c=p.c1||'#f1f2f4', a=p.c2||'#1b1d22';
  return pxWrap(`${pxShadow(100,176,74,6)}<rect x="40" y="40" width="72" height="120" rx="10" fill="url(#cb)"/><rect x="104" y="40" width="8" height="120" fill="${a}"/><circle cx="76" cy="146" r="3" fill="#7fd3ff"/>
  <g transform="translate(114 118)"><path d="M6 10 Q10 0 26 0 H44 Q60 0 64 10 L70 30 Q72 42 62 42 Q54 42 50 32 H20 Q16 42 8 42 Q-2 42 0 30Z" fill="${a}"/><circle cx="20" cy="16" r="5" fill="#333"/><circle cx="50" cy="16" r="5" fill="#333"/>
  ${[[46,10],[54,16],[46,22],[38,16]].map(([x,y],i)=>`<circle cx="${x+6}" cy="${y-2}" r="2" fill="${['#e3434b','#38b27a','#5b9bff','#f6c62b'][i]}"/>`).join('')}</g><rect x="44" y="44" width="10" height="112" rx="5" fill="#fff" opacity=".4"/>`,
  PXL('cb',[[0,pxC(c,1.1)],[1,pxC(c,.82)]],0,0,1,0));
};
PX.camera=(p)=>{ const c=p.c1||'#1d1f23', m=p.metal||'celik';
  return pxWrap(`${pxShadow(100,170,70,6)}<path d="M36 70 H70 L78 58 H112 L120 70 H164 Q172 70 172 78 V148 Q172 156 164 156 H36 Q28 156 28 148 V78 Q28 70 36 70Z" fill="url(#cb)"/>
  <rect x="28" y="96" width="144" height="40" fill="${pxC(c,.8)}"/>${[0,1,2,3,4,5,6,7,8,9].map(i=>`<path d="M28 ${98+i*4} H172" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`).join('')}
  <circle cx="104" cy="112" r="38" fill="url(#mt)"/><circle cx="104" cy="112" r="30" fill="#0b0c0e"/><circle cx="104" cy="112" r="20" fill="url(#ln)"/><circle cx="96" cy="104" r="6" fill="#fff" opacity=".35"/>
  <rect x="140" y="58" width="18" height="12" rx="3" fill="url(#mt)"/><circle cx="46" cy="80" r="4" fill="#e3434b"/>`,
  PXL('cb',[[0,pxC(c,1.6)],[1,c]])+pxMetal('mt',m)+PXR('ln',[[0,'#5a7bd6'],[.6,'#1b2550'],[1,'#05060a']],.4,.35,.7));
};
PX.drone=(p)=>{ const c=p.c1||'#e9ebef';
  return pxWrap(`${pxShadow(100,166,72,5)}${[[46,70],[154,70],[46,134],[154,134]].map(([x,y])=>`<path d="M100 102 L${x} ${y}" stroke="${pxC(c,.6)}" stroke-width="8" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="7" fill="#333"/><ellipse cx="${x}" cy="${y-6}" rx="28" ry="4" fill="#9aa1aa" opacity=".55"/>`).join('')}
  <rect x="74" y="84" width="52" height="38" rx="14" fill="url(#cb)"/><circle cx="100" cy="128" r="8" fill="#111"/><circle cx="100" cy="128" r="3.5" fill="#36518f"/>`,PXL('cb',[[0,pxC(c,1.1)],[1,pxC(c,.75)]]));
};
PX.bike=(p)=>{ const c=p.c1||'#e3434b', e=p.ebike;
  const wheel=x=>`<circle cx="${x}" cy="130" r="33" fill="none" stroke="#1b1d21" stroke-width="6"/><circle cx="${x}" cy="130" r="27" fill="none" stroke="#c9cdd2" stroke-width="1"/>${[...Array(12)].map((_,i)=>`<line x1="${x}" y1="130" x2="${x+Math.cos(i*Math.PI/6)*27}" y2="${130+Math.sin(i*Math.PI/6)*27}" stroke="#b4b9c0" stroke-width=".6"/>`).join('')}<circle cx="${x}" cy="130" r="4" fill="#666"/>`;
  return pxWrap(`${pxShadow(100,166,86,5)}${wheel(52)}${wheel(150)}<path d="M52 130 L84 82 L136 84 L150 130 M84 82 L100 130 L136 84 M100 130 L52 130" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>
  ${e?`<rect x="90" y="86" width="40" height="12" rx="5" fill="#222" transform="rotate(3 110 92)"/>`:''}<path d="M84 82 L80 70 M72 68 H92" stroke="#222" stroke-width="5" stroke-linecap="round"/><path d="M136 84 L132 64 L146 60" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="130" r="8" fill="#555"/>`);
};
PX.scooter=(p)=>{ const c=p.c1||'#2a2e35';
  return pxWrap(`${pxShadow(100,170,80,5)}<circle cx="44" cy="150" r="16" fill="#1b1d21"/><circle cx="44" cy="150" r="7" fill="#9aa1aa"/><circle cx="156" cy="150" r="16" fill="#1b1d21"/><circle cx="156" cy="150" r="7" fill="#9aa1aa"/>
  <path d="M44 150 L60 140 H140 L150 150" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M146 146 L132 40" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M118 38 H148" stroke="#111" stroke-width="7" stroke-linecap="round"/><rect x="128" y="62" width="10" height="5" rx="2" fill="#7fd3ff"/>`);
};
PX.sofa=(p)=>{ const c=p.c1||'#8a6f5a', l=p.c2||'#3a2c22', arm=p.kind==='berjer';
  if(arm) return pxWrap(`${pxShadow(100,174,56,6)}<path d="M60 64 Q60 40 100 40 Q140 40 140 64 V120 H60Z" fill="url(#fb)"/><rect x="48" y="96" width="24" height="56" rx="10" fill="${pxC(c,.88)}"/><rect x="128" y="96" width="24" height="56" rx="10" fill="${pxC(c,.88)}"/>
    <rect x="66" y="112" width="68" height="36" rx="8" fill="url(#fb)"/><path d="M58 152 L54 172 M142 152 L146 172" stroke="${l}" stroke-width="5" stroke-linecap="round"/>`,PXL('fb',[[0,pxC(c,1.2)],[1,pxC(c,.8)]]));
  return pxWrap(`${pxShadow(100,166,90,6)}<rect x="24" y="64" width="152" height="60" rx="16" fill="url(#fb)"/><rect x="14" y="96" width="30" height="52" rx="12" fill="${pxC(c,.86)}"/><rect x="156" y="96" width="30" height="52" rx="12" fill="${pxC(c,.86)}"/>
  <rect x="40" y="112" width="58" height="34" rx="8" fill="url(#fb)"/><rect x="102" y="112" width="58" height="34" rx="8" fill="url(#fb)"/><rect x="46" y="74" width="34" height="30" rx="8" fill="${p.c3||'#e9d9c2'}" transform="rotate(-6 63 89)"/>
  <path d="M26 148 L24 164 M174 148 L176 164" stroke="${l}" stroke-width="5" stroke-linecap="round"/>`,PXL('fb',[[0,pxC(c,1.2)],[1,pxC(c,.8)]]));
};
PX.lamp=(p)=>{ const c=p.c1||'#f2c230', m=p.metal||'altin';
  return pxWrap(`${pxShadow(100,184,34,5)}<ellipse cx="100" cy="180" rx="28" ry="6" fill="url(#mt)"/><rect x="97.5" y="70" width="5" height="108" fill="url(#mt)"/><path d="M62 70 L76 30 H124 L138 70Z" fill="url(#sh)"/><ellipse cx="100" cy="70" rx="38" ry="5" fill="#fff4c9"/><ellipse cx="100" cy="80" rx="60" ry="20" fill="#fff3b0" opacity=".25"/>`,
  pxMetal('mt',m,1)+PXL('sh',[[0,pxC(c,1.3)],[1,pxC(c,.8)]],0,0,1,0));
};
PX.coffee=(p)=>{ const c=p.c1||'#c4c9d0', m=p.metal||'celik';
  return pxWrap(`${pxShadow(100,178,58,6)}<rect x="54" y="40" width="92" height="40" rx="8" fill="url(#bd)"/><rect x="54" y="78" width="20" height="78" fill="url(#bd)"/><rect x="126" y="78" width="20" height="78" fill="url(#bd)"/>
  <rect x="50" y="154" width="100" height="16" rx="5" fill="url(#mt)"/><rect x="88" y="78" width="24" height="14" rx="3" fill="#333"/><rect x="84" y="126" width="32" height="28" rx="4" fill="#fff"/><path d="M116 132 q8 0 8 7 q0 7 -8 7" stroke="#fff" stroke-width="3" fill="none"/>
  <path d="M96 94 V124 M104 94 V124" stroke="#6b3e1f" stroke-width="2"/><circle cx="70" cy="58" r="6" fill="#222"/><circle cx="130" cy="58" r="6" fill="url(#mt)"/><rect x="88" y="52" width="24" height="12" rx="2" fill="#1d3b2c"/>`,PXL('bd',[[0,pxC(c,1.2)],[1,pxC(c,.72)]],0,0,1,0)+pxMetal('mt',m,1));
};
PX.dumbbell=(p)=>{ const c=p.c1||'#2a2d33';
  return pxWrap(`${pxShadow(100,150,76,6)}${[[44,0],[156,1]].map(([x])=>`<rect x="${x-16}" y="86" width="32" height="56" rx="6" fill="url(#pl)"/><rect x="${x-10}" y="80" width="20" height="68" rx="5" fill="url(#pl)"/>`).join('')}
  <rect x="58" y="108" width="84" height="12" rx="4" fill="url(#mt)"/>${[0,1,2,3,4,5].map(i=>`<path d="M${80+i*8} 108 V120" stroke="#0003"/>`).join('')}`,PXL('pl',[[0,pxC(c,1.6)],[1,c]],0,0,1,0)+pxMetal('mt','celik'));
};
PX.treadmill=(p)=>{ const c=p.c1||'#2a2d33';
  return pxWrap(`${pxShadow(100,176,88,6)}<path d="M18 158 L146 146 Q156 146 160 152 L178 164 L44 176 Q34 176 30 170Z" fill="url(#bs)"/><path d="M30 162 L150 151 L168 162 L44 172Z" fill="#2b2e33"/>${[0,1,2,3,4,5,6,7].map(i=>`<path d="M${40+i*16} ${170-i*1.4} L${36+i*15} ${161-i*1.2}" stroke="#3a3e44" stroke-width="1.2"/>`).join('')}
  <path d="M148 150 L136 62 L144 61 L157 150Z" fill="url(#pl)"/><path d="M112 58 Q120 50 150 48 L160 54 Q156 66 126 70 Z" fill="#15171a"/><rect x="128" y="53" width="20" height="9" rx="2" fill="#3fd18a" transform="rotate(-6 138 57)"/>
  <path d="M138 92 Q118 90 98 98" stroke="url(#pl)" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="92" y="94" width="10" height="7" rx="3" fill="#222"/>`,PXL('bs',[[0,pxC(c,1.5)],[1,c]])+PXL('pl',[[0,pxC(c,1.8)],[1,c]],0,0,1,0));
};
PX.necklace=(p)=>{ const m=p.metal||'altin', g=p.c1||'#4fd1ff';
  return pxWrap(`${pxShadow(100,170,40,5)}<path d="M40 40 Q46 120 100 136 Q154 120 160 40" fill="none" stroke="url(#mt)" stroke-width="2.4" stroke-dasharray="3 1.5"/><path d="M100 136 L88 148 L100 172 L112 148Z" fill="url(#gm)" stroke="url(#mt)" stroke-width="2"/><path d="M93 148 L100 140 L107 148 L100 164Z" fill="#fff" opacity=".45"/>`,
  pxMetal('mt',m)+PXL('gm',[[0,pxC(g,1.5)],[1,pxC(g,.55)]],0,0,1,1));
};
PX.ring=(p)=>{ const m=p.metal||'altin', g=p.c1||'#ffffff';
  return pxWrap(`${pxShadow(100,170,46,6)}<ellipse cx="100" cy="122" rx="44" ry="38" fill="none" stroke="url(#mt)" stroke-width="10"/><ellipse cx="100" cy="128" rx="40" ry="30" fill="none" stroke="#0002" stroke-width="2"/>
  <path d="M84 84 L100 62 L116 84 L100 96Z" fill="url(#gm)" stroke="url(#mt)" stroke-width="2"/><path d="M90 82 L100 68 L104 80Z" fill="#fff" opacity=".8"/>`,pxMetal('mt',m,1)+PXL('gm',[[0,pxC(g,1.2)],[1,pxC(g,.7)]],0,0,1,1));
};
PX.wallet=(p)=>{ const c=p.c1||'#4a2c1a';
  return pxWrap(`${pxShadow(100,160,64,6)}<rect x="40" y="64" width="120" height="86" rx="8" fill="url(#lt)"/><path d="M40 92 H160" stroke="#0003" stroke-width="2"/><rect x="40" y="64" width="120" height="86" rx="8" fill="none" stroke="#fff3" stroke-dasharray="3 3" transform="scale(.94) translate(6 6)"/>
  <rect x="58" y="56" width="62" height="18" rx="2" fill="#e6c55a"/><rect x="66" y="52" width="62" height="18" rx="2" fill="#4f7ad6"/><text x="100" y="128" font-size="10" font-family="Georgia,serif" text-anchor="middle" fill="#fff" opacity=".55" letter-spacing="2">${p.mark||''}</text>`,
  PXL('lt',[[0,pxC(c,1.3)],[1,pxC(c,.7)]],0,0,1,1));
};
PX.pen=(p)=>{ const c=p.c1||'#16181c', m=p.metal||'altin';
  return pxWrap(`${pxShadow(100,150,70,5)}<g transform="rotate(-24 100 100)"><rect x="30" y="92" width="120" height="16" rx="8" fill="url(#bd)"/><path d="M150 92 L176 100 L150 108Z" fill="url(#mt)"/><rect x="60" y="88" width="56" height="4" rx="2" fill="url(#mt)"/><rect x="108" y="92" width="6" height="16" fill="url(#mt)"/></g>`,
  PXL('bd',[[0,pxC(c,1.8)],[.5,c],[1,pxC(c,.6)]])+pxMetal('mt',m));
};
PX.speaker=(p)=>{ const c=p.c1||'#2e3138';
  return pxWrap(`${pxShadow(100,176,40,6)}<rect x="66" y="30" width="68" height="144" rx="30" fill="url(#bd)"/>${[...Array(16)].map((_,i)=>`<path d="M70 ${46+i*7} H130" stroke="#000" stroke-opacity=".22" stroke-width="2"/>`).join('')}<circle cx="100" cy="160" r="4" fill="#fff" opacity=".7"/><rect x="72" y="40" width="10" height="120" rx="5" fill="#fff" opacity=".18"/>`,
  PXL('bd',[[0,pxC(c,1.4)],[1,pxC(c,.7)]],0,0,1,0));
};
PX.ball=(p)=>{ const c=p.c1||'#f2f2f2', a=p.c2||'#1b1d22';
  return pxWrap(`${pxShadow(100,174,46,6)}<circle cx="100" cy="106" r="58" fill="url(#bl)"/><path d="M100 82 L122 98 L114 124 L86 124 L78 98Z" fill="${a}"/>${[[100,50],[154,94],[134,156],[66,156],[46,94]].map(([x,y])=>`<path d="M${x} ${y} L${(x+100)/2} ${(y+106)/2}" stroke="${a}" stroke-width="2"/>`).join('')}<circle cx="80" cy="80" r="16" fill="#fff" opacity=".35"/>`,
  PXR('bl',[[0,pxC(c,1.1)],[.8,c],[1,pxC(c,.7)]],.4,.35,.7));
};
PX.gift=(p)=>{ const c=p.c1||'#e3434b', a=p.c2||'#f6c62b';
  return pxWrap(`${pxShadow(100,178,56,6)}<rect x="48" y="86" width="104" height="88" rx="6" fill="url(#bx)"/><rect x="42" y="70" width="116" height="24" rx="5" fill="${pxC(c,1.15)}"/><rect x="92" y="70" width="16" height="104" fill="${a}"/>
  <path d="M100 70 Q78 40 66 56 Q60 70 100 70 Q140 70 134 56 Q122 40 100 70" fill="${a}"/>`,PXL('bx',[[0,c],[1,pxC(c,.7)]]));
};
// deneyim kartı: sahne fotoğrafı gibi tam kadraj
PX.scene=(p)=>{ const k=p.kind||'yemek', A=p.c1||'#ff9a5a', B=p.c2||'#3b2b6b';
  const sky=`<rect width="200" height="200" fill="url(#sk)"/>`;
  const art={
    yemek:`<rect y="120" width="200" height="80" fill="#3a2418"/><ellipse cx="100" cy="140" rx="64" ry="20" fill="#f4f1ea"/><ellipse cx="100" cy="138" rx="40" ry="11" fill="#c9672d"/><ellipse cx="92" cy="134" rx="14" ry="4" fill="#7bbf5c"/><path d="M30 150 V110 M170 150 V112" stroke="#d8d8d8" stroke-width="3"/><circle cx="40" cy="60" r="12" fill="#ffe7a8" opacity=".7"/><circle cx="160" cy="54" r="9" fill="#ffe7a8" opacity=".6"/>`,
    spa:`<rect y="130" width="200" height="70" fill="#2f5a55"/><ellipse cx="100" cy="150" rx="60" ry="10" fill="#1f3e3a"/>${[[78,140,18],[100,124,22],[122,140,16]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.55}" fill="#2a2a2a"/>`).join('')}<path d="M150 120 q10 -30 0 -60 q20 20 10 60" fill="#7bbf5c"/>`,
    konser:`<rect y="150" width="200" height="50" fill="#0b0b12"/>${[...Array(18)].map((_,i)=>`<circle cx="${8+i*11}" cy="${158+(i%3)*6}" r="7" fill="#111"/>`).join('')}<path d="M40 0 L80 150 M160 0 L120 150 M100 0 V150" stroke="#fff" stroke-opacity=".2" stroke-width="12"/><rect x="60" y="110" width="80" height="40" fill="#1b1b28"/>`,
    ucus:`<path d="M20 120 L180 70 L186 82 L40 136Z" fill="#f3f4f6"/><path d="M100 96 L140 40 L152 44 L124 100Z" fill="#dfe3e8"/><path d="M60 112 L52 150 L64 150 L84 108Z" fill="#dfe3e8"/><rect y="170" width="200" height="30" fill="#fff" opacity=".3"/>`,
    stad:`<rect y="120" width="200" height="80" fill="#2e8b57"/><path d="M0 120 H200" stroke="#fff" stroke-width="2"/><ellipse cx="100" cy="160" rx="30" ry="8" fill="none" stroke="#fff" stroke-width="2"/><path d="M0 60 Q100 30 200 60 V120 H0Z" fill="#1b2433"/>${[...Array(40)].map((_,i)=>`<circle cx="${(i*37)%200}" cy="${70+(i*13)%40}" r="1.6" fill="${['#e3434b','#f6c62b','#fff'][i%3]}"/>`).join('')}`,
    golf:`<rect y="110" width="200" height="90" fill="#4fae5a"/><ellipse cx="130" cy="150" rx="40" ry="10" fill="#6cc76f"/><path d="M130 150 V96" stroke="#ddd" stroke-width="2"/><path d="M130 96 L150 102 L130 108Z" fill="#e3434b"/><circle cx="70" cy="160" r="4" fill="#fff"/>`,
    tekne:`<rect y="120" width="200" height="80" fill="#2b8fb3"/><path d="M40 130 H160 L146 150 H54Z" fill="#fff"/><path d="M100 128 V50 L140 120Z" fill="#f4f1ea"/><path d="M0 160 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-opacity=".4" fill="none" stroke-width="2"/>`,
    kurs:`<rect y="140" width="200" height="60" fill="#5c4632"/><rect x="40" y="40" width="120" height="80" rx="4" fill="#26323a"/><path d="M56 60 H144 M56 76 H120 M56 92 H132" stroke="#fff" stroke-opacity=".7" stroke-width="3"/><circle cx="160" cy="150" r="10" fill="#f4c99c"/>`,
  }[k]||'';
  return pxWrap(`${sky}${art}<rect width="200" height="200" fill="url(#vg)"/>`,PXL('sk',[[0,A],[1,B]])+PXR('vg',[[.6,'#000',0],[1,'#000',.45]],.5,.5,.75));
};
// --- arabalar (yandan, parametrik gövde) ---
const CAR_BODIES={
  hatch:'M18 128 Q16 112 30 106 L58 98 Q72 78 96 74 L132 74 Q146 76 158 96 L176 100 Q186 104 186 118 L186 130 Z',
  sedan:'M12 128 Q12 114 26 108 L56 100 Q74 80 100 78 L132 78 Q148 80 162 98 L182 102 Q192 106 192 120 L192 130 Z',
  suv:'M14 132 Q12 108 28 102 L52 96 Q62 70 86 66 L150 66 Q166 68 172 92 L184 98 Q192 104 192 120 L192 134 Z',
  coupe:'M10 128 Q10 114 26 110 L62 102 Q86 82 112 80 L134 82 Q150 88 168 102 L184 106 Q194 110 194 122 L192 130 Z',
  super:'M8 126 Q8 116 22 114 L70 104 Q100 84 124 84 Q148 86 166 104 L186 110 Q196 114 194 124 L192 128 Z',
  pickup:'M10 132 Q10 110 24 106 L50 100 Q58 76 80 74 L118 74 Q126 76 128 100 L190 100 Q194 102 194 116 L194 134 Z',
  van:'M12 134 Q10 74 34 66 L150 64 Q172 66 182 96 Q194 104 194 120 L194 134 Z',
  klasik:'M8 128 Q8 114 22 112 L58 106 Q72 84 98 82 L126 82 Q142 84 154 104 L184 108 Q196 112 194 124 L192 130 Z',
};
const CAR_WIN={
  hatch:'M66 98 Q78 82 98 80 L128 80 Q140 82 150 98 Z', sedan:'M64 100 Q80 84 102 84 L130 84 Q144 86 154 100 Z', suv:'M60 96 Q68 74 88 72 L148 72 Q160 74 164 96 Z',
  coupe:'M72 102 Q90 88 112 86 L132 88 Q144 92 156 102 Z', super:'M82 104 Q102 90 122 90 Q140 92 154 104 Z', pickup:'M58 100 Q64 82 82 80 L114 80 Q120 82 120 100 Z',
  van:'M40 92 Q40 74 56 72 L148 72 Q162 74 170 96 Z', klasik:'M66 106 Q78 90 100 88 L124 88 Q136 90 146 106 Z',
};
PX.car=(p)=>{ const b=p.body||'sedan', c=p.c1||'#c8102e', wh=p.rim||'#c9ced6', big=['suv','pickup','van'].includes(b);
  const wx=b==='van'?[48,160]:b==='super'?[50,156]:[52,154], wy=big?134:130, wr=big?20:b==='super'?19:18;
  const wheel=x=>`<circle cx="${x}" cy="${wy}" r="${wr}" fill="#16181b"/><circle cx="${x}" cy="${wy}" r="${wr*.62}" fill="url(#rm)"/>${[...Array(p.spokes||5)].map((_,i)=>{ const a=i*2*Math.PI/(p.spokes||5); return `<line x1="${x}" y1="${wy}" x2="${x+Math.cos(a)*wr*.58}" y2="${wy+Math.sin(a)*wr*.58}" stroke="${pxC(wh,.55)}" stroke-width="2.4"/>`; }).join('')}<circle cx="${x}" cy="${wy}" r="3" fill="#333"/>`;
  return pxWrap(`${pxShadow(100,wy+wr-2,94,6,.4)}${wx.map(x=>`<circle cx="${x}" cy="${wy}" r="${wr+4}" fill="#0c0d0f"/>`).join('')}
    <path d="${CAR_BODIES[b]}" fill="url(#bd)"/><path d="${CAR_WIN[b]}" fill="url(#wn)"/><path d="${CAR_BODIES[b]}" fill="url(#rf)" opacity=".5"/>
    <path d="M20 ${b==='super'?118:116} H${b==='van'?190:186}" stroke="#000" stroke-opacity=".18" stroke-width="1.5"/><path d="M${b==='van'?100:106} ${b==='van'?74:86} V${big?126:122}" stroke="#000" stroke-opacity=".22" stroke-width="1.2"/>
    <rect x="${b==='van'?176:180}" y="${big?104:108}" width="10" height="5" rx="2" fill="#ffe9a6"/><rect x="${b==='super'?10:14}" y="${big?106:112}" width="8" height="5" rx="2" fill="#ff4a4a"/>
    ${wx.map(wheel).join('')}<path d="M30 112 Q80 102 140 104" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>`,
    PXL('bd',[[0,pxC(c,1.35)],[.45,c],[1,pxC(c,.55)]])+PXL('wn',[[0,'#9fc3e8'],[1,'#26364d']],0,0,1,1)+PXL('rf',[[0,'#fff',.6],[.3,'#fff',0],[1,'#000',.25]])+PXR('rm',[[0,pxC(wh,1.3)],[1,pxC(wh,.7)]]));
};
PX.boat=(p)=>{ const c=p.c1||'#ffffff', a=p.c2||'#1f3c6b', big=p.big;
  return pxWrap(`<rect y="138" width="200" height="62" fill="url(#sea)"/><path d="M10 ${big?120:128} H190 L170 152 H30Z" fill="url(#hl)"/><path d="M30 146 H170" stroke="${a}" stroke-width="4"/>
  ${big?`<path d="M44 120 L60 98 H150 L160 120Z" fill="#f4f6f8"/><path d="M70 98 L80 82 H140 L148 98Z" fill="#e9edf1"/><path d="M62 104 H150 M84 88 H138" stroke="#26364d" stroke-width="5"/>`:`<path d="M70 128 L86 110 H130 L136 128Z" fill="#e9edf1"/><path d="M90 114 H128" stroke="#26364d" stroke-width="5"/>`}
  <path d="M0 164 q25 -6 50 0 t50 0 t50 0 t50 0" stroke="#fff" stroke-opacity=".45" fill="none" stroke-width="2"/>`,PXL('sea',[[0,'#3aa6d0'],[1,'#12506e']])+PXL('hl',[[0,pxC(c,1.05)],[1,pxC(c,.8)]]));
};
PX.plane=(p)=>{ const c=p.c1||'#f3f4f6', a=p.c2||'#1f3c6b';
  return pxWrap(`<rect width="200" height="200" fill="url(#sk)"/><path d="M14 112 Q20 96 50 94 L160 92 Q186 94 190 104 Q186 114 160 116 L50 118 Q20 118 14 112Z" fill="url(#fs)"/><path d="M90 104 L120 60 H132 L118 104Z" fill="${pxC(c,.88)}"/><path d="M96 114 L118 150 H128 L116 112Z" fill="${pxC(c,.8)}"/><path d="M26 96 L14 70 H26 L44 96Z" fill="${a}"/>
  ${[...Array(9)].map((_,i)=>`<circle cx="${62+i*10}" cy="102" r="2.4" fill="#26364d"/>`).join('')}<path d="M40 110 H170" stroke="${a}" stroke-width="3"/>`,PXL('sk',[[0,'#7cc3ff'],[1,'#e9f4ff']])+PXL('fs',[[0,'#fff'],[1,pxC(c,.8)]]));
};
// --- evler (cephe, gökyüzü ve zemin) ---
PX.house=(p,r)=>{ const k=p.kind||'daire', w=p.c1||'#e8dccb', roof=p.c2||'#7a3b2a', sky=p.night?['#1b2547','#3c4d8a']:['#8fc8ff','#e8f4ff'];
  const win=(x,y,ww=12,hh=14)=>`<rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="${p.night?'#ffd98a':'url(#wg)'}"/><path d="M${x+ww/2} ${y} V${y+hh} M${x} ${y+hh/2} H${x+ww}" stroke="#fff" stroke-width="1"/>`;
  let b='';
  if(k==='daire'||k==='kule'){ const fl=k==='kule'?9:5, top=k==='kule'?20:70; const H=170-top;
    b=`<rect x="${k==='kule'?68:52}" y="${top}" width="${k==='kule'?64:96}" height="${H}" fill="url(#wl)"/>`+[...Array(fl)].map((_,i)=>[...Array(k==='kule'?3:4)].map((_,j)=>win((k==='kule'?76:60)+j*(k==='kule'?18:22),top+8+i*(H-16)/fl,k==='kule'?12:12,(H-16)/fl-8)).join('')).join('')+(k==='kule'?`<path d="M68 ${top} H132 L126 ${top-8} H74Z" fill="${pxC(w,.7)}"/><rect x="72" y="${top+2}" width="56" height="10" fill="#cfe9ff" opacity=".6"/>`:'');
  } else if(k==='mustakil'||k==='ciftlik'){ b=`<rect x="44" y="94" width="112" height="76" fill="url(#wl)"/><path d="M34 98 L100 52 L166 98Z" fill="${roof}"/><rect x="88" y="128" width="22" height="42" fill="${pxC(roof,.8)}"/>${win(56,108,20,18)}${win(124,108,20,18)}<rect x="132" y="56" width="10" height="24" fill="${pxC(w,.6)}"/>`+(k==='ciftlik'?`<path d="M0 170 H200" stroke="#8b6b3a" stroke-width="3"/>${[...Array(10)].map((_,i)=>`<path d="M${i*22} 158 V172" stroke="#8b6b3a" stroke-width="3"/>`).join('')}`:'');
  } else if(k==='villa'||k==='yali'){ b=`<rect x="26" y="104" width="148" height="64" fill="url(#wl)"/><rect x="60" y="74" width="92" height="32" fill="url(#wl)"/><path d="M54 74 H158 V70 H54Z" fill="${pxC(w,.6)}"/><path d="M20 104 H180 V100 H20Z" fill="${pxC(w,.6)}"/>
    <rect x="34" y="116" width="54" height="40" fill="${p.night?'#ffd98a':'url(#wg)'}"/><rect x="100" y="116" width="66" height="40" fill="${p.night?'#ffd98a':'url(#wg)'}"/><rect x="70" y="80" width="70" height="20" fill="${p.night?'#ffd98a':'url(#wg)'}"/>`+(k==='yali'?`<rect y="170" width="200" height="30" fill="#2b7aa0"/><path d="M0 178 q25 -5 50 0 t50 0 t50 0 t50 0" stroke="#fff" stroke-opacity=".4" fill="none"/>`:`<rect x="30" y="172" width="120" height="12" rx="3" fill="#4fc3e8"/>`);
  } else if(k==='sahil'){ b=`<rect x="40" y="100" width="120" height="70" fill="url(#wl)"/><path d="M30 104 L100 70 L170 104Z" fill="${roof}"/>${win(54,116,24,22)}${win(122,116,24,22)}<rect x="88" y="126" width="24" height="44" fill="#fff"/><path d="M168 170 q4 -40 -6 -70 M168 100 q-14 4 -22 14 M168 100 q14 0 22 10" stroke="#3d7a3a" stroke-width="3" fill="none"/>`; }
  const ground=k==='yali'?'':`<rect y="168" width="200" height="32" fill="${p.night?'#26381f':'#7cbf5a'}"/>`;
  return pxWrap(`<rect width="200" height="200" fill="url(#sky)"/>${p.night?`<circle cx="160" cy="36" r="10" fill="#fff6d6"/>`:`<circle cx="164" cy="34" r="12" fill="#fff3b0"/>`}<path d="M0 150 Q40 132 80 146 T160 140 T200 146 V170 H0Z" fill="${p.night?'#18261a':'#9fd17f'}" opacity=".7"/>${ground}${b}
    ${k!=='kule'&&k!=='daire'?`<circle cx="20" cy="150" r="16" fill="#3f8a3c"/><circle cx="184" cy="152" r="13" fill="#3f8a3c"/>`:''}`,
    PXL('sky',[[0,sky[0]],[1,sky[1]]])+PXL('wl',[[0,pxC(w,1.08)],[1,pxC(w,.86)]],0,0,1,0)+PXL('wg',[[0,'#bfe1ff'],[1,'#5a8cc0']],0,0,1,1));
};
PX.crown=()=>pxWrap(`${pxShadow(100,170,56,6)}<path d="M40 150 L32 70 L72 104 L100 52 L128 104 L168 70 L160 150Z" fill="url(#mt)"/><rect x="40" y="146" width="120" height="16" rx="4" fill="url(#mt)"/>${[[32,70],[100,52],[168,70]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="#e3434b"/>`).join('')}`,pxMetal('mt','altin'));

const PX_CACHE = new Map();
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function seededRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Ürün çizimi (SVG dizesi). key: ürün kimliği; gradyan id'leri buna göre öneklenir. */
export function productSvg(kind, p, key) {
  const k = key || kind + JSON.stringify(p);
  let u = PX_CACHE.get(k);
  if (!u) {
    const fn = PX[kind] || PX.gift;
    const raw = fn(p || {}, seededRng(hashStr(k)));
    const pre = 'x' + hashStr(k).toString(36);
    u = raw.replace(/id="([^"]+)"/g, (_, a) => `id="${pre}${a}"`).replace(/url\(#([^)]+)\)/g, (_, a) => `url(#${pre}${a})`);
    PX_CACHE.set(k, u);
  }
  return u;
}
export const PRODUCT_ARTS = Object.keys(PX);
