# Auditoría de imágenes y animaciones — 18 de noviembre de 2026

Repositorio: `P4UL92/gimnasio-rutinas`. Se ejecutaron `git fetch origin` y `git pull --ff-only origin main`: la carpeta ya coincidía con `64a8e18514a9a6e69151e931c16b34aa228fe5a0`. Se conservaron los cambios locales de prototipo.

## Correcciones

Se revisaron visualmente las 14 láminas originales de ejercicios y el sistema de calentamientos. Se generaron **25 láminas JPEG nuevas**, cada una con tres fotogramas de 512 × 512 en una fila de 1536 × 512. Están en `assets/sprites/verified/` y ocupan aproximadamente 1,93 MB en conjunto. Se utilizó la herramienta integrada `image_gen`; los prompts completos están en `exercise-media-prompts.json`.

| Problema encontrado | Corrección |
| --- | --- |
| El jalón estrecho cambiaba de barra a triángulo entre fases. | Triángulo y máquina constantes en los tres fotogramas. |
| La espalda en máquina mostraba un jalón con barra en polea. | Remo de agarre amplio con apoyo pectoral y palancas de máquina, acorde con la nota del ejercicio. |
| El remo en polea usaba un asiento y torre que sugerían otra máquina. | Polea baja frontal, banco y apoyos de pies visibles. |
| El press de hombros en máquina mostraba mancuernas. | Máquina con respaldo y palancas. |
| Los encogimientos usaban los vuelos posteriores. | Lámina propia de encogimientos con mancuernas. |
| Tríceps sobre la cabeza cambiaba a un empuje frontal. | Codos elevados y extensión de codos con polea detrás. |
| El peso muerto rumano parecía una sentadilla. | Bisagra de cadera; versiones separadas con barra y mancuernas. |
| Hip thrust guiado usaba una barra libre. | Multipower con barra acolchada y guías visibles. |
| Curl femoral y gemelos del sábado mostraban variantes tumbadas o de pie. | Láminas propias de ambas variantes sentadas. |
| Face pull y vuelos posteriores cambiaban de cámara. | Cámara y aparato constantes entre fotogramas. |
| Curl martillo confundía el agarre con un curl supinado. | Agarre neutro durante el recorrido. |
| Varios PNG de calentamiento no existían y otros eran diagramas mínimos de 128 px por fase. | Once láminas nuevas de calentamiento y reutilización de las secuencias correctas para aproximaciones. |
| Las reglas genéricas de hombro, pecho y polea ocultaban pasos específicos. | Catálogo compartido; búsqueda por el paso, sin añadir el grupo muscular del día. |
| La prensa inclinada podía confundirse con un press inclinado. | Regla de press de pecho restringida al movimiento correspondiente. |
| La animación interpolaba posiciones del fondo entre fotogramas. | Avance discreto con `steps(1)`, selección de fases y vista de las tres imágenes juntas. |
| Las hojas nuevas se aplastaban al usar proporciones antiguas. | Contenedores cuadrados para sus fotogramas, también en calentamientos y visor. |
| Los calentamientos no estaban precargados para uso offline. | Caché v15 con todas las nuevas láminas y URLs estables. |

Las variantes alternativas sin una lámina compatible muestran **«Sin referencia visual para esta variante»**. No se presenta una máquina o un movimiento distinto como demostración. Los ejercicios personalizados desconocidos tampoco reciben un press de hombros por defecto. Esta revisión cubre la rutina base y los calentamientos estándar; no incorpora imágenes para todas las sustituciones posibles ni para todos los ejercicios personalizados.

## Validación

- `npm test`: las 63 suites existentes y la nueva auditoría de medios finalizaron correctamente. `git diff --check`: sin errores.
- Revisión de las imágenes originales y de cada salida generada antes de su integración.
- Auditoría automática de los 36 ejercicios y 24 pasos de calentamiento de lunes a sábado.
- Verificación de existencia de archivos, firma JPEG real, dimensiones de las 25 láminas y cobertura en la caché offline.
- Pruebas de regresión para pecho, prensa, trapecio, variantes sentadas, equipo de las sustituciones y movimientos desconocidos.
- Verificación en `http://localhost:8080`: visor de hombros, selección de fases, vista de tres fases y calentamientos de pierna. Se confirmó el tamaño de 238 × 238 de los fotogramas de calentamiento y la reproducción con `steps(1)`.
- Las sesiones de prueba del navegador se cancelaron con cero series y sin registrar entrenamientos.

La suite anterior tenía un fallo de aislamiento reproducible también con el código de GitHub: las sesiones completadas en pruebas previas bloqueaban el movimiento muscular de la suite 42. Se limpió ese estado dentro del escenario de prueba. También se actualizaron las expectativas de las rutas antiguas de imágenes. No se ejecutaron empaquetados ni tareas Android.

Los prompts exactos de las 25 imágenes y su generador integrado están registrados en `exercise-media-prompts.json`. Los cambios quedan guardados en la carpeta local; no se realizó commit ni push.
