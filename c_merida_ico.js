// MIC: íconos de trazo de Mérida en Venta (en lugar de emojis). Se suman a HZI.D, así sirven en HTML (MIC.h) y en canvas (HZI.draw).
(()=>{
Object.assign(HZI.D,{
 salida:'M20 12H6M11 6l-6 6 6 6',
 carcel:'M5 4h14v16H5zM9 4v16M12 4v16M15 4v16',
 playa:'M3 11a9 7 0 0 1 18 0zM12 11l-3 9M4 21h16',
 policia:'M4 10l8-4 8 4-8 3zM6 11v3c2 1.5 10 1.5 12 0v-3M5 18h14',
 suerte:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M9.5 9.5a2.5 2.5 0 1 1 3.8 2.1c-.8.5-1.3 1.1-1.3 2.1M12 16.8h.01',
 regalo:'M4 9h16v4H4zM5 13h14v8H5zM12 9v12M12 9C11 6 7 5 7 7.5S10 9 12 9c2 0 5-.5 5-1.5S13 6 12 9',
 recibo:'M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8h6M9 12h6M9 16h4',
 bus:'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12H5zM5 11h14M8 17v3M16 17v3M8 14h.01M16 14h.01M9 6h6',
 rayo:'M13 2L5 14h6l-1 8 8-12h-6z',gota:'M12 2C9 7 6 10 6 14a6 6 0 0 0 12 0c0-4-3-7-6-12z',flama:'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 1 3 2 4 1-3 1-6 1-9z',
 hotel:'M5 21V5h14v16M3 21h18M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4',
 llave:'M5 15a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M10.5 12.5L19 4M16 7l2.5 2.5',
 martillo:'M14 4l6 6-3 3-6-6zM12.5 8.5L4 17a1.4 1.4 0 0 0 3 3l8.5-8.5',
 billete:'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M6 10v4M18 10v4',
 puerta:'M6 21V4h9v17M3 21h18M12 12h.01M15 4l4 2v15',
 sombrero:'M3 16c0 2 18 2 18 0 0-1.3-4-2-4-2 0-5-2-8-5-8s-5 3-5 8c0 0-4 .7-4 2zM7 13c3 1 7 1 10 0',
 hamaca:'M3 5v15M21 5v15M3 7l3 4M3 7l3 6M21 7l-3 4M21 7l-3 6M6 11c3 6 9 6 12 0M6 13c3 3 9 3 12 0',
 perro:'M7 6C5 6 3 9 4 13l3-1M17 6c2 0 4 3 3 7l-3-1M7 6c1-1 3-2 5-2s4 1 5 2v7c0 4-2 7-5 7s-5-3-5-7zM10 11h.01M14 11h.01M11 15h2l-1 1.5z',
 gato:'M5 4l4 4h6l4-4v9c0 4-3 7-7 7s-7-3-7-7zM9.5 12h.01M14.5 12h.01M11 15h2l-1 1zM2 14h4M2 17l4-1M22 14h-4M22 17l-4-1',
 flamenco:'M5 11c0-2 2-3 5-3s4 1 4 3-2 3-5 3-4-1-4-3zM14 10c1-2 0-4-1-6s0-3 2-3 2 1 2 2M17 3l2 1-1 2M10 14v7M10 17l3-2',
 confidente:'M3 12a4.5 4.5 0 0 1 9 0 4.5 4.5 0 0 0 9 0M5 12a2.5 2.5 0 0 1 5 0zM14 12a2.5 2.5 0 0 0 5 0zM3 12v6M21 12v6',
 henequen:'M12 21c-2-3-5-5-9-5M12 21c2-3 5-5 9-5M12 21c-1-4-4-8-7-10M12 21c1-4 4-8 7-10M12 21c-.5-4-1.5-8-3-11M12 21c.5-4 1.5-8 3-11M12 21V3M12 6l-2-2M12 6l2-2',
 tolok:'M12 2c-1.5 0-2 1.5-2 3s1 2 1 3v6c0 2 .5 3 1.5 4s.5 3-2 4M12 2c1.5 0 2 1.5 2 3s-1 2-1 3v6M11 9l-4-2-1 2M13 9l4-2 1 2M11 14l-4 2-1-2M13 14l4 2 1-2',
 tricitaxi:'M3.5 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M15.5 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M6 17l4-7h6l2 7M10 10V5h8l1 5M13 10v7',
 panucho:'M3 14a9 4 0 0 0 18 0zM5 13c1-2 3-2 4-1s3 0 4-1 3 0 4 1 2 1 2 1',
 huipil:'M8 3L3 7l2 3 3-1v12h8V9l3 1 2-3-5-4c-1 2-3 2-4 2S9 5 8 3zM8 13h8M8 16h8',
 tren:'M7 3h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM5 10h14M10 6h4M8.5 13h.01M15.5 13h.01M8 16l-2.5 5M16 16l2.5 5M7 19h10',
 guayabera:'M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3-4 4zM10 12v8M14 12v8'});
const SQ={go:'salida',jail:'carcel',free:'playa',gtj:'policia',s:'suerte',c:'regalo',tax:'recibo',r:'bus'},UT={CFE:'rayo',JAPAY:'gota','Luz y Fuerza':'rayo','Agua Potable':'gota',CONAGUA:'gota',Gas:'flama','Gas LP':'flama'};
// rutas: Va y Ven con nombres de Mérida; trenes y estaciones en los demás
const rr=()=>window.MERD&&MERD.tema==='merida'?{i:'bus',n:'Va y Ven',u:'ruta',us:'rutas'}:{i:'tren',n:'Estación de tren',u:'estación',us:'estaciones'};
const sq=s=>s.t=='u'?UT[s.n]||'idea':s.t=='r'?rr().i:SQ[s.t]||'';
// esquinas en las cartas: dibujos propios, rellenos y de buen tamaño
const sv=b=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+b+'</svg>',K='stroke="#18201b" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const ESQ={
 go:sv(`<path d="M6 32 26 13v11h30v16H26v11z" fill="#c8402e" ${K}/><path d="M33 28h4v8h-4zM41 28h4v8h-4zM49 28h4v8h-4z" fill="#fff3e0"/>`),
 jail:sv(`<rect x="8" y="8" width="48" height="48" rx="7" fill="#e07a3c" ${K}/><rect x="16" y="16" width="32" height="32" rx="3" fill="#fff3e0" ${K}/><path d="M24 16v32M32 16v32M40 16v32M16 32h32" ${K} fill="none"/>`),
 free:sv(`<path d="M33 20 24 58" ${K} fill="none"/><path d="M8 26C14 10 44 4 58 18z" fill="#c8402e" ${K}/><path d="M20 22c5-9 15-14 22-14M33 20c2-6 5-10 9-12" stroke="#fff3e0" stroke-width="5" fill="none"/><path d="M8 26C14 10 44 4 58 18z" fill="none" ${K}/><path d="M6 58h52" ${K}/><path d="M10 58c6-6 16-6 22 0" fill="#e8c98a" ${K}/>`),
 gtj:sv(`<path d="M30 22h22v12H38" fill="#2d4a7a" ${K}/><circle cx="26" cy="38" r="16" fill="#2d4a7a" ${K}/><circle cx="26" cy="38" r="5" fill="#fff3e0" ${K}/><path d="M12 30C6 22 8 12 16 8" fill="none" ${K}/>`)};
// imagen de la casilla (la misma del tablero) para las cartas: '' si no tiene
const CO={go:'salida',jail:'carcel',free:'parking',gtj:'policia'},MD='modelos/merida/';
const art=(s,dk)=>{const D=window.MERD;if(!D)return '';const cl=D.tema!=='merida';
 if(CO[s.t])return 'data:image/svg+xml,'+encodeURIComponent(ESQ[s.t]);
 if(cl){if('csr'.includes(s.t)&&s.t.length==1)return MD+'clasico-ficha-'+s.t+'.png';if(s.t=='tax')return s.v===200?MD+'clasico-ficha-diamante.png':s.v===100?MD+'clasico-ficha-lujo.png':'';
  if(s.t=='u'){const k=({0:'luz',1:'agua'})[D.TEMAS.clasica.u.indexOf(s.n)];return k?MD+'clasico-ficha-'+k+'.png':''}return ''}
 if(s.t=='r')return MD+'vayven.webp?v=2';if(s.t=='s')return MD+'suerte.webp';if(s.t=='c')return MD+'comunidad.webp';
 if(s.t=='tax')return MD+(s.n=='Pago al SAT'?'sat':'predial')+'.webp';if(s.t=='u'&&/^(CFE|JAPAY|Gas)$/.test(s.n))return MD+s.n.toLowerCase()+'.webp';return ''};
window.MIC={sq,rr,art,h:(n,c)=>n?HZI.h(n,c):'',s:(s,c)=>{const n=sq(s);return n?HZI.h(n,c):''},draw:HZI.draw};
})();
