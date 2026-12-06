// MCLA: estilo "juego de mesa de antes" de la edición Clásica (opción A de arte_ref/preview_juego.html, MERIDA_ARTE.md).
// Solo CSS sobre la interfaz de c_meridaui.js: c_meridaui pone html[data-med] = tema de nombres; aquí todo cuelga de [data-med=clasica].
// Panel de papel con filete, botones de imprenta con sombra dura, escritura con tabla punteada, marcador como hoja de cuentas.
(function(){
const P='html.mrui[data-med=clasica]',N=P+'[data-tema=noche]',INKN='#f3ead8',PAPN='#2b2620',AS="'Alfa Slab One',Rockwell,serif",FR="'Fraunces',Georgia,serif",INK='#1a1714',PAP='#fffdf7';
const GR="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .1 0 0 0 0 .08 0 0 0 0 .05 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const s=document.createElement('style');s.id='mclaCss';s.textContent=`
${P} .mu-hud{--mu-ink:${INK};--mu-sub:#5a4f45;--mu-line:${INK};--mu-card:${PAP};--mu-red:#c0392b;--mu-redd:${INK}}
${P} .mu-dockw,${P} .mu-sheet{background:${PAP} ${GR};color:${INK};border:0;border-top:2.5px solid ${INK};border-radius:6px 6px 0 0;box-shadow:0 -1px 0 ${PAP},0 -6px 18px rgba(0,0,0,.25)}
${P} .mu-dockw::before,${P} .mu-sheet::before{content:'';position:absolute;left:8px;right:8px;top:5px;border-top:1px solid ${INK};opacity:.55;pointer-events:none}
${P} .mu-h{font:600 17px/1.22 ${FR};text-transform:none;letter-spacing:0;color:${INK}}
${P} .mu-dk.bad .mu-h{color:#c0392b}
${P} .mu-big{font-family:${AS};font-weight:400}
${P} .mu-s{font-family:${FR};font-weight:600;color:#5a4f45}
${P} .mu-b{font:15px/1.1 ${AS};text-transform:uppercase;letter-spacing:.06em;border:2.5px solid ${INK};border-radius:3px;background:${PAP};color:${INK};box-shadow:4px 4px 0 ${INK};transition:transform .08s,box-shadow .08s}
${P} .mu-b:active{transform:translate(3px,3px);box-shadow:1px 1px 0 ${INK}}
${P} .mu-b.pri,${P} .mu-b.ok{background:#f2c14e;color:${INK};border-color:${INK};box-shadow:4px 4px 0 ${INK}}
${P} .mu-b.danger{background:#c0392b;color:${PAP};border-color:${INK};box-shadow:4px 4px 0 ${INK}}
${P} .mu-b.sm{border-radius:3px;font-size:12px;box-shadow:3px 3px 0 ${INK}}
${P} .mu-b small{font-family:${FR};font-weight:600;text-transform:none;letter-spacing:0}
${P} .mu-b[disabled],${P} .mu-b.off{box-shadow:2px 2px 0 rgba(26,23,20,.35);opacity:.55}
${P} .mu-pl{border:2px solid ${INK};border-radius:4px;background:${PAP} ${GR};color:${INK};box-shadow:3px 3px 0 rgba(26,23,20,.55);-webkit-backdrop-filter:none;backdrop-filter:none}
${P} .mu-pl.on{border-color:${INK};box-shadow:0 0 0 3px var(--pc),3px 3px 0 rgba(26,23,20,.55)}
${P} .mu-pl b,${P} .mu-pl strong{font-family:${AS};font-weight:400}
${P} .mu-tabs button{font-family:${AS};font-weight:400;letter-spacing:.06em}
${P} .mu-tabs button.on{color:#c0392b}
${P} .mu-in{border:2px solid ${INK};border-radius:3px;background:${PAP}}
${P} .mu-card{background:${PAP};border:2px solid ${INK};border-radius:4px;box-shadow:3px 3px 0 rgba(26,23,20,.4)}
/* escritura: papel con doble filete, cabeza del color del grupo, tabla punteada */
${P} .mu-deed{position:relative;background:${PAP} ${GR};color:${INK};border:0;border-radius:8px;padding:20px 20px 16px;font:600 13px/1.3 ${FR};box-shadow:0 2px 0 rgba(0,0,0,.25),0 14px 34px rgba(0,0,0,.45)}
${P} .mu-deed::before{content:'';position:absolute;inset:6px;border:2.5px solid ${INK};border-radius:4px;pointer-events:none}
${P} .mu-deed::after{content:'';position:absolute;inset:11px;border:1px solid ${INK};border-radius:2px;opacity:.55;pointer-events:none}
${P} .mu-dh{border:2px solid ${INK};border-radius:0}
${P} .mu-dh small{font:600 10px ${FR};letter-spacing:.2em}
${P} .mu-dh b{font:18px/1.05 ${AS};font-weight:400}
${P} .mu-deed td{padding:3px 2px;border-bottom:1px dotted rgba(26,23,20,.4)}
${P} .mu-deed td:last-child{font:14px ${AS};font-weight:400}
${P} .mu-deed tr.cur td{background:rgba(242,193,78,.55)}
/* resumen final: hoja de cuentas */
${P} .mfin{background:${PAP} ${GR};color:${INK}}
${P} .mfin-r{border-bottom:1px solid rgba(26,23,20,.25);font-family:${FR};font-weight:600}
${P} .mfin-r b{font-family:${AS};font-weight:400}
${P}[data-tema=noche] .mu-ib,${P}[data-tema=noche] .mu-cb{color:var(--ui-text);border-color:var(--ui-line)}
${P}[data-tema=noche] .mu-cb.on{background:var(--ui-text);color:var(--ui-sheet)}
/* de noche: papel oscuro y tinta clara (las escrituras siguen de papel: son cartas) */
${N} .mu-hud{--mu-ink:${INKN};--mu-sub:#c9b9a4;--mu-line:${INKN};--mu-card:${PAPN}}
${N} .mu-dockw,${N} .mu-sheet{background:${PAPN} ${GR};color:${INKN};border-top-color:${INKN};box-shadow:0 -1px 0 ${PAPN},0 -6px 18px rgba(0,0,0,.5)}
${N} .mu-dockw::before,${N} .mu-sheet::before{border-top-color:${INKN}}
${N} .mu-h{color:${INKN}}${N} .mu-s{color:#c9b9a4}
${N} .mu-b{background:${PAPN};color:${INKN};border-color:${INKN};box-shadow:4px 4px 0 #000}
${N} .mu-b:active{box-shadow:1px 1px 0 #000}
${N} .mu-b.pri,${N} .mu-b.ok{background:#f2c14e;color:${INK};border-color:#000;box-shadow:4px 4px 0 #000}
${N} .mu-b.danger{border-color:#000;box-shadow:4px 4px 0 #000}
${N} .mu-b.sm{box-shadow:3px 3px 0 #000}
${N} .mu-b[disabled],${N} .mu-b.off{box-shadow:2px 2px 0 rgba(0,0,0,.5)}
${N} .mu-pl{background:${PAPN} ${GR};color:${INKN};border-color:${INKN};box-shadow:3px 3px 0 rgba(0,0,0,.7)}
${N} .mu-pl.on{border-color:${INKN};box-shadow:0 0 0 3px var(--pc),3px 3px 0 rgba(0,0,0,.7)}
${N} .mu-tabs button.on{color:#ef7a5e}
${N} .mu-in{background:${PAPN};color:${INKN};border-color:${INKN}}
${N} .mu-card{background:${PAPN};color:${INKN};border-color:${INKN};box-shadow:3px 3px 0 rgba(0,0,0,.6)}
${N} .mfin{background:${PAPN} ${GR};color:${INKN}}
${N} .mfin-r{border-bottom-color:rgba(243,234,216,.2)}`;
document.head.appendChild(s);
})();
