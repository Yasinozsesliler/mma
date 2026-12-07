// @ts-nocheck -- Refmania'dan (aynı stüdyo) taşınan katalog tablosu: düz JS (üretici fonksiyonlar rng alır).
/* eslint-disable */
import { L } from '../i18n';
// Kategoriler kurgusal markalarla; isimler (name, sub) Türkçe anahtardır, ekranda L() ile çevrilir.
export const PH_SEGM={eko:1,orta:2.6,luks:7.5};
export const PH_SEG_NAMES={eko:'Ekonomik',orta:'Orta segment',luks:'Lüks'};
export const PH_COLS=[['siyah','Siyah','#1c1e22'],['beyaz','Beyaz','#f3f3f1'],['gri','Gri','#8d939b'],['lacivert','Lacivert','#1f2f55'],['kirmizi','Kırmızı','#c8202e'],['yesil','Yeşil','#2e6b4a'],['bej','Bej','#d8c6a8'],['kahve','Kahverengi','#6b4126'],['mavi','Mavi','#2f6bdc'],['bordo','Bordo','#6b1f2e'],['turuncu','Turuncu','#f07a2a'],['sari','Sarı','#f2c230'],['mor','Mor','#6a3fb5'],['pembe','Pembe','#e985a8'],['haki','Haki','#5f6a3a'],['krem','Krem','#efe6d2']];
export const PH_METALS=[['celik','Çelik'],['altin','Altın'],['rose','Rose gold'],['siyah','Siyah kaplama'],['titan','Titanyum'],['platin','Platin']];
export const PH_DEPTS=[['moda','Moda'],['saat','Saat ve takı'],['elek','Elektronik'],['ev','Ev ve yaşam'],['spor','Spor'],['hakem','Hakem ekipmanı'],['deneyim','Deneyimler']];
// kategori: markalar (segment başına), seriler, çizici ve parametre üretici

export const PH_CATS=[
 {id:'c_saat',dept:'saat',name:'Kol saati',art:'watch',base:420,n:3,brands:{eko:['Tikkon','Ritmo'],orta:['Varden','Halvor'],luks:['Aurelis','Montrevaux','Celestin']},ser:['Classic','Diver','Pilot','Chrono','Heritage','Regatta','Ocean','Field'],
  gen:(r,seg,c)=>{ const m=seg==='luks'?pk(r,['altin','rose','platin','celik','titan']):seg==='orta'?pk(r,['celik','titan','siyah','rose']):pk(r,['celik','siyah']); const dial=pk(r,['#0f2a4a','#14171c','#f2f0ea','#1e4d3a','#2b2b2b','#5a1e24','#e9e2d0','#26344f']);
   return {metal:m,c1:dial,ink:lumC(dial)>.6?'#1b1d22':'#eef1f4',strap:pk(r,seg==='eko'?['deri','kaucuk','metal']:['deri','metal','metal','kaucuk']),c2:pk(r,['#5a3a22','#1b1d22','#2a3448','#7a4a2a']),chrono:r()<.4,shape:r()<.15?'kare':'',mark:c.brand.toUpperCase()}; },
  sub:p=>L('{0} kasa',[phMetalName(p.metal)])},
 {id:'c_ayakkabi',dept:'moda',name:'Spor ayakkabı',art:'sneaker',base:260,n:4,brands:{eko:['Stepco','Kosu'],orta:['Kinetra','Volta Run'],luks:['Bellucio','Maison Ardent']},ser:['Runner','Court','Street','Aero','Pulse','Glide','Velo','Drift'],
  gen:(r,seg)=>({c1:pc(r).h,c2:pc(r).h,c3:r()<.7?'#fafafa':pc(r).h,high:r()<.25}),sub:p=>p.high?L('Bilekli model'):L('Günlük kullanım')},
 {id:'c_klasik',dept:'moda',name:'Klasik ayakkabı',art:'oxford',base:380,n:2,minL:1,brands:{eko:['Stepco'],orta:['Terra Leather'],luks:['Bellucio','Valtier']},ser:['Oxford','Derby','Loafer','Brogue'],
  gen:r=>({c1:pk(r,['#3b2416','#1b1410','#5a2e1a','#2a1d18','#6b3a20'])}),sub:()=>L('Hakiki deri')},
 {id:'c_ceket',dept:'moda',name:'Takım elbise',art:'garment',base:900,n:2,minL:1,brands:{eko:['Basik'],orta:['Urbano','Nordwear'],luks:['Valtier Couture','Maison Ardent']},ser:['Slim','Milano','Regent','Savile','Tokyo'],
  gen:r=>({kind:'ceket',c1:pk(r,['#1f2a40','#2b2b2e','#3a3f47','#4a3a2e','#1d2f2a','#5a5f66']),c2:'#f4f4f2',c3:pk(r,['#7a1f2b','#1f3c6b','#2e2e2e','#c9a227','#3a6b4a'])}),sub:()=>L('Takım + kravat')},
 {id:'c_mont',dept:'moda',name:'Mont ve kaban',art:'garment',base:520,n:3,brands:{eko:['Basik'],orta:['Nordwear','Urbano'],luks:['Valtier Couture','Arktis Lux']},ser:['Puffer','Parka','Trench','Alpine','City'],
  gen:r=>({kind:'mont',c1:pc(r).h,c2:'#d6d9de'}),sub:()=>L('Kışlık')},
 {id:'c_ust',dept:'moda',name:'Sweatshirt ve tişört',art:'garment',base:120,n:4,maxL:5,brands:{eko:['Basik','Mahalle'],orta:['Urbano','Kinetra'],luks:['Maison Ardent']},ser:['Essential','Club','Varsity','Logo','Studio'],
  gen:(r,seg,c)=>{ const col=pc(r); return {kind:r()<.5?'hoodie':'tisort',c1:col.h,c2:lumC(col.h)>.6?'#1b1d22':'#f4f4f4',mark:c.brand.split(' ')[0].toUpperCase().slice(0,8)}; },sub:p=>p.kind==='hoodie'?L('Kapüşonlu'):L('Pamuklu tişört')},
 {id:'c_canta',dept:'moda',name:'Çanta ve valiz',art:'bag',base:300,n:4,brands:{eko:['Packly'],orta:['Terra Leather','Urbano'],luks:['Bellucio','Maison Ardent','Valtier']},ser:['Tote','City','Voyager','Weekender','Atelier'],
  gen:r=>({kind:pk(r,['el','el','sirt','valiz']),c1:pk(r,['#7a4a2a','#1b1d22','#3a4a5a','#9aa6b6','#5a1e24','#c9a27a','#2e4a3a']),c2:'#d6a531'}),sub:p=>({el:L('El çantası'),sirt:L('Sırt çantası'),valiz:L('Kabin valizi')})[p.kind]},
 {id:'c_gozluk',dept:'moda',name:'Güneş gözlüğü',art:'glasses',base:200,n:3,brands:{eko:['Sunny'],orta:['Ravello'],luks:['Vesperra','Celestin']},ser:['Aviator','Wayfare','Riviera','Shield','Round'],
  gen:r=>({aviator:r()<.4,c1:pk(r,['#1d1f24','#c9a227','#6b4126','#8d939b','#5a1e24']),c2:pk(r,['#2e3d4f','#3a5a3a','#5a3a22','#1f2f55','#6a3fb5'])}),sub:p=>p.aviator?L('Pilot model'):L('Polarize cam')},
 {id:'c_parfum',dept:'moda',name:'Parfüm',art:'perfume',base:160,n:4,brands:{eko:['Mistral'],orta:['Oud & Co','Nordic Bloom'],luks:['Maison Ardent','Celestin','Aurelis']},ser:['Noir','Bleu','Oud','Ambre','Cedre','Vetiver','Santal'],
  gen:(r,seg,c)=>({shape:Math.floor(r()*3),c1:pk(r,['#e8b04b','#c2185b','#5aa9e6','#2e6b4a','#8a5a2b','#d9d2c0','#6a3fb5']),c2:pk(r,['#1b1b1b','#d6a531','#c9ced6']),mark:c.model.split(' ')[0].toUpperCase()}),sub:()=>L('100 ml · eau de parfum')},
 {id:'c_kolye',dept:'saat',name:'Kolye',art:'necklace',base:500,n:2,minL:1,brands:{eko:['Gümüşçü'],orta:['Lal Mücevher'],luks:['Celestin','Aurelis Joaillerie']},ser:['Damla','Yıldız','Pırlanta','Zümrüt','Safir'],
  gen:r=>({metal:pk(r,['altin','platin','rose','celik']),c1:pk(r,['#4fd1ff','#2ecc71','#e3434b','#ffffff','#6a3fb5'])}),sub:p=>L('{0} zincir',[phMetalName(p.metal)])},
 {id:'c_yuzuk',dept:'saat',name:'Yüzük',art:'ring',base:600,n:2,minL:2,brands:{orta:['Lal Mücevher'],luks:['Celestin','Aurelis Joaillerie']},ser:['Solitaire','Eternity','Halo','Vintage'],
  gen:r=>({metal:pk(r,['altin','platin','rose']),c1:pk(r,['#ffffff','#4fd1ff','#e3434b','#2ecc71'])}),sub:()=>L('Taşlı yüzük')},
 {id:'c_cuzdan',dept:'saat',name:'Deri cüzdan',art:'wallet',base:110,n:2,brands:{eko:['Packly'],orta:['Vello','Terra Leather'],luks:['Bellucio','Valtier']},ser:['Slim','Bifold','Card','Travel'],
  gen:(r,seg,c)=>({c1:pk(r,['#4a2c1a','#1b1d22','#5a1e24','#2a3448','#7a4a2a']),mark:c.brand.toUpperCase()}),sub:()=>L('Hakiki deri')},
 {id:'c_kalem',dept:'saat',name:'Dolma kalem',art:'pen',base:140,n:2,minL:1,brands:{orta:['Scriba'],luks:['Scriba Gold','Montrevaux']},ser:['Signature','Executive','Classique'],
  gen:r=>({c1:pk(r,['#16181c','#1f2f55','#5a1e24','#2e2e2e']),metal:pk(r,['altin','celik','platin'])}),sub:()=>L('Hediye kutusunda')},
 {id:'c_laptop',dept:'elek',name:'Dizüstü bilgisayar',art:'laptop',base:2400,n:2,brands:{eko:['Zenka'],orta:['Nexo'],luks:['Lumen']},ser:['Book','Air','Pro','Studio'],
  gen:r=>({c1:pk(r,['#c6cbd2','#2a2e35','#d9c7a8','#8d939b']),c2:pk(r,['#3d6bff','#ff7a59','#6a3fb5','#2ecc71'])}),sub:()=>L('Analizleri evde izle')},
 {id:'c_tablet',dept:'elek',name:'Tablet',art:'tablet',base:1200,n:2,brands:{eko:['Zenka'],orta:['Nexo'],luks:['Lumen']},ser:['Tab','Slate','Pad Pro'],
  gen:r=>({c1:pk(r,['#2a2e35','#c6cbd2','#d9c7a8']),c2:pk(r,['#ff7a59','#3d6bff','#2ecc71','#e985a8'])}),sub:()=>L('Kalem dahil')},
 {id:'c_kulaklik',dept:'elek',name:'Kulaklık',art:'headphones',base:280,n:3,brands:{eko:['Zenka'],orta:['Sonor'],luks:['Aurion']},ser:['Studio','Quiet','Bass','Air'],
  gen:r=>r()<.45?{art:'earbuds',c1:pk(r,['#f3f4f6','#1c1e22','#2f6bdc','#d8c6a8'])}:{c1:pk(r,['#20242b','#e9e4da','#1f2f55','#6b4126','#8d939b']),c2:pk(r,['#b8bec7','#d6a531','#1c1e22'])},sub:p=>p.art==='earbuds'?L('Kablosuz kulak içi'):L('Gürültü engelleme')},
 {id:'c_tv',dept:'elek',name:'Televizyon',art:'tv',base:1800,n:2,brands:{eko:['Visio'],orta:['Zenka'],luks:['Aurion']},ser:['55"','65"','75" OLED','85" OLED'],
  gen:r=>({c2:pk(r,['#ff9a5a','#5ad1ff','#ff6a9a','#ffd25a'])}),sub:()=>L('Maç özetleri dev ekranda')},
 {id:'c_konsol',dept:'elek',name:'Oyun konsolu',art:'console',base:1600,n:1,brands:{orta:['Arkon'],luks:['Arkon Elite']},ser:['One','Neo','X'],
  gen:r=>({c1:pk(r,['#f1f2f4','#1c1e22']),c2:pk(r,['#1b1d22','#e3434b','#2f6bdc'])}),sub:()=>L('2 kol dahil')},
 {id:'c_kamera',dept:'elek',name:'Fotoğraf makinesi',art:'camera',base:2200,n:2,minL:1,brands:{orta:['Optika'],luks:['Optika Pro','Vistaro']},ser:['M10','Z7','Alpha','Retro'],
  gen:r=>({c1:pk(r,['#1d1f23','#3a3f47']),metal:pk(r,['celik','siyah'])}),sub:()=>L('Paylaşımlarına profesyonel kalite')},
 {id:'c_drone',dept:'elek',name:'Drone',art:'drone',base:1400,n:1,minL:1,brands:{orta:['Skyra'],luks:['Skyra Pro']},ser:['Mini','Air','Cine'],gen:r=>({c1:pk(r,['#e9ebef','#2a2e35'])}),sub:()=>L('4K kamera')},
 {id:'c_hoparlor',dept:'elek',name:'Akıllı hoparlör',art:'speaker',base:220,n:2,brands:{eko:['Zenka'],orta:['Sonor'],luks:['Aurion']},ser:['Mini','Home','Max'],gen:r=>({c1:pk(r,['#2e3138','#e9e4da','#1f2f55','#6b2a3a'])}),sub:()=>L('Oda dolduran ses')},
 {id:'c_koltuk',dept:'ev',name:'Koltuk',art:'sofa',base:1200,n:2,brands:{eko:['Evim'],orta:['Nordhaus'],luks:['Casa Lusso']},ser:['Oslo','Bergen','Roma','Lima','Kyoto'],
  gen:r=>({kind:r()<.35?'berjer':'kanepe',c1:pk(r,['#8a6f5a','#2f4f4f','#5a5f66','#b9a58c','#6b1f2e','#1f2f55']),c2:'#3a2c22',c3:pk(r,['#e9d9c2','#f2c230','#e3434b'])}),sub:p=>p.kind==='berjer'?L('Berjer'):L('Üçlü kanepe')},
 {id:'c_lamba',dept:'ev',name:'Lambader',art:'lamp',base:180,n:2,brands:{eko:['Evim'],orta:['Nordhaus'],luks:['Casa Lusso']},ser:['Arc','Cone','Globe'],gen:r=>({c1:pk(r,['#f2c230','#f3f3f1','#1c1e22','#2e6b4a']),metal:pk(r,['altin','celik','siyah'])}),sub:()=>L('Sıcak ışık')},
 {id:'c_kahve',dept:'ev',name:'Kahve makinesi',art:'coffee',base:420,n:2,brands:{eko:['Kahvem'],orta:['Crema'],luks:['Crema Maestro']},ser:['Espresso','Duo','Barista'],gen:r=>({c1:pk(r,['#c4c9d0','#1c1e22','#c8202e','#efe6d2']),metal:'celik'}),sub:()=>L('Maç sabahı espresso')},
 {id:'c_bisiklet',dept:'spor',name:'Bisiklet',art:'bike',base:700,n:2,brands:{eko:['Velox'],orta:['Velox Sport'],luks:['Corsa Carbon']},ser:['City','Road','Gravel','E-Bike'],
  gen:(r,seg,c)=>({c1:pc(r).h,ebike:/E-Bike/.test(c.model)}),sub:p=>p.ebike?L('Elektrikli'):L('Karbon kadro')},
 {id:'c_scooter',dept:'spor',name:'Elektrikli scooter',art:'scooter',base:600,n:1,brands:{eko:['Volta'],orta:['Volta Pro']},ser:['S1','S3','Max'],maxL:4,gen:r=>({c1:pk(r,['#2a2e35','#f3f3f1','#2f6bdc'])}),sub:()=>L('30 km menzil')},
 {id:'c_dambil',dept:'spor',name:'Dambıl seti',art:'dumbbell',base:150,n:1,maxL:3,brands:{eko:['Forma'],orta:['Forma Pro']},ser:['10 kg','20 kg','32 kg'],gen:r=>({c1:pk(r,['#2a2d33','#c8202e','#1f2f55'])}),sub:()=>L('Evde güç antrenmanı')},
 {id:'c_kosubandi',dept:'spor',name:'Koşu bandı',art:'treadmill',base:1500,n:1,minL:1,brands:{orta:['Forma Pro'],luks:['Forma Elite']},ser:['Run','Pro','Smart'],gen:r=>({c1:pk(r,['#2a2d33','#5a5f66'])}),sub:()=>L('Kondisyonu evde koru')},
];

export function pk(r, a) { return a[Math.floor(r() * a.length)]; }
export function pc(r) { const c = PH_COLS[Math.floor(r() * PH_COLS.length)]; return { id: c[0], n: c[1], h: c[2] }; }
export function lumC(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; }

export function phMetalName(m) { const x = PH_METALS.find((a) => a[0] === m); return x ? L(x[1]) : ''; }
