# Revisión de técnica con cámara

Implementada el 10 de diciembre de 2026. Acceso desde **Asistente → Revisar técnica** y desde el ejercicio en curso. No modifica las ilustraciones, las series ni los registros.

La pantalla pide seleccionar una práctica y autorizar el análisis antes de abrir la cámara frontal o trasera. Muestra vista previa, puntos corporales, fase, ángulo proyectado, repeticiones estimadas e indicaciones breves. Detener, salir, retirar el consentimiento o pasar a segundo plano libera cámara y detector; regresar no reinicia la captura. Cerrar y detener permanecen fuera de la zona desplazable.

| Práctica sin carga | Vista | Señales disponibles |
| --- | --- | --- |
| Curl de pie | De perfil | Ciclos completos, balanceo, desplazamiento del brazo y ritmo |
| Sentadilla | De perfil | Ciclos completos y ritmo; no certifica profundidad ni alineación de rodillas |
| Elevación lateral | De frente | Ciclos completos, asimetría de brazos, balanceo y ritmo |

No existe evaluación genérica para todas las máquinas. Hay calibración inicial, confianza mínima, comprobación de encuadre, rechazo de varias personas y reinicio de ciclos incompletos tras perder seguimiento. Los umbrales son heurísticas de movimiento proyectado en 2D, no criterios clínicos validados. No se muestra una puntuación de «técnica correcta».

## Arquitectura y privacidad

`getUserMedia({audio:false})` captura en navegador seguro o WebView Capacitor. Android solicita CAMERA al iniciar, sin permiso de micrófono. La cámara es opcional como hardware para no impedir instalar el resto de la app en equipos sin cámara.

MediaPipe Tasks Vision **1.3.0**, Pose Landmarker Lite y WASM se distribuyen en `assets/pose/`. Un Worker módulo ejecuta inferencia CPU fuera del hilo de interfaz, con una imagen en vuelo como máximo y envío limitado a unas diez imágenes por segundo. La velocidad real depende del equipo. SHA-256 del modelo: `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`, comprobado durante el build. Las licencias y avisos Apache 2.0 están en la app.

Imágenes y coordenadas se procesan en memoria: no se graban, guardan ni envían. No hay descarga de modelos de postura durante la captura. Al detener, **Explicar mis observaciones** está disponible si hubo seguimiento suficiente. Gemma recibe un resumen acotado de métricas y señales conocidas; no ve vídeo ni imágenes. Su motor se libera durante el análisis y vuelve a prepararse al regresar al chat. Limpiar la conversación elimina ese contexto. La política de privacidad describe este uso; los datos del titular siguen pendientes antes de distribuir públicamente.

Para servidores con CSP, permitir `script-src 'self' 'wasm-unsafe-eval'`, `worker-src 'self'`, `connect-src 'self'` y `media-src 'self' blob:`. No hace falta `unsafe-eval` de JavaScript. Servir `.wasm` como `application/wasm`. Los recursos Apache se conservan sin ofuscar; los scripts propios usan la protección reproducible existente.

## Verificación reproducible

El [informe del 11 de diciembre de 2026](camara-validacion-2026-12-11.json) registra la ejecución aprobada: cinco casos de cámara por versión en Android 13 y 15, sin errores JavaScript; 52 comprobaciones generales por versión en Android 13–17. En Android 11 se verifica el aviso de WebView antiguo, sin presentar ese aviso como una prueba de cámara. La entrada de cámara Android es emulada y no representa una ejecución humana.

- `npm run test:technique`: ciclos y pérdidas con puntos sintéticos; cámara Chromium alimentada con fotografía oficial, detector real de 33 puntos, cero repeticiones en imagen estática, permisos denegados/tardíos, parada/reinicio y cuatro tamaños/temas. Es una entrada de cámara de prueba, no una ejecución humana.
- `npm run test:coach`: resumen acotado para el asistente, sin inventar ángulos ausentes, además de los flujos anteriores del chat.
- `npm run test:release`: inferencia real del Worker sobre una imagen vacía en distribución protegida, con CSP y sin conexión; debe devolver cero personas.
- `node tools/test_technique_native.cjs emulator-5554`: permiso Android, cámara emulada sin conexión, parada, Atrás y segundo plano. El workflow Android incluye API 33 y 35. Configurar una prueba no acredita su resultado: consultar su informe.

Estas pruebas no acreditan precisión biomecánica ni rendimiento en teléfonos físicos. Sigue pendiente evaluar vídeos autorizados de personas diversas, iluminación, ropa, oclusiones y ejecución revisada por profesionales antes de presentar la función como un corrector validado. Se respeta la preferencia de probar solo con emuladores.

Referencias: [Pose Landmarker Web](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web), [modelo BlazePose](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf), [Gemma 4](https://gemma.ai/models/gemma-4/). La entrada visual de Gemma no está activada: esta función combina detector continuo y explicación textual del resumen.
