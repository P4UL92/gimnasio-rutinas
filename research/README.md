# Evaluación de movimiento humano — 11 de diciembre de 2026

Esta carpeta contiene herramientas de investigación. No se incluye en la aplicación. No es entrenamiento del modelo ni una validación clínica.

## Fuentes y reproducción

`real-motion-sources.json` conserva URL, autor, licencia, tamaño y SHA-256 de cada video público reutilizable. Los archivos y las trazas completas quedan en `.git/native-validation/real-motion/`; no se distribuyen como imágenes de ejercicios. Las fuentes wger de Goulart y las demostraciones de Your Move utilizan CC BY-SA 4.0. Se conserva por separado la licencia de cada archivo de Commons. Las coordenadas derivadas en `real-motion-landmarks.json` se ofrecen bajo CC BY-SA 4.0 con atribución por muestra; esta licencia se aplica a esos datos, no reemplaza la licencia del código.

```powershell
node research/fetch_real_motion.cjs
node research/audit_real_motion.cjs
node research/compare_real_motion.cjs
node tools/test_technique_real_motion.cjs
```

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

El video de prensa de FitnessScape se descargó, pero se excluye del análisis: combina hack squat, prensa y gemelos. Analizarlo entero como un único ejercicio daría una referencia falsa.

También se investigó un conjunto de Mendeley con etiquetas good/bad; su API respondió HTTP 403 al intentar obtener los controles y **no se usó ni se atribuyen resultados a ese conjunto**.

## Interpretación

El informe [de comparación](../docs/camara-videos-reales-2026-12-11.json) distingue cuadros medibles, seguimiento aceptado, detecciones de personas, repeticiones y observaciones. Una posición inicial aceptada aún puede estar esperando los 700 ms de estabilidad requeridos. Ausencia de alertas, falta de calibración y cero repeticiones **no equivalen a técnica correcta**.

La prueba determinista repite dos cuadros reales de remo durante 1,1 s para verificar que una posición sostenida pueda calibrarse. Es una prueba de postura estática, identificada como tal; no se suma a los cuadros de movimiento real ni a la precisión de correcciones. Las pruebas reflejadas y sintéticas comprueban invariantes matemáticos, no biomecánica clínica.

Queda pendiente una evaluación prospectiva con cámara fija, inicio según las instrucciones de la app, participantes diversos, errores concretos etiquetados por profesionales y sujetos reservados para evaluación independiente. No corresponde anunciar un porcentaje de precisión con esta muestra.
