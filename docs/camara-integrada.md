# Revisión de técnica con cámara

Implementada el 10 de diciembre y ampliada el 11 de diciembre de 2026. Acceso desde **Asistente → Revisar técnica** y desde el ejercicio en curso. No modifica las ilustraciones, las series ni los registros.

La pantalla permite buscar por ejercicio o equipo, elegir una variante exacta, revisar su referencia rasterizada según el perfil guardado y autorizar el análisis. Desde la sesión se preselecciona el ejercicio cuando su identificador o nombre exacto es conocido; un nombre ambiguo, como «curl femoral tumbado o sentado», exige elegir la variante. No se utiliza el reconocimiento difuso de ilustraciones para elegir reglas. Los movimientos unilaterales requieren seleccionar el lado anatómico. Detener, salir, retirar el consentimiento o pasar a segundo plano libera cámara y detector; regresar no reinicia la captura. Cerrar y detener permanecen fuera de la zona desplazable.

El catálogo contiene **82 perfiles de entrenamiento y 11 de calentamiento**, además de las tres prácticas iniciales sin carga. El [informe por ejercicio](camara-catalogo-validacion.json) enumera identidad, equipo, familia, métrica, vista y correcciones permitidas. Hay 77 ejercicios de entrenamiento con conteo estimado del ciclo visible. En los calentamientos se cuenta la flexión suave de codos y el puente, se observa el tiempo de plancha y se ofrece guía para las ocho secuencias de rotación o movilidad restantes.

| Familia | Medición visible | Distinción relevante |
| --- | --- | --- |
| Curl / extensión de tríceps | Flexión del codo | Direcciones de ciclo opuestas; la estabilidad del brazo se calibra en su posición inicial, incluso elevada |
| Remo, jalón, face pull | Flexión del codo | El desplazamiento del brazo es intencional; no recibe la corrección de curl |
| Press de pecho / hombros | Extensión del codo | Preparación y postura según banco o máquina; no se mide rotación del Arnold |
| Sentadilla / prensa | Flexión de rodilla | No se penaliza la inclinación natural del torso ni se certifica posición de pies o pelvis |
| Extensión de piernas / curl femoral | Flexión de rodilla | La extensión empieza flexionada y el curl extendido; tumbado y sentado tienen posiciones distintas |
| Bisagra / puente / elevación de piernas | Ángulo hombro–cadera–rodilla | No se interpreta como curvatura lumbar; la bisagra permite inclinar el torso |
| Elevación lateral | Ángulo brazo–torso | Bilateral exige ambos lados; polea unilateral exige el lado elegido |
| Aperturas de pie / Pec Deck / aductores y abductores | Separación proyectada de manos o rodillas | Se usa una proporción, no grados; sentidos opuestos para apertura/cierre y control bilateral |
| Gemelos | Ángulo rodilla–tobillo–pie | Requiere ver también talón y punta; gemelos en prensa no se analiza como prensa de rodillas |
| Encogimientos | Distancia oreja–hombro normalizada | No confundir el identificador histórico rear-delt-shrugs con un encogimiento |

**Observación parcial sin conteo ni correcciones automáticas:** aperturas inclinadas con mancuernas, aperturas unilaterales en polea, pájaros con pecho apoyado, crunch en polea y crunch en máquina. Las tres primeras dependen de profundidad no observada de forma fiable; los crunches no pueden distinguir flexión de columna de bisagra con hombro, cadera y rodilla. Se conserva vista previa, guía específica y, donde corresponde, la medición proyectada claramente limitada. No se inventa un corrector 3D para completar una lista.

Cada perfil tiene una lista cerrada de señales permitidas. Hay calibración inicial, confianza mínima, comprobación de encuadre y posición inicial, rechazo de varias personas y reinicio de ciclos incompletos tras perder seguimiento. No se examinan automáticamente cable, polea, tensión, anclaje, eje de la máquina, presión del apoyo o contacto con el respaldo. Esas comprobaciones aparecen como preparación manual, separadas de observaciones medidas. Los umbrales son heurísticas 2D para reconocer un ciclo; no son objetivos de profundidad o amplitud que el usuario deba forzar. No se muestra una puntuación de «técnica correcta».

## Arquitectura y privacidad

`getUserMedia({audio:false})` captura en navegador seguro o WebView Capacitor. Android solicita CAMERA al iniciar, sin permiso de micrófono. La cámara es opcional como hardware para no impedir instalar el resto de la app en equipos sin cámara.

MediaPipe Tasks Vision **1.3.0**, Pose Landmarker Lite y WASM se distribuyen en `assets/pose/`. Un Worker módulo ejecuta inferencia CPU fuera del hilo de interfaz, con una imagen en vuelo como máximo y envío limitado a unas diez imágenes por segundo. La velocidad real depende del equipo. SHA-256 del modelo: `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`, comprobado durante el build. Las licencias y avisos Apache 2.0 están en la app.

Imágenes y coordenadas se procesan en memoria: no se graban, guardan ni envían. No hay descarga de modelos de postura durante la captura. Al detener, **Explicar mis observaciones** está disponible si hubo seguimiento suficiente. Gemma recibe un resumen acotado de métricas y señales conocidas; no ve vídeo ni imágenes. Su motor se libera durante el análisis y vuelve a prepararse al regresar al chat. Limpiar la conversación elimina ese contexto. La política de privacidad describe este uso; los datos del titular siguen pendientes antes de distribuir públicamente.

Para servidores con CSP, permitir `script-src 'self' 'wasm-unsafe-eval'`, `worker-src 'self'`, `connect-src 'self'` y `media-src 'self' blob:`. No hace falta `unsafe-eval` de JavaScript. Servir `.wasm` como `application/wasm`. Los recursos Apache se conservan sin ofuscar; los scripts propios usan la protección reproducible existente.

## Verificación reproducible

El [informe de la primera integración](camara-validacion-2026-12-11.json) registra cinco casos de cámara por versión en Android 13 y 15 y 52 comprobaciones generales por versión en Android 13–17. Ese informe corresponde al alcance inicial. La ampliación tiene su [informe del catálogo](camara-catalogo-validacion.json) y una ejecución nativa separada; no se debe atribuir la validación anterior a código nuevo. La cámara Android es emulada y no representa una ejecución humana.

La [validación de la ampliación](camara-ampliacion-validacion-2026-12-11.json), sobre `f356e5d`, aprobó los 93 perfiles con datos sintéticos, el selector y las referencias femeninas en navegador, el catálogo y el detector sin conexión en distribución protegida, y seis casos de cámara por versión en Android 13 y 15. Los flujos nativos seleccionaron extensión de cuádriceps, curl femoral sentado y jalón en polea, sin atribuir movimiento humano a la cámara emulada. También aprobaron 52 comprobaciones generales por versión en Android 13–17 y la regresión de conversación real sin conexión de Gemma. El informe conserva el SHA-256 del APK de pruebas correspondiente. Esto verifica funcionamiento y límites del software, no precisión biomecánica con personas reales.

- `npm run test:technique`: pruebas de los 93 perfiles con puntos sintéticos, ciclos, posturas estáticas, oclusiones y contraejemplos que impiden aplicar una corrección de otro ejercicio; cámara Chromium con fotografía oficial, detector real de 33 puntos, permisos denegados/tardíos, selector completo, referencias y cuatro tamaños/temas. Es entrada de prueba, no ejecución humana.
- `npm run test:coach`: resumen acotado para el asistente, sin inventar ángulos ausentes, además de los flujos anteriores del chat.
- `npm run test:release`: inferencia real del Worker sobre una imagen vacía en distribución protegida, con CSP y sin conexión; debe devolver cero personas.
- `node tools/test_technique_native.cjs emulator-5554`: permiso Android, cámara emulada sin conexión, parada, Atrás y segundo plano. El workflow Android incluye API 33 y 35. Configurar una prueba no acredita su resultado: consultar su informe.

Se inició además una [evaluación con videos humanos reutilizables](../research/README.md), con [comparación de reglas antes y después](camara-videos-reales-2026-12-11.json). Detectó un rechazo incorrecto del agarre bajo en remo sentado y una inversión de signo al reflejar aperturas o movimientos laterales. Las correcciones incluyen regresiones con coordenadas reales atribuidas y pruebas de invariancia. Los videos, las trazas completas y los rostros no se distribuyen en la app.

Estas pruebas no acreditan precisión biomecánica ni rendimiento en teléfonos físicos. Las grabaciones muestran baja cobertura con oclusiones, cámara móvil o personas al fondo; la detección de múltiples personas tampoco es infalible. Sigue pendiente una evaluación con protocolo de cámara fija, participantes diversos y errores etiquetados por profesionales antes de presentar la función como un corrector validado. Se respeta la preferencia de probar solo con emuladores.

Referencias: [Pose Landmarker Web](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web), [modelo BlazePose](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf), [Gemma 4](https://gemma.ai/models/gemma-4/), [remo en máquina, ACE](https://www.acefitness.org/resources/everyone/exercise-library/168/seated-row/), [extensión de rodilla, Mayo Clinic](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/knee-extension/vid-20084686), [press de pecho, Mayo Clinic](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/chest-press/vid-20084687), [prensa, Mayo Clinic](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/leg-press/vid-20084684). Estas guías respaldan distinciones de movimiento y preparación; no validan los umbrales de nuestro detector. La entrada visual de Gemma no está activada: recibe un resumen textual, con guía manual y mediciones identificadas por separado.
