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

## M1. Tablero horneado — high (hecho 4 dic, falta aprobar captura)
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
1. [ ] Escrituras: diseño propio, franja de color, ilustración chica del lugar (estilo único para las 28–36 colonias; hoja de estilo y prompt fijos en MERIDA_ARTE.md).
2. [ ] Suerte y Comunidad: personaje en panel redondeado + 1–2 objetos (regla de cartas del usuario), con CARTA2D.
3. [ ] Esquinas del tablero (M1) con el mismo estilo.

## M4. Sonido — low (con ElevenLabs)
1. [x] SONIDOS_MERIDA.md: 20 sonidos de los paquetes CC0 de Kenney (sin ElevenLabs); subasta, quiebra y gana sintetizados.
2. [x] c_snd.js (SND.crea): motor común; Colonos (COSND) y Mérida (MSND, suena las jugadas desde G.log) lo usan.

## M5. Jugadas desde el registro — medium
1. [x] c_merida_fx.js (MFXJ): lee G.log y dispara sonido + animación de cada jugada (martillo de subasta, rejas, escritura que vuela al comprador, quiebra, trato). MDIN, showCard, MANI.buy y la casa que cae siguen donde estaban; MFXJ.prueba(nombre) para verlas.
2. [x] Cámara viva (c_merida_camviva.js MCV) al seguir la ficha: en Alto y Ultra va adelante, baja y gira a medias hacia donde avanza; acercón al caer. Medio y reducir movimiento: como antes.

## M6. 2D desde el 3D — low
1. [ ] blender/merida_plano.py: render cenital de la base horneada → `plano_<n>.webp`; c_merida2d.js lo pone de fondo y conserva su capa de interacción.

## M7. Elegir mapa y reglas en la sala — low
1. [x] Miniatura viva del tablero en el selector (c_merida_mini.js MMINI: casillas por grupo que entran escalonadas al cambiar, ficha que salta por la orilla). Se guarda en las opciones de la sala.
2. [ ] Reglas opcionales como interruptores (ver Ideas).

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
4. (hecho 4 dic) M1 tablero horneado; falta que el usuario apruebe la captura. Sigue M3 (arte: avisar).
Pasos high (M1) y arte nuevo (M3): avisar antes y pedir aprobación del look.

## Registro
- 4 dic: plan escrito; M0 hecho (mapas 32/40/48, nombres Mérida/Yucatán/México, selector en la sala). Decidido: no usar los nombres del Monopoly original.
- 4 dic: Exprés con rentas ×1.3 (~57% del Clásico); miniatura viva del mapa en la sala (MMINI). Sigue M4.
- 4 dic: M4 hecho con Kenney CC0 (20 sonidos) y motor SND común. Sigue M5.
- 4 dic: M5.1 hecho (MFXJ); arreglado hopMs que suponía 40 casillas.
- 4 dic: M5.2 cámara viva (MCV). Sigue M2.
- 4 dic: M2 hecho (casas, hotel y banco en Blender; dados de Colonos; billetes del banco). Sigue M1.
- 4 dic: M1 hecho (marco, ranuras y placa horneados; MTAB). Sigue M3.
