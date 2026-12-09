# Primera visita (bienvenida)

Meta: que quien entra por primera vez diga "wow", se haga su personaje y su nombre, entienda qué es Gamemash en segundos y llegue a la casa sabiendo qué tocar. Vara: skill calidad-gamemash; transiciones a nivel portada. Probar siempre con `?intro` (fuerza la intro y el creador), en vertical, 840x360 y 360x840.

## Hecho
- **P1 La fachada despierta** — c_bnv_intro.js (BINT): noche y trazo, amanecer, ventanas con su juego, letras que caen, sacudida, puerta. Sonido sintetizado (suena tras el primer toque).
- **P2–P3 Cuarto y creador** — c_bnv_crea.js (BCREA) + MIPJ.abrir({escena}) en c_mipj.js: cuarto oscuro con foco, "¿Cómo quieres verte?", maniquí gris que toma color por pasos (Cuerpo, Pelo, Cara, Ropa), reacciones por código con AV.gesto, festeja y vuelve a la portada por la puerta.

## Rehacer
- (hecho en el paso 3: caída del techo y reacciones con clips)

## Pasos
| # | Paso | Esfuerzo | Necesita |
|---|------|----------|----------|
| 1 | [x] **Foco suave**: el cono se desvanece hacia el piso y se funde con el charco de luz, bordes suaves, polvo flotando en la luz. | low | — |
| 2 | [x] **Cara viva I**: ojos como piezas propias con hueso (cara.py / rig.py, reexportar); en el juego `AV.cara(p,{mira,emo})`: parpadeo (0.12 s cada 2–6 s, a veces doble) y mirada con saltos (en el creador te mira y sigue el dedo; en la mesa mira a quien juega). Los lejanos no parpadean. | high | — |
| 3 | [x] **Clips nuevos**: bajar de Mixamo (lista abajo), pasarlos al Rig con anim_retarget.py; caída del techo con aterrizaje en rodilla + polvo + golpe; levantarse al despertar; saludo, mirarse la ropa, tocarse el pelo, festejo, asentir. Quitar las reacciones por código. | medium | el usuario baja los FBX |
| 4 | [x] **Cara viva II**: cejas con hueso (sube, baja, ladea), párpado de piel que baja sobre el ojo (aburrido, sospecha, enojo), 3–4 formas por boca. Emociones = las de AV2D.CARAS (feliz, sorpresa, enojo, triste) para que 2D y 3D digan lo mismo. Antes: hoja de expresiones para aprobar. | high | paso 2 |
| 5 | [x] **Más ojos** en el creador (redondos, rasgados, entrecerrados, pequeños; todos negros sólidos, sin brillo). | medium | paso 2 |
| 6 | [x] **Nombre en gafete**: el personaje sostiene un gafete, lo que escribes aparece ahí, dado de nombres yucatecos; al confirmar saluda (clip). | medium | paso 3 |
| 7 | [x] **Qué es Gamemash + entrar**: 3 momentos de una línea (la casa con juegos, invitar con enlace, jugar con bots) con tu personaje caminando por un corte de la casa; luego Plano/Casa con la recomendada marcada. | medium | paso 3 |
| 8 | [x] **Avisos en la casa y menú de quien vuelve**: 3 avisos que se van al hacerlos ("toca una mesa", "invita aquí", "tú estás aquí"); en la portada, tu personaje grande que saluda y abre Mi personaje (adiós flechita). | medium | — |

Orden sugerido: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 (el 3 puede ir antes si ya están los FBX).

## Mixamo (paso 3)
Exportar cada uno: FBX Binary, **Without Skin**, 30 fps, sin reducción de cuadros; "In Place" donde exista. Guardar en `blender/anim_mixamo/`.
Falling Idle · Superhero Landing (o Hard Landing) · Kneeling Idle · Kneel to Stand (Standing Up) · Waving · Excited (o Victory) · Looking Down · Thinking · Head Nod Yes · Shaking Head No · Surprised · Idle (variantes para que no estén tiesos).

## ChatGPT Pro (dónde sirve)
- Referencias de expresiones en este estilo (ojos negros sólidos, serio, sin brillo) para la hoja del paso 4.
- Segunda opinión estética sobre capturas o videos de cada paso.

## Registro
- 8 dic 2026: P1 hecho. P2–P3 hechos (arreglado choque de nombre `esc` en la vista de MIPJ).
- 8 dic 2026: paso 1 (foco suave: cono con máscara cónica difusa, charco difuminado, polvo flotando).
- 8 dic 2026: paso 2 (c_av_cara.js AVCARA): los ojos se separan al cargar y cuelgan del hueso cabeza en un pivote tipo globo ocular; sin tocar Blender ni reexportar. AV.cara(p,{mira,emo,cam}); creador sigue el dedo, mesa mira a sus cartas o al del turno.
- 8 dic 2026: paso 3. FBX en blender/anim_mixamo/ (no se sube); anim_retarget.py lee Mixamo ('mx:Archivo') y exporta los gestos aparte en modelos/personaje/anim_gestos.glb (15 cuadros/s, ~360 KB, se carga al primer uso con AVG de c_av_gestos.js). Creador: cae (Falling Idle) con golpe y polvo, queda en cuclillas a media Hard Landing y al tomar cuerpo termina de levantarse; reacciones Presume/Enterado/Mira/Asiente/Gusto; final Aplaude + Saluda. Sin Kneel to Stand ni Excited: los cubren Hard Landing partida y Clapping. Falta: tocarse el pelo (no hay clip; hoy Presume).
- 8 dic 2026: paso 4 (c_av_emo.js AVEMO): feliz, sorpresa, enojo, triste, aburrido y sospecha como morph targets armados al cargar sobre Boca_*, Cejas_* y los ojos de AVCARA (sin Blender: las cejas suben, bajan y se ladean por forma, no por hueso; el párpado es el borde de arriba del ojo que baja recto o ladeado, reproyectado sobre la esfera de la cara). La boca lleva profundidad adelantada para no hundirse al doblarse. AV.cara(p,{emo,ms,fuerza}); los retratos 2D (AV2D.CARAS) usan las mismas formas + ladeo de cabeza. Puestas en el creador (cada reacción) y en la mesa (festeja, gana, pierde, castigo). Hoja para aprobar: ?caras (o AVEMO.hoja(cod,'3d')). Falta: aprobación del usuario.
- 8 dic 2026: paso 5: letra o del código (o1–o5: actuales, redondos, rasgados, entrecerrados, pequeños), AVCARA.FORMAS reproyecta la geometría del ojo sobre la esfera de la cara; grupo Ojos en Cara de Mi personaje; server.js acepta o opcional.
- 8 dic 2026: paso 6: paso Nombre al final del creador (esc.extra en MIPJ); gafete colgado del pecho (c_bnv_gafete.js BGAF) con "Hola, soy" y tu nombre, vaivén al escribir, dado de BIEN.rnd; Listo guarda cont_n y saluda. Va colgado (no en la mano): no hay clip de sostener.
- 8 dic 2026: paso 7: c_bnv_que.js (BQUE) al salir del creador: corte de 3 cuartos (juegos, enlace, bots grises), tu personaje camina entre ellos con una línea cada uno; toca adelanta, Saltar cierra; al final la opción recomendada de la portada late (pt-marca).
- 8 dic 2026: paso 8: c_bnv_avisos.js (BAVI) "Tú estás aquí", "Toca una mesa", "Invita aquí" en la casa 3D, uno a la vez, se van al hacerlos (bav_*; BAVI.reset()); esperan a la cortina. Portada: c_portada_pj.js (PPJ) personaje grande frente a la fachada que saluda y abre Mi personaje; sin flechita. Falta: avisos en el Plano 2D.
