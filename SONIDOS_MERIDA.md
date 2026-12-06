# Sonidos de Mérida en Venta

Motor común: c_snd.js (SND.crea). Catálogo de Mérida: c_merida_sfx.js (MSND). Grabaciones en `modelos/merida/sonidos/` + `lista.json`; lo que no esté en la lista se sintetiza.

## Origen (4 dic 2026)
Paquetes CC0 de Kenney (casino-audio, impact-sounds, interface-sounds, rpg-audio). Convertidos con ffmpeg: mono 44.1 kHz, 96 kbps, sin silencio al inicio ni al final, pico a −3 dB.

| Clave | Cuándo | Archivo de Kenney |
|---|---|---|
| dados | tira (registro "tiró") | dice-throw-1..3 |
| dado_cae | el dado toca la mesa (2D) | die-throw-1..3 |
| paso | la ficha salta / policía llega | chip-lay-1..3 |
| paga / renta | paga renta o impuesto | handleCoins, chips-collide-1..2 |
| cobra | Salida, bote | chips-stack-1..3 |
| compra | compras (bandera nueva) | card-place-1..2 |
| casa / hotel | cae una casa / un hotel | impactWood_light / impactWood_heavy |
| martillo | gana la subasta | impactWood_medium_000 |
| carcel / sale_carcel | entra / sale | impactMetal_heavy, metalLatch |
| carta, voltea, mezcla, trato, hipoteca | cartas y tratos | card-slide, bookFlip, card-shuffle, card-shove, bookClose |
| toque, error, turno | interfaz | click_001..2, error_004, confirmation_001 |

## Solo sintetizados (falta grabación, opcional)
- subasta (abre), quiebra, gana (fanfarria de marimba).
- Fondo de plaza con trova lejana (clave `amb`): no existe aún; buscar en freesound.org con licencia CC0 `plaza ambience`.

## Agregar o cambiar uno
Copiar el .mp3 a `modelos/merida/sonidos/` y ponerlo en `lista.json` (`"clave":"archivo.mp3"` o una lista de variantes).

- policia.mp3: sirena al irse a la cárcel (rejas en c_merida_fx.js). Pixabay, "police siren" de dragon-studio (licencia de Pixabay), recortada a 2.9 s.
