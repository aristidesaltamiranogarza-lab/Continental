# Colonos 3D — plan por fases

Leer al retomar. Cada fase termina con vista previa para el usuario; no pasar a la siguiente sin su visto bueno.
Esfuerzo: el usuario trabaja en medium; la columna dice con qué esfuerzo correr cada fase (avisar antes de empezar).

## Estado (28 nov 2026)
- Hecho (fase 3 base): c_colonos3d.js (CO3, misma API que CO2; COU y COFX eligen tablero con COB()) y c_colonos3d_kit.js (CO3K: terrenos, mar, puertos, piezas, dados y mesa rectangular, todo con geometría).
  Mesa rectangular en la casa (FONDO), rivales sentados en lados largos y cabecera (MPJ) con sus cartas reales, dados desde el lugar de quien tira, tirada que levanta/apaga terrenos,
  interruptor 2D/3D (co3Toggle, localStorage co_3d) y botón Arriba en la barra. Probar: /prueba?g=colonos&n=4&fase=main (840x360 y 360x840).
- Al usuario le gustó la interfaz y el acomodo. No le gusta: la isla 3D (plana, poco detalle) y, en 2D, los íconos de recursos, poblado y camino.
- Esta máquina (hostname PC) es la laptop: aquí se modela en Blender.

## Fase A, primer intento y nuevo rumbo (28 nov 2026)
- blender/colonos_kit.py (`-- vista cycles [solo=juego,...]`, ~10 s por vista en Cycles → blender/colonos_vista/): 7 terrenos como bloques con acantilado en capas, mar con espuma, puerto, piezas y fichas, todo con primitivas. Veredicto del usuario: eso es la calidad MEDIO, no lo que busca. Último ajuste (espuma más suave, mina con vía de lado) aplicado sin re-renderizar.
- Lo que quiere: nivel diorama en miniatura que asombre (referencia: imagen IA de tablero con mucho relieve, luz cálida, tilt-shift; solo la sensación, no el look ni el nombre). Montañas como cordillera (no conos), tierra que pasa de monte a pasto/bosque/desierto.
- Se habló de terreno continuo generado por partida (JS) vs. losetas prehechas; se decidió (pendiente el visto bueno final para empezar): **generador de losetas en Blender** con lo que Claude hace bien (reglas, no escultura a mano):
  1. Relieve por código: ruido en capas + erosión simulada; el centro sube según el tipo, la orilla baja forzada a un borde común de pasto (caminos y poblados ahí), así cualquier par encaja. 2–3 variantes por tipo casi gratis.
  2. Reglas de qué va dónde: nieve por altura, roca en pendiente, pasto en valles, árboles donde es plano y verde, ovejas en praderas. Texturas CC0 (Poly Haven).
  3. Alta→baja: malla de millones de polígonos horneada (normales + AO) a una de pocos miles para celular.
  4. Luz cálida baja, AO horneado, gradación de color; en el juego tilt-shift y agua animada.
  5. Probar pronto en la mesa real del juego, no solo renders de Blender.
- Primer hito: una loseta de monte "héroe" junto a una de pasto, vista de cámara del juego y de cerca, y cargadas en el juego. Esfuerzo xhigh; el usuario estaba cerca de su límite semanal (quizá empezar tras el reinicio). Esperar 3–5 rondas de ajuste.

## Plan del generador de losetas (reemplaza A y B de la tabla de Fases)
Máquina: L = laptop (scripts, vistas Eevee/Cycles rápidas), P = PC (solo hornear con la GPU; llega por git, nunca .blend).
Script nuevo: blender/colonos_gen.py (`-- vista|hornear|exportar [tipo=monte,...] [var=1]`); colonos_kit.py queda como Medio de referencia.

| Paso | Qué | Esfuerzo | Máq. | Termina cuando |
|---|---|---|---|---|
| G0 | Base: rejilla hexagonal densa (radio 1), banda de orilla común (pasto plano a altura fija, ~15% del radio), mar de prueba, cámara igual a la del juego + una de cerca, render a colonos_vista/. | medium | L | Vista de una loseta plana con la cámara del juego |
| G1 | Relieve por código (numpy): ruido en capas + erosión térmica e hidráulica sencilla; perfil por tipo (monte cordillera alta, pasto lomas suaves); orilla forzada a la banda común. Semilla = variante. | high | L | Monte con cordillera creíble (no cono) y pasto ondulado, en vista de cerca |
| G2 | Materiales por regla: nieve por altura, roca por pendiente, pasto en valles, tierra en transición; texturas CC0 de Poly Haven mezcladas por máscaras. Luz cálida baja. | high | L | El monte "pasa" de nieve a roca a pasto sin costuras |
| G3 | Esparcido por regla: pinos/arbustos donde es plano y verde, rocas en pendiente, ovejas y cerca de piedra en pasto, entrada de mina con vía. Instancias, pocos modelos base. | medium | L | Loseta poblada sin cosas flotando ni en pendientes imposibles |
| G4 | **Hito héroe**: monte + pasto juntos (encajan por la orilla), vista de juego y de cerca. 3–5 rondas de ajuste con el usuario. | xhigh | L | El usuario aprueba el look |
| G5 | Alta→baja: malla de ~3–5 mil triángulos por loseta; hornear color+AO (+normales) de la alta a un atlas por loseta; árboles y ovejas siguen como instancias. | high | P | Baja horneada casi igual a la alta en la vista del juego |
| G6 | Al juego: exportar modelos/colonos/<tipo>_<var>.glb (KTX2 + glb_cuantizar.js); CO3 carga monte y pasto en Alto/Ultra y deja los demás con CO3K; medir FPS (840x360) y peso. | medium | L | Monte y pasto en la mesa real a 30 FPS parejos |
| G7 | Los demás tipos con el mismo generador: bosque, cerro, campo, desierto (+oro), 2–3 variantes cada uno; hornear todos de una vez. | high | L+P | 7 tipos en el juego, aprobados |
| G8 | Costa y mar en el mismo estilo: acantilado de la isla, bajos que aclaran, espuma; puertos, poblado, ciudad, camino, ladrón y fichas al nivel de las losetas. Menú de calidad (Medio/Alto/Ultra). | high | L+P | Isla completa en Alto aprobada; Medio sigue igual |

G0 hecho (28 nov 2026): blender/colonos_gen.py (`-- vista tipo=monte [n=96]`, ~7 s en Eevee → colonos_vista/gen_juego_*.png y gen_cerca_*.png). Loseta central del tipo + 6 vecinas de pasto; las orillas encajan sin costura. G1 llena relieve(tipo,var,x,y); alto() ya fuerza la banda a ORILLA.
G1 hecho (28 nov 2026): blender/colonos_relieve.py (numpy, sin bpy): ruido de gradiente, crestas en envolvente alargada (monte), lomas (pasto), erosión hidráulica con gotas en lotes de 2500 (lotes grandes cavan hoyos) + térmica; ~0.5 s por loseta a 256². Variantes con var=1..3. Color provisional por alto y pendiente (G2 lo reemplaza). Vista nueva `arriba`; sol más bajo (-9,-4,5). CO_ERO=0 apaga la erosión para comparar.
G2 hecho (28 nov 2026): blender/colonos_mat.py. Máscaras por vértice en numpy (alto relativo, pendiente, valle/cresta por curvatura) al atributo 'Msk' (R roca, G nieve, B tierra; pasto es la base; la banda de orilla queda pasto; el acantilado lleva su propio anillo, todo roca). Material: 4 texturas CC0 de Poly Haven a 1k (aerial_grass_rock, aerial_ground_rock, aerial_rocks_02 en proyección caja, snow_field_aerial), se bajan solas a blender/tex_colonos/ (fuera de git); mezcla por alto de textura (contraste por capa en CAPAS), tono por capa, pasto con segunda muestra girada contra la repetición y manchas grandes de ruido. Luz cálida baja: sol (-9,-4,3.4) #ffd8a6. Pendiente para G4: la repetición del pasto aún se nota en la vista del juego.
G3 hecho (28 nov 2026): blender/colonos_esparcir.py (ESP.poblar, lo llama armar(); CO_ESP=0 lo apaga). Candidatos al azar con pendiente, máscaras de G2 y alto relativo; reglas por tipo (monte: rocas en pendiente con roca, pinos y matas abajo en lo verde; pasto: ovejas en lo plano, matas, pocos pinos, cerca de piedra en arco que se corta en lo empinado; bosque y demás ya tienen regla base). Cada cosa mide el suelo bajo su huella: se apoya en el punto más bajo y se descarta si la huella pasa su tope de pendiente. Mina: boca en ladera (pendiente .55–1.3) mirando cuesta abajo, vía de 7 durmientes que sigue el suelo y carrito. Centro (r<.3) y banda de orilla libres. 9 mallas base, el resto instancias; render igual (~12 s).

G4 ronda 1 (28 nov 2026): el monte llena su loseta: media luna de crestas atrás (lejos de la cámara, que no gira) con estribaciones hasta la banda, claro al centro para la ficha de número y bosque al frente; suelo de monte con tierra y piedra a manchas (se distingue del pasto desde el juego). Pasto: lomas más marcadas, verde más fresco, coordenadas deformadas por ruido contra la repetición, manchas de tinte (fresco/seco), menos rayas de tierra; ovejas en 3 rebaños. Línea suave en el filo de cada loseta (alfa de Msk) para leer los hexágonos. Vista nueva `junta` (monte con pasto, por la orilla). Pendiente de la ronda 2 según el usuario: pinos y ovejas de primitivas contra un terreno fotográfico.
G4 ronda 2 (28 nov 2026): blender/colonos_props.py (PROP): pinos de 7–10 pisos de ramas caídas con orilla dentada (3 modelos), ovejas con lana en grumos, cara oscura, orejas y dos poses (de pie y pastando), matas en racimo y rocas con caras cortadas y musgo arriba; todo con color por vértice (Col) y un material con grano fino en coordenadas del objeto (en el juego: textura de detalle chica). Monte con 8 pinos chicos y la mitad de matas (el bosque es otra loseta). Vista nueva `detalle` (de muy cerca a un rebaño). Peso: pino ~1.4k triángulos, oveja ~2.2k; G5 necesita una versión ligera para la vista del juego. Variedad: 3 variantes por tipo, sin dos iguales juntas. Siguiente ronda: piedras de la cerca (parecen costales) y matas.
G4 ronda 3 (28 nov 2026): pinos y ovejas aprobados. Cerca de piedra seca (PROP.muro): tres hiladas de piedras únicas con caras cortadas, remate de lajas paradas, núcleo gris oscuro para que los huecos se vean como sombra y piedras caídas al pie (una malla por cerca, ~15k triángulos). Matas: 22–30 racimos dentados; mata_s con flores amarillas chicas. Mina (blender/colonos_mina.py): REL.tallar_mina elige el sitio (ladera mirando a la cámara) y talla el terreno antes de la malla: explanada al frente, pared de roca arriba de la boca y zanja bajo el túnel (así el relieve no cruza la boca); túnel que oscurece con un segundo marco adentro, marco de troncos con techito de tablas, rocas sobre la pared, vía con balasto, durmientes y tope, carrito de lámina oxidada lleno de mineral, escombrera y troncos apilados. Vistas nuevas `mina` y `muro`. Para G6: el carrito es abierto (en three.js, DoubleSide o caras de adentro).

### Antes de G5: tablero completo (decidido 28 nov 2026; el look de monte, pasto, pinos, ovejas, mina y cerca se queda)
Referencia de calidad: tableros 3D comerciales con losetas separadas (nivel, no copiar: nada de bloques de piedra ni banderines).
| Paso | Qué | Esfuerzo |
|---|---|---|
| M1 | La banda de orilla deja de ser pasto compartido: borde de pasto redondeado que baja a una franja angosta de sendero (tierra apisonada y grava) más baja, compartida entre vecinas; plazuela redonda en cada esquina de 3 losetas (poblados y ciudades). Como ya no se tocan, altura propia por terreno (campo bajo, monte alto). Toca ORILLA/BANDA en colonos_gen.py, mascara en colonos_relieve.py y la banda en colonos_mat.py. | medium |
| M2 | Ficha de número: disco grueso de madera clara sobre pie corto en el claro del centro, legible en 840x360; ladrón al lado. Prueba de mesa de ~7 losetas (monte y pasto reales + rápidas) con franjas, caminos, poblados, una ciudad (piezas de CO3K), fichas y ladrón; vistas juego y cerca. | medium |
| M3 | Paleta de los 7 terrenos en versión rápida (relieve + color, pocas piezas), juntos desde la cámara del juego: campo dorado, cerro barro rojizo, bosque verde oscuro, pasto verde claro, monte gris con nieve, desierto arena. | medium–high |
Luego revisión del usuario y G5. M1 hecho (REL.ALTO, SENDERO, LABIO, PLAZA en colonos_relieve.py; alfa de Msk = sendero, textura gravelly_sand). M2 hecho: colonos_mesa.py (ficha, ladrón, piezas de CO3K a escala .72 en plazuelas y franja), `colonos_gen.py -- vista mesa` → gen_juego_mesa.png (840x360) y gen_cerca_mesa.png. Siguiente: piezas (P1–P3), después M3 (hecho, ver abajo).

M3 hecho (28 nov 2026): blender/colonos_terrenos.py (relieve, máscaras y tinte; colonos_relieve.campo lo carga solo: PERFIL, ERO, INI y POST después de la erosión, con c.sitios ya aplanados) y blender/colonos_props_t.py (PROPT: árbol redondo, molino, paca, horno de botella, ladrillos, adobes, cactus, aserradero, tocón, canaleta, pepitas). Campo: parcelas Voronoi con surcos en el shader (atributo 'Sur': dirección e intensidad por vértice), tonos por parcela (atributo 'Tin'), bordos con árboles, molino atrás, pacas en la segada. Cerro: cerros con terrazas, cantera al frente con adobes, horno atrás con ladrillos. Bosque: pinos y hoja ancha densos, claro con aserradero y tocones. Desierto: dunas de cresta filosa, meseta y pináculo de arenisca. Oro: río con vega, cauce de grava, poza, canaleta y pepitas. Un material por terreno (CMAT.material(nom, tipo): capa propia en el canal G, TONO por capa). Decidido por el usuario: el borde redondeado ya no es pasto (los caminos separan): cada terreno lleva su suelo hasta el borde (monte tierra y piedra, oro tierra); solo el pasto queda verde. Vista: `colonos_gen.py -- vista paleta` → colonos_vista/pal_juego.png (840x360), pal_juegoG.png y pal_cerca_<tipo>.png. Revisión 1 del usuario (28 nov): el oro no se había pedido; rehecho como montaña con río: macizo de roca atrás a la izquierda, garganta abierta por la derecha con poza alta, cascada en tres saltos con espuma (color por vértice del agua) y peñascos en los rápidos, poza al frente, pepitas en la orilla. Cerro: cerros lisos y pocas terrazas anchas solo en parte. Campo: trigo en 3D (PROPT.trigo: matas de 6 tallos con espiga sobre la cresta de cada surco, una malla por loseta, ~3k matas / ~200k triángulos; G5 necesita versión ligera). Bosque: suelo con más pasto. Vista nueva `cascada`. Revisión 2 (oro): sin pozas redondas; el río nace angosto en una grieta del macizo con agua blanca, baja en cascada y se pierde angostándose entre peñascos; en los saltos el agua cubre la roca (z mínimo sobre el terreno). Siguiente: G5.

### Piezas: poblado, ciudad y camino (decidido 28 nov 2026, antes de M3)
Estilo aprobado: madera pintada mate. Cada pieza es un pequeño grupo de construcciones sobre una base redonda, no un bloque de un color.
- Muros de madera natural clara (#d8bf96, igual para todos los jugadores). Color del jugador en techos, base redonda y banderita. Banderita solo en la ciudad (en la torre); el poblado va sin ella (P1).
- Poblado: 2–3 casitas (chimenea, puerta y ventanas hundidas) con una cerca o empalizada de madera; pozo opcional; sin banderita.
- Ciudad: muralla baja de piedra con su puerta, torre o campanario y casa de dos pisos detrás; banderita en la torre. Más alta y llena que el poblado.
- Tamaño (28 nov): piezas 1.5 veces más grandes (TAM M = 1.5 en colonos_piezas.py) para distinguirse de lejos.
- Camino (28 nov, vuelta 2): color lleno para leerse de lejos. Tablas cruzadas pintadas del color del jugador (3 tonos), vigas del mismo color más oscuro, postes en las puntas; ancho .062×tamaño. Llega a la base de la pieza de cada punta y se sube un poco (BORDE/MONTA); sin pieza se queda cerca de la esquina, así que CO3 necesita una malla por largo (o estirar en x).
- Camino más largo: el mismo camino con barandal del color oscuro a los dos lados (silueta distinta de lejos). Se descartaron el empedrado teñido, la grava con cerca y las losas. En el juego el dueño cambia: CO3 tendrá que cambiar la malla de los caminos de esa cadena.
- Desde todos los ángulos: el 95% del tiempo se ven desde la cámara del juego (arriba y de frente), pero ninguna pieza puede tener huecos, caras faltantes ni formas raras atrás o a los lados. Al revisar cada vuelta: tomas de las 4 direcciones y desde arriba, no solo la de frente.
- De acuerdo con lo que ya hay: piedra de la muralla con el tono y textura de las rocas del monte (aerial_rocks_02), madera como la de la mina y la vía, nivel de detalle de pinos, ovejas y cerca de piedra; nada brilla.
| Paso | Qué | Esfuerzo |
|---|---|---|
| P1 | Boceto 2D (el usuario lo pidió primero en 2D; widget SVG en el chat): poblado con empalizada, ciudad con muralla de piedra, banderitas, camino con detalle y 2–3 opciones de camino más largo. Elegir. | low |
| P2 | (vuelta 3 hecha 28 nov: el usuario pidió mucho más detalle, estilo miniatura; colonos_casa.py: zócalo de piedra, cal con entramado de vigas, ventanas con marco y postigos del jugador, puerta de tablas, tejas sueltas en 3 tonos, torre con tejas, barriles y leña. Pendiente en P3: bajar polígonos para el juego) 3D en blender/colonos_piezas.py (ya existe la vuelta 1: una casita de un color, booleanos para puertas/ventanas, bisel con normales duras, veta de madera; TAM S/M/L = .85/1/1.2). `colonos_gen.py -- vista mesa` hace gen_piezas.png: una fila por tamaño (juego 840x360, poblado y ciudad de cerca). En la vuelta 1, M se veía chico desde el juego y L se leía mejor. | medium |
| P3 | (hecho 28 nov) Tamaño M=1.5; 6 colores (PCOL: azul, rojo, blanco, naranja, morado, amarillo; el café se perdía junto al oscuro). PZ.JUEGO / para_juego(): tejas en tramos por hilada, caballete de una pieza, sin biseles diminutos (poblado ~4.2k tri, ciudad ~6.2k, camino ~0.8k, largo ~1.3k) y AO horneado en el color de vértice 'ao' (osc .55). Vista: `colonos_gen.py -- vista mesa tam=M juego`. Falta en la fase B: exportar y que CO3 multiplique 'ao'. | medium |

Después siguen C–F de la tabla. Riesgos: la erosión en numpy puede ser lenta a resolución alta (empezar a 256², subir solo para hornear); si la alta→baja pierde mucho relieve, subir triángulos solo en monte.

## Dirección de arte (propia; referencias = nivel de calidad, no copiar)
- Cada terreno es un bloque alto de tierra que sale del mar: acantilado de roca en capas, borde de pasto que sobresale. Altura propia por terreno (campo bajo, monte el más alto).
- Escena por terreno: bosque (pinos y árboles redondos, aserradero), cerro (terrazas de barro, horno de ladrillo), pasto (ovejas, cerca de piedra), campo (surcos, molino, pacas),
  monte (picos con nieve, entrada de mina con vía y carrito), desierto (dunas, rocas, cactus), oro (río, pepitas) para expansiones.
- Mar turquesa profundo que aclara en los bajos, espuma blanca en cada costa. Puertos: muelle de madera, barco, letrero con la tasa.
- Fichas de número: discos de madera clara legibles desde la vista de la mesa. Piezas gruesas y redondeadas del color del jugador. Nada brilla.

## Calidades
- Decidido (28 nov 2026): Medio = el kit sencillo de Blender (blender/colonos_kit.py, fase B; Android débil/medio). Alto = la isla nueva detallada (colonos_gen.py, M3 + G5/G6; laptop sin GPU dedicada, iPhone recientes). La isla de código (CO3K) queda solo de respaldo mientras carga o si falla el GLB. Hecho (28 nov 2026): blender/colonos_kit_exporta.py → modelos/colonos/kit.glb (7 losetas, color en vértices, sin hornear, cuantizado 380 KB); c_colonos3d_glb.js (CO3G) lo carga y cambia la geometría de cada loseta en su lugar; ?co=codigo vuelve a CO3K. Falta: AO (cuando se pida hornear), puertos/piezas del kit y medir FPS en celular.
- Ultra: Alto + agua animada con espuma, trigo y árboles que se mecen, ovejas que caminan, humo, barcos que flotan, sombras más finas. Hecho (29 nov 2026, plan y registro en COLONOS_ULTRA.md): menú 2D/Medio/Alto/Ultra, `?cal=`, guardián que baja a Alto bajo 50 FPS; módulos CO3W (agua), CO3V (viento), CO3L (vida), CO3O (contacto, también Alto), CO3X (miniatura y tono); cada uno se apaga con `?u=no<cosa>`. Ultra nunca se elige solo en celular.
- Exigencia del usuario (28 nov 2026): el juego tiene que quedar MUY bien hecho, sobre todo en Alto y Ultra. Que se sienta vivo y "chingón": animaciones 3D con rebote y peso (dados que ruedan y chocan, piezas que caen y asientan con rebote, cartas que vuelan a la mano, ladrón que salta de loseta), efectos visuales (polvo al asentar, destello al producir, la loseta que produce se levanta y suelta sus recursos), sonido en cada acción (dados, madera al poner, monedas/cartas al cobrar, fanfarria al ganar) y transiciones suaves entre turnos y fases, al nivel de la portada (c_portada.js). Medio conserva lo esencial (rebote y sonido) sin efectos caros. Cada fase se cierra revisando esto, no solo que funcione.
- Se elige sola con la calidad de la casa (CALIDAD / c_movil.js MAX); se puede cambiar en el menú del juego. Topes solo en c_movil.js y c_fps.js.

## Fases
| Fase | Qué | Esfuerzo | Termina cuando |
|---|---|---|---|
| A | Vista previa en Blender: 7 terrenos (uno de cada tipo), mar con espuma, un puerto, poblado, ciudad, camino y fichas. Script blender/colonos_kit.py (`-- vista`) con una función por terreno; render desde la cámara del juego y de cerca. | high | El usuario aprueba el look (o pide cambios) |
| B | Kit completo: todos los terrenos (1–2 variantes), piezas de costa, puertos, poblado/ciudad/camino/ladrón. AO horneado, mallas juntas, árboles y ovejas como instancias. Exportar modelos/colonos/kit.glb (KTX2/cuantizado). CO3 lo carga en Alto/Ultra; Medio sigue con CO3K. Menú de calidad. Medir FPS en celular. | high | Isla Alta en el juego a 30 FPS parejos en un Android medio y la laptop |
| C | Vida (Ultra): agua con espuma que se mueve y bajos, trigo y árboles con viento (vertex shader), ovejas, humo de ciudades, barcos. | high | Vista previa en video/capturas aprobada |
| D | Movimiento: la isla sale del mar al empezar (terreno por terreno), cartas de la cosecha que vuelan en 3D del terreno a la pieza y a las manos del personaje, cámara que voltea al bot en su turno y regresa, momento del ganador, entrada/salida al nivel de c_portada.js. | medium | Todas las jugadas de COFX se ven en 3D sin cortes |
| E | 2D: íconos nuevos de recursos, poblado, ciudad y camino (vista previa antes de tocar el juego). | medium | Aprobados y puestos en 2D y en la interfaz |
| F | Pendientes de la base 3D: tocar en celular (taps vs arrastre), 360x840, la cabecera queda fuera de cuadro en horizontal (decidido 29 nov: se queda oculta, la isla no se achica), reacciones de MPJ (roba, festeja) (hechas 29 nov: CO3.reac; toque con dedo más tolerante). Falta: medir en celular real. | medium | Revisado en 840x360 y 360x840 |

## Notas técnicas
- Unidades: un terreno = radio 1 (COLD.geo, x→x, y→z); CO3 escala la isla por HS=.62 y la centra en la mesa. Mesa: hx, hz (medio ancho/largo del fieltro) salen del contorno de la isla.
- FONDO.pinta(R,CA,'colonos',{r,rt:r/MESA.CASA_S}): personajes y sillas a escala de la casa (k = CASA_S·FONDO.MII); patas al piso en -1.55·k.
- Cuidado: no meter en el encuadre (BOX) puntos de los personajes; achica mucho la isla.

## Para la PC: hornear el AO del kit (Medio) — 28 nov 2026
Todo el código ya está en gamemash-casona; en la PC solo se corre esto (no tocar código; si algo falla, avisar y no arreglar ahí).
1. `git switch gamemash-casona` y `git pull`.
2. `& "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python blender/colonos_kit_exporta.py -- hornear` (en PowerShell)
   (AO por rayos en CPU, 48 muestras, segundos; imprime "AO co_<tipo> medio ..." por loseta y "exportado ... kit.glb").
3. `node glb_cuantizar.js modelos/colonos/kit.glb --normales` (debe quedar en ~400 KB).
4. `git add modelos/colonos/kit.glb`, commit "Colonos Medio: kit.glb con AO horneado" y `git push` (solo ese archivo; la versión V='2' de c_colonos3d_glb.js ya está subida).
Revisar en el juego: /prueba?g=colonos&n=4&fase=main (rincones de árboles, rocas y repisas más oscuros; cimas sin manchas). ?co=codigo compara con la isla de código.
Contexto: el horneado de Cycles a vértices daba esquinas negras en estas caras planas, por eso el AO es propio (hornear_ao en colonos_kit_exporta.py: dist .25, osc .5, piso al ras del agua). Lo que falta después: puertos y piezas del kit, medir FPS en celular.

## Para la PC: G5, hornear la isla Alta — 28 nov 2026
Script listo y probado en la laptop con res 128 y 2 muestras: blender/colonos_g5.py. Usa colonos_gen.py como biblioteca (su main() ya va protegido con `__name__`). En la PC solo se corre esto; no cambiar código ahí, y si algo falla, avisar.
1. `git switch gamemash-casona` y `git pull`.
2. En PowerShell: `& "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python blender/colonos_g5.py -- hornear`
   Hace los 7 terrenos de la PALETA, a 1024 px y 128 muestras de AO, con la GPU (imprime "dispositivo GPU ..."). Si faltan las texturas de Poly Haven (blender/tex_colonos, no está en git), las baja solo.
   Para uno solo: `-- hornear tipo=monte`. Para más calidad: `res=2048`.
3. Revisar las texturas en blender/colonos_vista/g5_<tipo>.png: la cima del hexágono a la izquierda y la franja del acantilado a la derecha. Ver que no haya manchas negras ni huecos.
4. `git add modelos/colonos/alto/*.glb`, commit "Colonos G5: isla Alta horneada" y `git push`. Solo esos archivos.
Qué hace: la baja es la misma loseta con rejilla n=26 (4,368 triángulos; la alta tiene 99 mil). Las UV son propias. Se hornea de la alta a la baja: color (DIFFUSE, solo COLOR) × AO (alcance .2, con las piezas encima; mínimo .45) y normales en tangente.
Las piezas (pinos, ovejas, rocas, mina, cerca) no van en la textura: salen en el GLB como copias que comparten malla (bosque: 176 nodos, 10 mallas).
Cada GLB pesa ~500–800 KB con texturas WebP. Extra 'alto' en la loseta = REL.ALTO.
- Hecho en la PC: 6 terrenos subidos (2f957fd). Campo pesaba 10 MB (trigo: ~3 mil matas de 72 vértices). Arreglado: el trigo completo se hornea a color y normales, y al GLB va 1 de cada 5 matas, solo espigas (TRIGO_K en colonos_g5.py); debe quedar en ~1.3 MB. En la PC: `git pull` y `-- hornear tipo=campo`, luego `git add modelos/colonos/alto/campo.glb`, commit y push.
- Hecho G6 (28 nov 2026): c_colonos3d_alto.js (CO3A) carga modelos/colonos/alto/<tipo>.glb en calidad Completo (solo los tipos del tablero), una InstancedMesh por malla y tipo (loseta y piezas), cima a CO3K.TOP; sigue la tirada con CO3A.sync. ?co=kit o ?co=codigo lo apagan. Medido en la laptop 840x360: 30 FPS parejos en reposo; 6 GLB = 3.4 MB. Pendiente: campo.glb trae extras.alto como lista (en colonos_g5.py), CO3A lo saca del vértice central; medir en celular.

## G7: variantes — 28 nov 2026
- blender/colonos_g5.py acepta `var=1,2,3`: la 1 sigue siendo `<tipo>.glb`; las demás `<tipo>_<v>.glb`, y anota en modelos/colonos/alto/var.json cuántas hay por tipo. En la laptop (GPU OptiX) una variante a 1024 px y 128 muestras tarda ~33 s: se hornea aquí.
- CO3A (c_colonos3d_alto.js) lee var.json; vecinas del mismo tipo no repiten variante (elige por q,r), y bosque, pasto, campo y desierto además giran de 60 en 60. Monte, oro y cerro no giran: tienen forma con rumbo (macizo atrás, río, horno).
- Tomas para comparar: blender/colonos_vista/g7_variantes.png (filas: desierto, cerro, monte, bosque, oro, pasto, campo; columnas var 1–3). Campo, monte y pasto cambian mucho; bosque, cerro, desierto y oro solo en detalle (su forma grande es fija en colonos_relieve.py).
- Altura (28 nov): CO3A alinea todas las losetas por la orilla (en Blender está a .125 en todas; REF=.165), no por el centro: el monte quedaba .1 más abajo. La ficha del número se apoya en lo más alto del terreno bajo ella (r<.3) con un pie hasta lo más hondo; los aros de selección suben con ella (T.top). En el bosque se quitan los árboles a menos de .52 del centro (CLARO), que tapaban el número.

## Piezas nuevas en el juego (B parcial) — 28 nov 2026
- blender/colonos_piezas_exporta.py (`blender -b --factory-startup --python blender/colonos_piezas_exporta.py`, segundos) → modelos/colonos/piezas.glb; después `node glb_cuantizar.js modelos/colonos/piezas.glb --normales` (~190 KB).
- Cada pieza (poblado, ciudad, camino) son dos mallas con color de vértice = color del material x AO: `_f` fija y `_j` del jugador en gris (AO x tono); CO3P (c_colonos3d_piezas.js) pinta `_j` con el color del jugador. La piedra va de un tono (#8f8679).
- Camino de largo fijo (entre dos poblados). Poblado y ciudad x1.7 sobre TAM M en el juego (CO3P.ES; de lejos se perdían; probar otra con localStorage co_pzes). Falta: camino más largo con barandal, puertos, ladrón y que los fantasmas/lugares usen las piezas nuevas.

## Lo que falta de la mesa y la interfaz — 28 nov 2026
Tres pasos. Esfuerzo: bajo / medio / alto (alto = Blender u arte nuevo; avisar antes).
1. [x] Interfaz en un solo pase — medio
   - Barra de arriba: quitar los conteos sueltos (8, casa, 8, camino, 9) o darles ícono claro.
   - Bandeja de construir: costo con íconos de recurso, no puntos.
   - Mano: cartas en cero más chicas o escondidas.
   - Lugares de camino y ladrón con la misma ola que los de poblado.
2. [x] Mesa completa en Blender, un solo horneado — alto (hecho: blender/colonos_tablero.py `-- hornear` ~70 s en la laptop → modelos/colonos/tablero_base.glb y tablero_grande.glb; CO3T en c_colonos3d_tablero.js; la tasa va en una placa sobre la tablilla lisa; ?co=codigo vuelve al de código)
   - Marco de madera tallada que siga la forma de la isla.
   - Agua con profundidad (clara en la orilla, espuma, oscura al centro).
   - Puertos: muelle con barco y tablilla con la tasa e ícono del recurso.
   - Paño y canto de la mesa que combinen con las losetas.
3. [x] Íconos 2D (poblado, ciudad, camino, ladrón, 5 recursos, carta) — alto (hecho: modelos/colonos/iconos/*.webp 128 px; rico/pzs en c_colonos_ui.js, ladrón 2D en c_colonos2d.js)
   - Los genera el usuario con ChatGPT (hoja de íconos con fondo transparente); aquí se recortan a webp y se ponen en 2D, bandeja y barra. Vista previa antes de subir.
- Pospuesto: camino más largo con barandal.

## Mesa, 2D, cartas y sonido — 29 nov 2026
- Mesa 3D: cubierta de nogal (tablones con veta, filete de ébano y maple, rosa de los vientos en cada cabecera, estrellas en las esquinas) horneada con el AO del marco; banco (5 montones) y mazo de desarrollo junto a la rosa de la cabecera (CO3B); las cartas que se pagan o se cambian vuelan a sus montones.
- 2D: mar, marco y muelles salen del tablero 3D visto desde arriba (más oscuros que el render para no pelear con las losetas); piezas = íconos de las piezas 3D; fichas de madera; vista inclinada 24° y más cerca (encuadre de losetas y tasas; el marco puede cortarse). ?co=plano vuelve al 2D de vector.
- Cartas ilustradas en 2D y 3D (chica/ en la mano). Desarrollo con el marco de las de recurso y su sello; al comprar se voltea al centro y se va a tu mano; al jugarse sale del lugar de quien la juega.
- Sonido: grabaciones en modelos/colonos/sonidos (23 claves, lista.json); lo que falte se sintetiza (COSND). Falta: ambiente "mar".
