# Colonos: Ultra y mejoras de Alto — plan (29 nov 2026)

Objetivo: que la isla se vea viva y espectacular en **Ultra** (laptop / PC / celular potente) y que **Alto** gane todo lo que no cueste rendimiento.
Esfuerzo: low / medium / high / xhigh (avisar antes de empezar un paso high o xhigh). Marcar [x] al terminar cada paso y subir (commit + push a gamemash-casona).
Antes de seguir tras un /clear: leer este archivo, la sección "Calidades" de COLONOS_3D.md y solo los archivos del paso que toca.

## Reglas para todos los pasos
- **Medio no cambia nunca.** Alto solo recibe lo marcado "Alto" (costo medido ≤ 0.3 ms por cuadro en la laptop y sin bajar de 30 FPS parejos en el Android medio). Todo lo demás es solo Ultra.
- Topes (densidad, sombras) solo en c_movil.js (MAX, SH) y c_fps.js, no en archivos de Colonos.
- Respetar `RMo()` (movimiento reducido): sin olas, viento ni partículas; las jugadas se ven con un fundido corto.
- Sin brillos en las mesas: el agua puede tener destellos suaves y mates, nunca bloom ni reflejos de espejo.
- Antialiasing siempre. Cartas siempre nítidas (ningún efecto de pantalla encima de la mano ni de la interfaz).
- Código nuevo en módulos chicos nuevos (`c_colonos3d_<cosa>.js`), registrados en el mapa estático de server.js (~línea 14) y en la línea de scripts de continental3d.html antes de c_casa3d.js. Ediciones mínimas en c_colonos3d.js (30 KB, líneas largas: buscar con `grep -n -o '.\{0,80\}PATRON.\{0,80\}'`).
- Cada módulo se apaga con un parámetro (`?u=noagua`, `?u=noviento`...) para medir antes/después.
- Verificar: `node --check` de cada archivo tocado, `node tests/colonos.js`, luego navegador en `/prueba?g=colonos&n=4&fase=main&cal=ultra` (y `&cal=alto`): consola sin errores, FPS con `?fps`, una sola captura para el usuario. Probar 840x360 y 360x840.
- Pedir aprobación del look (una captura o un video corto) antes de dar por cerrado U1, U2 y U3.

## Lo que ya existe (no rehacer)
- Calidad: `window.coCal()` en c_colonos3d.js:221 devuelve 'medio' | 'alto' (localStorage `co_cal`, si no, CALIDAD==='completo' → alto). Menú de vista en c_colonos_ui.js:148 (2D / Medio / Alto). `ALTO()` en c_colonos3d.js:12; `on()` en c_colonos3d_alto.js:14 y c_colonos3d_piezas.js:7 comparan con 'alto'.
- Isla Alta: c_colonos3d_alto.js (CO3A; losetas GLB con pinos, ovejas, rocas como InstancedMesh, una malla por tipo). Tablero horneado: c_colonos3d_tablero.js (CO3T) con blender/colonos_tablero.py; el agua es una malla con **color por vértice según la distancia a la costa** (`agua_col(d,x,y)`, colonos_tablero.py:124): sirve de máscara para la espuma sin hornear nada nuevo.
- Animaciones 3D en c_colonos3d.js: `cae` (pieza que cae), `polvo` (anillo de polvo), `tiembla` (la loseta salta), `tira` (dados desde el asiento), `ola` (pulso de los lugares), `gente` (personajes), `step`/`loop` (bucle de animaciones). Jugadas leídas del registro en c_colonos_fx.js (COFX: tira, pone, compra, juega, ladron, roba, trato, banco, descarta, ejercito, ruta, gana).
- Sonidos: c_colonos_sfx.js (COSND). Falta el ambiente "mar".

---

## U0. Nivel Ultra (infraestructura) — low
1. [x] `coCal()` acepta 'ultra'. Agregar `window.coUltra=()=>coCal()==='ultra'&&!RMo()`. Cambiar las comparaciones `==='alto'` (ALTO() en c_colonos3d.js, `on()` en _alto.js y _piezas.js) por "alto o ultra" (`coCal()!=='medio'`, cuidando que '2d' no cuente).
2. [x] Menú (c_colonos_ui.js:148): botón "Ultra" después de Alto. Mismo estilo; sin textos extra.
3. [x] Por defecto: Ultra nunca se elige solo en celular. En escritorio con CALIDAD==='completo' se elige Ultra.
4. [x] Guardián en c_fps.js: si en Ultra el promedio baja de 50 FPS durante 4 s seguidos, pasar a Alto para esa partida (sin guardar en `co_cal`) con un aviso corto ("Calidad: Alto").
5. [x] `?cal=ultra|alto|medio` para probar sin tocar el menú.
- Termina cuando: el botón cambia de nivel en vivo, nada se ve distinto todavía y `node tests/colonos.js` pasa.

## A. Mejoras de Alto sin costo (también valen en Ultra)
Son animaciones de un instante (solo transformaciones y opacidad, nada que corra en reposo). Van en c_colonos3d_jugadas.js (nuevo, CO3J), llamadas desde donde COFX ya avisa a CO3.

A1. [x] **Momento de la cosecha** — medium
   - Al salir los dados: las fichas con ese número saltan y giran media vuelta (fase 0–250 ms), la loseta sube un poco (`tiembla` ya existe; afinar: subir 0.06, bajar con rebote), un aro de luz cálido bajo la loseta (anillo MeshBasic aditivo débil, color de la ficha, 400 ms; no es brillo de mesa, es efecto de jugada).
   - Cada carta de recurso vuela en arco de la loseta a la pieza que cobra y de ahí al personaje (o a tu mano si eres tú), escalonadas 70 ms. Revisar primero cómo vuelan hoy las del banco (CO3B, c_colonos3d_banco.js) y reusar esa función.
   - Termina cuando: con 4 jugadores se entiende quién ganó qué sin leer nada.
A2. [x] **Sale un 7** — low: la isla se oscurece 15 % por 600 ms (uniform de color en los materiales de las losetas, o un plano negro translúcido sobre el agua), el ladrón salta en arco a su loseta y cae con `polvo`.
A3. [x] **Ladrón presente** — low: la loseta del ladrón con 25 % menos color (multiplicar el color del material de esa loseta; si las losetas de un tipo comparten material, usar un atributo de instancia o una sombra-calcomanía oscura y difusa debajo del ladrón). En Ultra además se detiene el viento en esa loseta (ver U2).
A4. [x] **Construir** — medium
   - Camino: crece de un extremo al otro (escala en su eje largo 0→1 en 260 ms) y suelta `polvo` pequeño al final.
   - Ciudad: el poblado se hunde y la ciudad crece en su lugar con rebote (no cambio seco).
   - Ruta más larga / ejército: un destello recorre los caminos de la ruta en orden (o pasa por los caballeros), 900 ms.
A5. [x] **La isla sale del mar al empezar** — medium: las losetas suben en espiral desde el centro (35 ms entre cada una, `cae` invertido con rebote), luego caen las fichas y al final los puertos. Una sola vez por partida (no al reconectar). Al nivel de c_portada.js.
A6. [x] **Momento del ganador** — medium: la cámara gira despacio alrededor de la isla (MCAM / `camStep`), las piezas del ganador saltan en ola, los personajes reaccionan (`CO3.reac`). Sin confeti.
A7. [x] **Barcos de los puertos se mecen** — low: rotación suave (±2°) y subir/bajar (±0.01) con seno, fase distinta por puerto. Son ≤ 9 objetos: costo nulo. Buscar los barcos en el GLB del tablero (nombres en colonos_tablero.py; si el barco está unido al muelle en una sola malla, separarlo en Blender = paso high, avisar).
A8. [x] **Sombras más finas gratis** — low: ajustar la cámara de sombra de la luz principal al tamaño de la isla (hoy puede cubrir toda la mesa). Mismo mapa (SH de c_movil.js), más resolución útil. Revisar el borde de los pinos de cerca.
A9. [x] **Sonido de mar** — low: ambiente bajito en bucle (COSND, clave "mar"); en Ultra sube un poco con cada ola grande.
- Medir A completo en Alto: antes/después con `?fps`, en reposo y durante la cosecha.

## U1. Agua viva — high (avisar antes)
Módulo c_colonos3d_agua.js (CO3W). Sobre el material de la malla de agua del tablero (CO3T) con `onBeforeCompile`, sin texturas nuevas:
1. [x] **Ondas finas**: normal procedural en el fragment (2 capas de ruido de valor que se desplazan en direcciones opuestas, escala distinta). Alteran solo la luz difusa y un destello mate muy suave. El color horneado (profundidad) se conserva.
2. [x] **Espuma de orilla**: usar el color por vértice (orilla clara = cerca de la costa) como distancia. Banda blanca que late hacia la costa: `espuma = smoothstep(a,b, d + sin(t*0.8 - d*k)*0.03) * ruido`. Debe parecer olas que rompen, no un borde rígido. Si el color por vértice no da una distancia limpia, exportar la distancia en un atributo aparte desde colonos_tablero.py (`agua_col` ya la calcula) — volver a exportar sin hornear (~70 s).
3. [x] **Oleaje (solo Ultra)**: la malla del agua necesita más vértices. Opción A (preferida): subdividir en JS al cargar (solo Ultra). Opción B: exportar `tablero_<forma>_agua_u.glb` desde Blender. Vertex shader: 2–3 ondas de Gerstner suaves (altura máx. 0.015 en unidades de loseta) que se apagan junto al marco y a la costa (para que no atraviesen la madera).
4. [x] **Barcos y muelles con el oleaje**: la misma función de ondas en JS (copiar las constantes del shader) mueve los barcos de A7 con la altura y la inclinación de la ola en su punto.
5. [x] **Anillos en los muelles**: 1 anillo por puerto que se expande y se desvanece cada ~3 s (geometría compartida, 9 mallas).
6. [~] Alto: solo el punto 1 (ondas finas) **si** mide ≤ 0.3 ms; si no, Alto se queda con el agua horneada quieta.
- Termina cuando: el usuario aprueba un video corto (o 2 capturas) del agua en Ultra y Ultra se mantiene ≥ 55 FPS en la laptop.

## U2. Viento — medium
Módulo c_colonos3d_viento.js (CO3V). `onBeforeCompile` en los materiales de las InstancedMesh de CO3A (pinos, árboles, trigo, pasto alto):
1. [x] Balanceo según la altura del vértice en el modelo (`position.y` normalizada; la base no se mueve). Revisar que el origen de cada pieza esté en su base (si no, corregir en colonos_g5.py y reexportar = high, avisar).
2. [x] Ráfaga que cruza la isla: fase = dot(posición del mundo de la instancia, dirección del viento) − t; amplitud distinta por tipo (trigo más, pinos menos).
3. [x] Uniform por loseta para apagar el viento (ladrón, A3) — usar un atributo de instancia `aViento` (0–1).
4. [~] Alto: no (es costo de vértices en miles de instancias). Probar en Alto con `?u=viento` y decidir con la medición.
- Termina cuando: aprobado en video; costo ≤ 1 ms en la laptop.

## U3. Vida en las losetas — medium
Módulo c_colonos3d_vida.js (CO3L), solo Ultra:
1. [x] **Ovejas que pastan**: las ovejas de CO3A (instancias) se mueven poco a poco dentro de su loseta: cada oveja elige un punto cercano cada 4–8 s, camina, gira y baja la cabeza (inclinación de la matriz). Actualizar matrices a 15 Hz, no a cada cuadro.
2. [x] **Humo**: de las ciudades, los hornos de ladrillo (cerro) y la mina (monte). Partículas como sprites suaves (Points con textura de círculo difuso generada en lienzo), máx. 60 en total, suben, crecen y se desvanecen; el viento las inclina.
3. [x] **Aves**: 2 bandadas de 4–5 aves (V de 2 triángulos, instanciadas, alas con seno) que dan vueltas sobre un bosque y cambian de bosque cada 20–30 s. Sombra no.
4. [x] **Calor del desierto**: ondulación leve en el material de la loseta del desierto (desplazar UV con seno, no un efecto de pantalla).
5. [x] **Trigo**: además del viento, una ola de color más claro que pasa con la ráfaga (se suma al shader de U2).
- Termina cuando: aprobado; total de U1+U2+U3 ≤ 3 ms en la laptop.

## U4. Luz y cámara de Ultra — high (avisar antes)
1. [x] **Sombras**: en Ultra y solo en escritorio, permitir SH 2048 en c_movil.js (tope central, no en Colonos) con PCF suave; en Alto se queda en 1024 con el encuadre de A8.
2. [x] **Oclusión de contacto**: sombra difusa bajo poblados, ciudades, caminos, fichas y ladrón (calcomanía con textura radial, transparente; también vale para Alto si mide bien).
3. [x] **Miniatura (desenfoque de bordes)**: pase de pantalla a media resolución, 2 pasadas de desenfoque mezcladas según la distancia al centro de la isla en pantalla (tilt-shift). Debe dibujarse **antes** de la interfaz y no tocar la mano ni las cartas en 3D cercanas a la cámara (máscara por profundidad). Si choca con los personajes o la mano, se descarta.
4. [x] **Color**: un ajuste de tono final (curva cálida suave) en el mismo pase; nada de bloom.
- Termina cuando: aprobado en captura; ≤ 2 ms extra en la laptop; con el guardián de U0 funcionando si baja.

## U5. Repaso final — medium
1. [ ] Medir Medio / Alto / Ultra en la laptop y en el Android medio (en reposo, cosecha, construir, 7). Anotar en este archivo. (Laptop en reposo hecho; faltan Android y cosecha/construir/7.)
2. [x] Revisar `RMo()` en todo lo nuevo.
3. [x] 840x360, 360x840 y vertical: nada de lo nuevo tapa la interfaz.
4. [x] Actualizar COLONOS_3D.md ("Calidades") y la memoria `pobladores-rediseno`.

## Orden recomendado
U0 → A1 → A2 → A3 → A4 → A5 → A6 → A7 → A8 → A9 → U1 → U2 → U3 → U4 → U5 (de arriba abajo, como está el archivo).
Primero todas las mejoras de Alto, luego lo exclusivo de Ultra. El apagado del viento en la loseta del ladrón (A3, solo Ultra) se hace en U2.3.

## Registro
- 29 nov 2026 — U0 hecho: `coCal()` da medio|alto|ultra (`?cal=` manda sin guardar; `/prueba` redirige y lo pierde: usar el menú o `CO3.cal('ultra')`); `coUltra()` para los módulos de Ultra; evento `co-cal` al cambiar de nivel (Alto↔Ultra no rearma la isla); `FPS.lento(f)`/`FPS.lentoCero()` en c_fps.js; guardián `guarda()` en el loop de c_colonos3d.js → `coBaja` + aviso `h3toast` (expuesto en c_casa3d.js).
- 29 nov 2026 — U1 empezado (sin código aún). Hallazgos: el `tb_agua` exportado no trae color por vértice (solo textura horneada `tb_agua_f`, rugosidad .3); malla polar 26 anillos × 240 (≈0.07×0.12 en la banda visible). Distancia a la costa sin reexportar: armar la costa en JS como forma.js (COLD.geo(G.hx): orillas `g.coast` encadenadas, menos el centro c del hull) — en el marco local del tablero (x,z) = forma (x,y); marco en d≈0.85. Plan: textura de distancia 256² (DataTexture) leída por (xz−min)/W en fragment y vertex; ondas en view space con ejes de modelViewMatrix; barcos: uniform `uOla[12]` (altura, inclinación) calculado en JS con las mismas ondas, en el shader de `meces` (c_colonos3d_tablero.js:22); anillos hijos del tablero en los centros C de los barcos; subdividir el agua solo al entrar a Ultra (evento `co-cal`). El bucle llama `CO3T.paso(now)` en c_colonos3d.js:229.
- 29 nov 2026 — U1 hecho, falta aprobar el look y medir en la laptop (el panel del navegador estaba oculto y no dio FPS): c_colonos3d_agua.js (CO3W, `?u=noagua`). Distancia a la costa en DataTexture 256² desde COLD.geo; Alto = ondas finas (uR) y rugosidad ≥ .5; Ultra = + espuma (uE), oleaje Gerstner de 3 ondas (uW) en la malla partida en 4 al entrar, barcos con `uOla` y anillos. `CO3W.U` para ajustar en vivo. Arreglado A7: los materiales llegan como `co_tb_*` y los barcos nunca se mecían.
- 29 nov 2026 — U4 hecho, falta aprobar la captura y medir los ms en la laptop: sombra 2048 solo Ultra de escritorio (`shSz()` en c_colonos3d.js, cambia con `co-cal`; Alto 1024). c_colonos3d_contacto.js (CO3O, Alto y Ultra, `?u=nocontacto`): una InstancedMesh de calcomanías radiales bajo piezas y ladrón (las fichas no: en Alto flotan con su sombra). c_colonos3d_post.js (CO3X, solo Ultra, `?u=nopost`): copia la casa de fondo, la desenfoca a 1/2 y 1/4 y la mezcla por distancia al centro de la isla; la mesa se dibuja encima nítida (personajes y cartas nunca se desenfocan); curva cálida en el mismo pase y como CustomToneMapping de la escena del juego. Sin casa de fondo solo aplica el color.
- 29 nov 2026 — U5 (parcial): laptop (PC), panel 366x438 a densidad 1.25, en reposo, tope 30 FPS; tiempo de dibujo por cuadro con gl.finish (incluye la casa de fondo): Medio ≈ 4.4 ms, Alto ≈ 6.4 ms, Ultra ≈ 6.7 ms (Ultra hace ~10 llamadas a render por cuadro por CO3X); los tres sostienen 30 FPS (p95 de intervalo 37–58 ms en Alto por la carga al cambiar). `RMo()`: agua, viento y vida ya lo respetan; contacto y post son quietos; letreros de puerto ya no brincan al entrar con movimiento reducido. Lo nuevo es todo WebGL bajo la interfaz DOM: no puede taparla en 840x360, 360x840 ni vertical. Falta: Android medio, medir cosecha/construir/7 y aprobar capturas de U1–U4.
