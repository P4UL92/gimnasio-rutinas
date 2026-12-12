# Evaluación de movimiento humano — 11 y 12 de diciembre de 2026

Esta carpeta contiene herramientas de investigación. No se incluye en la aplicación. No es entrenamiento del modelo ni una validación clínica.

## Fuentes y reproducción

`real-motion-sources.json` conserva URL, autor, licencia, tamaño y SHA-256 de cada video público reutilizable. Los archivos y las trazas completas quedan en `.git/native-validation/real-motion/`; no se distribuyen como imágenes de ejercicios. Las fuentes wger de Goulart y las demostraciones de Your Move utilizan CC BY-SA 4.0. Se conserva por separado la licencia de cada archivo de Commons. Las coordenadas derivadas en `real-motion-landmarks.json` se ofrecen bajo CC BY-SA 4.0 con atribución por muestra; esta licencia se aplica a esos datos, no reemplaza la licencia del código.

```powershell
node research/fetch_real_motion.cjs
node research/audit_real_motion.cjs
node research/compare_real_motion.cjs
node tools/test_technique_real_motion.cjs
```

Para la ampliación por segmentos, conservando separado el informe anterior:

```powershell
$env:RENDO_MOTION_BASELINE='7ce73f1'
node research/compare_real_motion.cjs
node research/compare_machine_preroll.cjs
```

La ampliación añade tres segmentos del mismo video de FitnessScape: prensa de 52 a 61,3 s, Hack de 16 a 28 s y gemelos en prensa de 64 a 73 s, además de otra toma de pushdown (wger 137). Son **15 clips de 13 archivos de video**, con 2.172 cuadros, no 15 participantes ni fuentes independientes. El [informe por segmentos](../docs/camara-maquinas-segmentos-2026-12-11.json) usa tiempos originales sin interpolación. La [prueba con calibración estática](../docs/camara-maquinas-preroll-2026-12-11.json) repite el primer cuadro doce veces antes de reproducir las detecciones reales: sus resultados se presentan aparte y no se atribuyen al clip sin preparación.

La máquina Hack tenía una puerta de postura propia de una sentadilla de pie, que rechazaba la inclinación fija del respaldo. Se permite postura vertical o inclinada, manteniendo un límite para rechazar cuerpo horizontal. El seguimiento aceptado pasa de 10 a 119 de 120 cuadros y se cuentan dos de los tres ciclos visibles; uno se pierde al faltar articulaciones a los 23,75 s. No se completa artificialmente ese ciclo.

En prensa, el título superpuesto coincide con una rodilla mal localizada a los 54,45 s, aunque MediaPipe informa confianza alta. Las variantes de prensa y Hack ahora suspenden la medición cuando la longitud proyectada de un segmento de pierna, normalizada por el torso, cae bajo el 60 % o supera el 180 % de su referencia calibrada. Es una heurística de calidad 2D ante acortamiento en perspectiva o deriva de puntos, **no un diagnóstico de mala técnica**. En la prueba de calibración estática se descartan cinco cuadros y el mínimo filtrado deja de caer a 40°; esto no valida como exactos los demás ángulos. El clip original de prensa sigue sin lograr calibración estable y no cuenta los tres ciclos visuales. No se reducen umbrales de flexión para maquillar esa falta de cobertura.

Las [coordenadas de regresión de máquinas](machine-motion-landmarks.json) proceden del video CC BY 3.0 de FitnessScape, con atribución por muestra. Las pruebas verifican postura inicial de Hack, rechazo de puntos incorrectos con alta confianza y recuperación sin conteos ni correcciones ficticios, también con imagen reflejada. Se mantiene el resultado de cinco ciclos del jalón con cámara fija. No se modifican las ilustraciones de la app.

**Hallazgo histórico y corrección:** wger 137 mostró puntos faciales con confianza alta donde no se veía una cabeza. La antigua expectativa de rechazar todo el cuerpo habría impedido analizar articulaciones visibles cuando no se necesita la cabeza. La [corrección actual](../docs/camara-cabeza-recortada.md) descarta todas las coordenadas faciales en los perfiles corporales y conserva sus cálculos de perfil. Solo las mediciones frontales que dependen de cabeza utilizan un verificador independiente y se suspenden si falta su confirmación. El [informe anterior](../docs/camara-verificacion-rostro-investigacion-2026-12-11.json) sigue documentando por qué se descartó imponer una puerta facial global; no invalida este uso frontal limitado. El [nuevo informe](../docs/camara-cabeza-recortada-2026-12-12.json) conserva controles positivos y negativos, paridad de geometría y ausencia de puntos de cabeza no verificados. No establece precisión clínica general.

La reproducción de esa corrección está en la documentación enlazada. `RENDO_TRACE_SUFFIX` conserva las trazas antiguas y `RENDO_FORCE_HEAD=1` permite comprobar el verificador sobre el video recortado sin confundirlo con una ejecución del perfil de encogimientos. La grabación adicional wger 129 es un control frontal de presencia: 83 cuadros con una persona y diez cuadros rechazados por varias detecciones. No se cuenta como un participante independiente del resto de videos de Goulart. El ensayo opcional `check_yunet.py`, con modelo MIT de OpenCV Zoo y checksum fijado, también quedó como investigación: su cobertura facial lateral no se usa para bloquear los perfiles corporales. YuNet no se distribuye con la app.

El comparador requiere el commit de referencia `6bf7c63` en el historial Git. La descarga falla si el servidor rechaza el acceso o cambia el checksum; no intenta eludir controles. El detector de producción analiza diez cuadros por segundo, reducidos a un máximo de 640 píxeles, en el mismo Worker usado por la app. Se guardan coordenadas, confianza, detecciones y salidas de las reglas. El comparador ejecuta las reglas anteriores y corregidas sobre exactamente las mismas detecciones. La cámara no se mueve mediante interpolación y no se inventan puntos ocultos.

## Inspección y etiquetas

La revisión visual es una comprobación geométrica realizada durante el desarrollo, **sin evaluación de un entrenador o profesional sanitario**. Un video de demostración no es una etiqueta experta de «técnica correcta». No hay un conjunto independiente de errores biomecánicos etiquetados que permita calcular precisión o sensibilidad de las alertas.

| Fuente | Observación visual relevante |
| --- | --- |
| wger 104, jalón | La cámara cambia de ángulo; hay oclusiones y personas al fondo. |
| wger 105, remo en polea baja | A 2,55 y 4,95 s se observa extensión del codo con agarre bajo: el brazo no está horizontal. Se usa para comprobar la admisión de la posición inicial, no para certificar técnica. Hay una persona al fondo que el detector no distingue en todos los cuadros. |
| wger 125, remo en máquina | Agarre amplio, toma posterior oblicua y cámara móvil. No justifica relajar el requisito de vista lateral. |
| wger 136, pushdown | Otra persona visible al fondo; la abstención por varias detecciones es el resultado esperado, no un acierto de corrección. |
| wger 139, tríceps por encima de la cabeza | Variaciones deliberadas de inclinación y presencia de otras personas. No se etiqueta automáticamente todo el movimiento como un error. |
| wger 158, abducción en máquina | Vista inicialmente oblicua, articulaciones ocultas y encuadre más cerrado al avanzar. El cuadro medible permite comprobar el signo al reflejarlo; no demuestra precisión del conteo. |
| wger 211, curl femoral tumbado | El detector pierde a la persona tumbada durante gran parte del clip. Se registra como baja cobertura; no se reducen las exigencias de confianza para ocultarlo. |
| wger 213, curl femoral sentado | Calibración parcial, movimiento visible y posterior recorte de cabeza/articulaciones. No hay ciclo completo aceptado por las reglas actuales. |
| Commons, jalón | Cámara fija y persona con ropa oscura sobre fondo claro. Se observan cinco ciclos completos y el sistema cuenta cinco; comparación visual posterior al resultado, sin etiqueta experta de técnica. |
| Commons, extensión de piernas | Cámara fija oblicua; el requisito lateral puede impedir medir. |
| Commons, errores de jalón | Cortes y anotaciones sobre escápulas/muñecas. Esas capacidades no están implementadas: las marcas del autor no son detecciones del sistema. La página de Commons indica revisión de licencia pendiente. |

El video completo de FitnessScape permanece excluido como una sola muestra: combina hack squat, prensa y gemelos. Solo se incorporan sus tres segmentos anotados, descritos arriba.

También se investigó un conjunto de Mendeley con etiquetas good/bad; su API respondió HTTP 403 al intentar obtener los controles y **no se usó ni se atribuyen resultados a ese conjunto**.

## Interpretación

El informe [de comparación](../docs/camara-videos-reales-2026-12-11.json) distingue cuadros medibles, seguimiento aceptado, detecciones de personas, repeticiones y observaciones. Una posición inicial aceptada aún puede estar esperando los 700 ms de estabilidad requeridos. Ausencia de alertas, falta de calibración y cero repeticiones **no equivalen a técnica correcta**.

La prueba determinista repite dos cuadros reales de remo durante 1,1 s para verificar que una posición sostenida pueda calibrarse. Es una prueba de postura estática, identificada como tal; no se suma a los cuadros de movimiento real ni a la precisión de correcciones. Las pruebas reflejadas y sintéticas comprueban invariantes matemáticos, no biomecánica clínica.

Queda pendiente una evaluación prospectiva con cámara fija, inicio según las instrucciones de la app, participantes diversos, errores concretos etiquetados por profesionales y sujetos reservados para evaluación independiente. No corresponde anunciar un porcentaje de precisión con esta muestra.
