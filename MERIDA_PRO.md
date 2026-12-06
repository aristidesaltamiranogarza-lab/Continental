# Mérida en Venta: nivel Colonos — plan (4 dic 2026)

Meta: que Mérida se vea, suene y se sienta como Colonos (tablero horneado en Blender, piezas GLB, cartas ilustradas, sonidos grabados, jugadas animadas desde el registro, 2D = 3D visto desde arriba, Medio/Alto/Ultra) y que admita varios mapas.

## Qué falta comparado con Colonos (diagnóstico)
- Tablero: textura dibujada en canvas (c_merida3d.js:33), plana; Colonos usa cubierta horneada con relieve y luz (colonos_tablero.py). **Rehacer.**
- Piezas: casas y hoteles hechos con primitivas en código; solo las fichas son GLB (modelos/merida/fichas.glb). **Rehacer en Blender.**
- Cartas Suerte/Comunidad y escrituras: texto sobre canvas, sin arte. **Rehacer con arte.**
- Sonido: `sfx('tick'|'go'|'card')` sintetizado y genérico; Colonos tiene 25 grabados con variantes (c_colonos_sfx.js). **Rehacer.**
- Jugadas: animaciones repartidas (c_merida_anim, _ritmo, _dinero, _vuelta); Colonos las lee todas de G.log en un solo lugar (COFX). **Unificar.**
- 2D: tablero propio en HTML (c_merida2d.js); en Colonos el 2D es el 3D renderizado desde arriba (colonos_plano.py). **Rehacer igual.**
- Tamaño fijo: 40 casillas, 10 por lado, cárcel en 10 y cartas con `go:39`. **Generalizar (M0).**
- c_meridaui.js tiene 64 KB: lo que se toque sale a módulos chicos.

## Dos ediciones: Clásica y Mérida (decidido 4 dic)
Habrá dos versiones del juego y todo lo visual tiene que reflejarlo: casas, hoteles, cartas de Suerte y Comunidad, escrituras, esquinas del tablero, etc.
- **Mérida**: lo yucateco (casa con remate, hotel colonial de arcos, textos y arte de Mérida). Es lo hecho en M2.
- **Clásica**: el estilo tradicional del juego de siempre: casas verdes de dos aguas y hoteles rojos (las primitivas de house() en c_merida3d.js, que ya estaban), cartas y esquinas sin nada local. Nombres propios de estilo clásico (calles y avenidas genéricas inventadas): NO los del juego original (El Muelle, etc.), que son contenido de otro juego.
- Decidido: selector propio «Edición» en la sala (opción `ed`); al elegirla pone sus nombres, que se pueden cambiar aparte.
- Cada pieza o arte nuevo se hace en las dos ediciones (o se deja el hueco para la otra).

## Reglas para todos los pasos
- Mismas de COLONOS_ULTRA.md: Medio no cambia; Alto solo lo que cueste ≤0.3 ms; topes en c_movil.js/c_fps.js; RMo(); sin brillos en la mesa; cartas nítidas; módulos nuevos `c_merida_<cosa>.js` registrados en server.js y continental3d.html.
- Calidad compartida con Colonos: sacar `coCal()` a un módulo común (`c_cal.js`, `CAL.nivel()`), Colonos y Mérida lo usan.
- Verificar: `node --check`, `node tests/merida_bots.js` (más pruebas de mapas nuevas), `/prueba?g=merida&n=4`, 840x360 y 360x840, una captura.
- Arte nuevo (cartas, escrituras, ilustraciones): preview y aprobación antes de commit.
- Skills: casa-ui (toda UI), blender-core + blender-game-optimization + blender-texture-baking + blender-asset-qa (todo modelo y horneado), blender-export-pipelines (GLB web), threejs-animation y particle-system (FX), shader-glsl (solo si hace falta), dataviz (resumen final).

## M0. Mapas de cualquier tamaño y juegos de nombres — medium (hecho 4 dic)
1. [x] merida_data.js: `MAPAS` (orden de casillas) y `TEMAS` (nombres) independientes; `D.use({mapa,tema})` llena los mismos arreglos (board, gcol, hc, GR, cards). Precios y rentas de los mapas nuevos salen del precio (tabla del clásico).
2. [x] Cartas con destino relativo (`{g:fracción,i}`, `{r:n}`) y `{n}` en el texto.
3. [x] g_merida.js: `U(G)` antes de cada entrada; opciones `mapa`/`tema` (server.js acepta textos de `M.ops`).
4. [x] c_merida_geo.js (MGEO) para 3D, 2D, policía, ritmo y enfoque.
5. [x] Selector de Tablero y Nombres en la sala; `/prueba?g=merida&mapa=gran&tema=yucatan`.
6. [x] tests/merida_mapas.js: todas las combinaciones y dos salas con mapas distintos a la vez.
- Mapas: **Clásico 40**, **Gran Mérida 48** (12 por lado, 11 grupos, 3 servicios), **Exprés 32**.
- Nombres (sirven en cualquier mapa): **Mérida** (colonias), **Yucatán** (pueblos y playas), **México** (ciudades). No se usan los nombres del juego original (El Muelle, Carolina del Norte...): son contenido de otro juego.
- Exprés: rentas ×1.3 (`rx` en MAPAS) → ~57% de los turnos del Clásico (mediana 101 contra 181, 1000 partidas).
- Agregar un mapa: una línea `t:` en MAPAS (múltiplo de 4, esquinas go/jail/free/gtj en 0, L, 2L, 3L). Agregar nombres: 11 grupos de 3 en TEMAS.

## M1. Tablero horneado — high (hecho y aprobado 4 dic; marco de nogal)
1. [x] blender/merida_tablero.py: marco de madera con moldura, casillas en bajorrelieve (ranuras con chaflán), centro hundido. Una base por tamaño (32/40/48), no por mapa. Las esquinas ilustradas pasan a M3.3 (arte).
2. [x] Horneado (20 s los tres tamaños): `tablero_<n>_ao.webp` (se multiplica sobre boardTex en todas las calidades) y `tablero_<n>_nor.webp` (solo Alto/Ultra); `marco.glb` + `marco.webp` igual para todos. c_merida_tablero.js (MTAB); ?mtab=no lo apaga.
3. [x] Centro: placa en relieve bajo el logotipo (boardTex le fija el ancho: 1044 px) y marcos para los mazos; el banco (M2) va junto al mazo de Suerte.
- Termina cuando: captura aprobada en 3D Alto y Medio.

## M2. Piezas — medium (hecho 4 dic)
1. [x] Casas y hoteles en Blender (blender/merida_piezas.py → modelos/merida/piezas.glb; casa verde con remate, hotel rojo de arcos). Bajo polígono (336/656 triángulos, sin LOD) y una malla con color por vértice + un material por tipo (c_merida_piezas.js MPZ).
2. [x] Banco con pilas de billetes en el centro; MDIN vuela el billete desde/hacia el banco (impuestos, compras, Salida) y el banco brinca.
3. [x] Dados: los de Colonos (CO3K.dado/arriba) y su sonido dado_cae; el rebote sigue siendo el de Mérida.
4. [x] Mazos con grosor real y carta que vuela (ya estaba en c_merida_mazo.js).

## M3. Arte de cartas — medium (con ChatGPT)
0. [x] (4 dic) MERIDA_ARTE.md: hoja de estilo y prompts de las dos ediciones. Sigue la vista previa (3 escrituras por edición, 2 cartas) para aprobar.
1. [-] (decidido 4 dic) Escrituras SIN dibujos: se quedan con texto y franja de color. Antes: Escrituras: diseño propio, franja de color, ilustración chica del lugar (estilo único para las 28–36 colonias; hoja de estilo y prompt fijos en MERIDA_ARTE.md).
2. [x] (5 dic) Suerte y Comunidad en el juego: c_merida_carta.js (MSUE) con el diseño aprobado e ilustraciones en modelos/merida/cartas/. Antes: Suerte y Comunidad: personaje en panel redondeado + 1–2 objetos (regla de cartas del usuario), con CARTA2D.
3. [-] (5 dic) Esquinas: NO en blanco y negro; el usuario no quiere el tablero en B/N. Antes: Esquinas del tablero (M1) con el mismo estilo.

## M4. Sonido — low (con ElevenLabs)
1. [x] SONIDOS_MERIDA.md: 20 sonidos de los paquetes CC0 de Kenney (sin ElevenLabs); subasta, quiebra y gana sintetizados.
2. [x] c_snd.js (SND.crea): motor común; Colonos (COSND) y Mérida (MSND, suena las jugadas desde G.log) lo usan.

## M5. Jugadas desde el registro — medium
1. [x] c_merida_fx.js (MFXJ): lee G.log y dispara sonido + animación de cada jugada (martillo de subasta, rejas, escritura que vuela al comprador, quiebra, trato). MDIN, showCard, MANI.buy y la casa que cae siguen donde estaban; MFXJ.prueba(nombre) para verlas.
2. [x] Cámara viva (c_merida_camviva.js MCV) al seguir la ficha: en Alto y Ultra va adelante, baja y gira a medias hacia donde avanza; acercón al caer. Medio y reducir movimiento: como antes.

## M6. 2D desde el 3D — low
1. [x] (4 dic) `merida_tablero.py -- plano`: el marco visto desde arriba con su textura horneada → plano_marco.webp; c_merida2d.js lo pone alrededor del tablero y multiplica la misma oclusión de ranuras (tablero_<n>_ao.webp); ?mtab=no lo quita. Antes: blender/merida_plano.py: render cenital de la base horneada → `plano_<n>.webp`; c_merida2d.js lo pone de fondo y conserva su capa de interacción.

## M7. Elegir mapa y reglas en la sala — low
1. [x] Miniatura viva del tablero en el selector (c_merida_mini.js MMINI: casillas por grupo que entran escalonadas al cambiar, ficha que salta por la orilla). Se guarda en las opciones de la sala.
2. [x] Reglas opcionales como interruptores: Bote de Vacaciones y Partida con reloj ya están en la sala. Las demás ideas esperan a que el usuario elija cuáles.
3. [x] (5 dic) Reglas extra en la sala (D.RX en merida_data.js, reglas en g_merida.js, interfaz en c_merida_reglas.js MREG): tercer dado (Tricitaxi / Dado rápido: 1–3 o taxi al siguiente sin dueño), Hacienda (Mérida) / Rascacielos (Clásica) arriba del hotel (cuesta dos casas, renta 1.5x del hotel; hotel más grande en 3D), viajar entre rutas propias ($50), eventos por ronda (nortes/lluvias: renta ½ en un grupo; Noche Blanca/Día de feria: el dueño cobra $50 a cada quien), préstamo ($500, se pagan $600 al pasar la Salida), misiones secretas (+$300) y equipos por asiento con 4 o 6. Bots y pruebas en tests/merida_bots.js; probar con /prueba?g=merida&rx=tri,hac,via,eve,pre,mis,eq&n=4.

## Ideas de reglas y expansiones (para elegir)
- **Bote de Vacaciones**: impuestos y multas van al centro; quien cae en Vacaciones se lo lleva.
- **Dado del Tricitaxi** (tercer dado): avanza al siguiente sin dueño o al siguiente Va y Ven; acelera partidas.
- **Partida con reloj**: al acabar el tiempo gana el mayor patrimonio (bueno para Express).
- **Hacienda** (nivel arriba del hotel): con hoteles en todo el grupo; renta enorme, cara de construir.
- **Viaje en Va y Ven**: al caer en una ruta tuya, pagas $50 y saltas a otra ruta.
- **Temporada de nortes**: carta de evento que baja a la mitad las rentas de un grupo por una vuelta.
- **Hanal Pixán / Noche Blanca**: evento en que el dueño del grupo festejado cobra a todos.
- **Préstamo del banco**: dinero ahora, pagas con interés al pasar por la Salida.
- **Misiones secretas**: cada quien recibe un objetivo (tener 2 Va y Ven, un grupo completo de una zona); cumplirlo da dinero.
- **Equipos 2 vs 2** con dinero separado pero tratos sin costo entre compañeros.

## Orden recomendado
M0 (hecho) → Exprés más corto + M7.1 → M4 (barato y se nota mucho) → M5 → M2 → M1 → M3 → M6.

## Siguiente
"continúa el plan de monopoly" = seguir este archivo (Mérida en Venta, NO Monopoly Deal). Tomar el primer paso sin [x] del orden recomendado:
1. (hecho 4 dic) Exprés más corto y miniatura del mapa.
2. (hecho 4 dic) M4 sonidos y M5 completo.
3. (hecho 4 dic) M2 piezas.
4. (hecho y aprobado 4 dic) M1 tablero horneado. Sigue M3 (arte: avisar).
Pasos high (M1) y arte nuevo (M3): avisar antes y pedir aprobación del look.
5. (4 dic) SIN SUBIR: sombras de contacto (MPZ.pie/blob), luz más baja, hendiduras de casas y filetes (tablero rehorneado, V='4') están solo en local. El usuario pidió NO hacer commit ni push (reinicia Render) hasta que lo diga.
6. (hecho 4 dic, SIN SUBIR) a, b y c: selector Edición (D.ED, `ed` en OPTS/ops), TEMAS.clasica con calles inventadas, MPZ.casa/cambia devuelven null en Clásica. Sigue d) M3 (arte: avisar). También: Clásica sin textos locales (lema del tablero por juego de nombres, cartas con `tc`, servicios Luz y Fuerza/Agua Potable, mapa «Grande»).
8. (4 dic) M3 en curso: diseño de carta y estilo del personaje decididos; todo en MERIDA_ARTE.md «Decidido 4 dic». Archivos en arte_ref/ (sin commit).
7. (4 dic, SIN SUBIR) M6 hecho (marco y ranuras horneados en 2D); M7.2 cerrado. Falta solo M3 (arte con ChatGPT y aprobación) y elegir ideas de reglas. Antes: ediciones Clásica/Mérida. a) selector de edición en la sala (opción `ed` en M.ops como mapa/tema); b) MPZ.casa(hotel) usa las primitivas en Clásica y el GLB en Mérida; c) TEMA de nombres clásicos inventados; d) después M3 (arte) en las dos ediciones.

## Registro
- 4 dic: plan escrito; M0 hecho (mapas 32/40/48, nombres Mérida/Yucatán/México, selector en la sala). Decidido: no usar los nombres del Monopoly original.
- 4 dic: Exprés con rentas ×1.3 (~57% del Clásico); miniatura viva del mapa en la sala (MMINI). Sigue M4.
- 4 dic: M4 hecho con Kenney CC0 (20 sonidos) y motor SND común. Sigue M5.
- 4 dic: M5.1 hecho (MFXJ); arreglado hopMs que suponía 40 casillas.
- 4 dic: M5.2 cámara viva (MCV). Sigue M2.
- 4 dic: M2 hecho (casas, hotel y banco en Blender; dados de Colonos; billetes del banco). Sigue M1.
- 4 dic: M1 hecho (marco, ranuras y placa horneados; MTAB). Sigue M3.
- 5 dic: menú de la sala nuevo (c_merida_sala.js): se abre solo, ficha o al azar, básicas a la vista (hipotecas y construcción pareja prendidas) y «Más reglas» con «?»; x2 de renta siempre y fuera del menú; bote recibe la mitad de impuestos y multas y se ve con billetes en el centro (MBOT); miniatura del tablero arreglada (chocaba la clase .mc).
