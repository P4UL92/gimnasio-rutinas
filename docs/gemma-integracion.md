# Gemma 4 E2B en Rendo Fit

Gemma es parte de la aplicación Android: el motor se incluye en todas las compilaciones, «Asistente» es una pantalla de navegación principal y también se accede desde Hoy. No hay un interruptor de activación, módulo de Herramientas opcionales ni dependencia de AI Edge Gallery o de una app externa. El registro inicial lleva a la preparación del asistente.

## Preparación y uso

La primera preparación descarga el modelo dentro de la app, con progreso, pausa y reanudación. Son 2.588.147.712 bytes, aproximadamente 2,59 GB; conviene usar Wi-Fi y mantener la app en primer plano. La descarga se pausa al salir a segundo plano. El archivo permanece en almacenamiento privado excluido de copias de seguridad. Una descarga necesaria del componente no es una suscripción ni una activación opcional de la función.

Se fija la revisión `2e12bfd869b2962984f97a1f2a26807316d534cc` del [bundle LiteRT de Gemma 4 E2B](https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm). El hash esperado es `181938105e0eefd105961417e8da75903eacda102c4fce9ce90f50b97139a63c`. Se valida tamaño, rangos de reanudación y SHA-256 antes de ponerlo a disposición del motor. Una interrupción entre el renombrado final y el comprobante se recupera sin volver a descargar todo el archivo. No se aceptan rutas ni URL arbitrarias desde JavaScript.

Después de la preparación, las consultas se procesan localmente. No se envían el perfil, los registros ni las conversaciones a una API de inferencia. El motor usa un hilo de trabajo y dos hilos CPU para evitar bloquear la interfaz. La conversación permite detener una respuesta y limpiar su contenido; se conserva solamente durante la sesión. Al abandonar Asistente o pasar a segundo plano se libera el motor para reducir la presión de memoria.

## Funciones implementadas

- Consulta en español sobre la rutina, el calentamiento y el progreso registrado.
- Contexto estructurado con nombre, día seleccionado, ejercicios, cargas y unidades, series completadas, sesiones recientes y parte del catálogo.
- Respuestas progresivas desde LiteRT-LM, con estados de carga, errores y cancelación.
- Texto generado mostrado como texto literal, sin ejecutar HTML ni herramientas. El modelo no puede modificar cargas, rutinas, registros ni logros.
- Navegación y superficies adaptadas a los temas de la aplicación.

Esta integración inicial es conversacional. No implementa todavía identificación fotográfica de máquinas, valoración clínica ni conteo por cámara. La capacidad multimodal del modelo no equivale a tener esas funciones desarrolladas y verificadas en Rendo Fit.

## Requisitos y SDK

El AAR oficial exige Android API 24 o superior. La aplicación pasa a declarar ese mínimo y empaqueta `arm64-v8a` y `x86_64`; no se ofrece una compilación de 32 bits con una IA ficticia. El consumo y la velocidad dependen del dispositivo y de la memoria disponible; una versión Android compatible no garantiza rendimiento suficiente.

Se fija `com.google.ai.edge.litertlm:litertlm-android:0.19.1`. Se comprobó que 0.20.1 publica clases Java 25, incompatibles con el JDK 21 del proyecto. 0.19.1 se compila con la cadena actual y proporciona la API real de Gemma. La configuración está en `native/android/rendo-gemma.gradle` y se restaura al regenerar Android.

Para analizar correctamente los metadatos Kotlin 2.4 del SDK se migra a AGP 9.3.3 y Gradle 9.5.0, con checksum fijado para la distribución. Se conservan las interfaces Gradle que utiliza Capacitor 7 mediante `android.newDsl=false` y se desactiva la aplicación automática del plugin Kotlin porque cada dependencia conserva su configuración. El archivo ProGuard de plantilla se adapta al nombre admitido por AGP 9; esto no activa R8 ni la minificación nativa.

Fuentes: [SDK Kotlin/Android](https://developers.google.com/edge/litert-lm/android), [repositorio LiteRT-LM](https://github.com/google-ai-edge/LiteRT-LM), [modelo Gemma 4 E2B](https://huggingface.co/google/gemma-4-E2B-it). Se incluyen las licencias y avisos del SDK en `assets/licenses/`.

## Validación

`npm run test:coach` comprueba la interfaz con un puente simulado: cuatro tamaños/temas, preparación, progreso, pausa, error, contexto real, respuestas, limpieza y navegación. Esas respuestas simuladas no acreditan inferencia.

`npm run test:native-unit` comprueba la regeneración Android y el puente existente. La compilación local del APK protegido con LiteRT-LM 0.19.1 terminó correctamente; las pruebas generales web también aprobaron.

El flujo `Gemma real on Android` comprueba primero descarga HTTPS, pausa y reanudación reales desde la app. Luego transfiere por streaming los pesos fijados al almacenamiento privado de un emulador dedicado, para completar el archivo sin repetir toda la descarga a través de la red emulada. La app vuelve a verificar SHA-256, carga el motor y responde con el perfil real de prueba en modo avión. También se comprueba la liberación de memoria. Ese recorrido debe completarse antes de afirmar que la inferencia real está validada. No debe confundirse una compilación correcta con una respuesta del modelo.

La [ejecución real 48630616706](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48630616706), con el código de `a763e18`, aprobó diez casos, incluidos el cierre de Privacidad con Atrás, cancelación, nueva consulta posterior y liberación del motor. La respuesta inicial y la posterior a cancelar fueron «Tu nombre de usuario es Ana Gemma.», usando el perfil de prueba en modo avión. No se registraron errores JavaScript. Se utilizó AGP 9.3.3 / Gradle 9.5.0. Se corrigió una carrera entre el resultado del puente y el estado ocupado que podía dejar deshabilitado el envío después de cancelar. Una respuesta correcta sobre el perfil no certifica todas las recomendaciones que pueda generar el modelo.

La función se presenta en la interfaz como «Asistente personal»; los identificadores técnicos del puente siguen siendo `RendoGemma` y los créditos identifican el modelo real. Esta denominación no modifica los pesos ni su licencia. El borrador de privacidad y los pendientes de publicación se documentan en `docs/legal-produccion.md`.
