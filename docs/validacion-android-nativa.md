# Validación Android nativa de Rendo Fit

Continuación de la auditoría del 8 de diciembre de 2026. El usuario autorizó las compilaciones y pidió continuar solo con emuladores.

## Actualización con el asistente integrado

La [ejecución 48709674958](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48709674958), código `7396980`, terminó aprobada: 52 comprobaciones en cada Android 13, 14, 15, 16 y 17, y el aviso de WebView antigua en Android 11. Esta compilación ya retira el documento separado de términos y conserva Privacidad y Licencias. En la ejecución anterior de Android 14 se leyó `102` antes de que WebView procesara el final de la entrada ADB; la captura posterior ya mostraba `102.5` y el cálculo correcto. La repetición aprobó. El test ahora espera el valor final antes de comprobarlo, sin omitir la validación decimal.

Con Gemma 4 E2B se exige API 24 y arquitectura de 64 bits; se empaquetan `arm64-v8a` y `x86_64`. La cadena actual usa LiteRT-LM 0.19.1, AGP 9.3.3 y Gradle 9.5.0. El APK y AAB de release compilaron; Lint registró cero errores y 19 advertencias. Las bibliotecas de LiteRT-LM tienen alineación ELF de 16 KB y el APK pasó `zipalign -c -P 16 4`. No se afirma que R8 esté activado ni que exista firma de producción.

La inferencia real de texto, con modo avión, pausa/reanudación de descarga, cancelación y nueva consulta se acredita por separado en [diez casos de Gemma](gemma-validacion-2026-12-10.json). No se cuenta como prueba de cámara ni de precisión de recomendaciones. La investigación y la prueba de postura de escritorio están separadas en [cámara y técnica](camara-tecnica.md).

La política permanece en borrador por falta de identidad y contacto del responsable. Se retiró el documento separado de términos de uso a petición del titular. Los apartados siguientes conservan la historia de la preparación anterior a Gemma; sus mínimos, advertencias y bibliotecas no describen por sí solos la compilación actual.

## Entorno y compilaciones verificadas

Se completó la instalación parcial existente y se configuró el SDK: JDK 21, plataforma Android 16/API 36, Build Tools 35.0.0 y 36.0.0, Platform Tools y emuladores Android 11/API 30 y Android 16/API 36.

En Windows se completaron correctamente:

- La compilación del APK de depuración.
- La compilación del APK de pruebas con JavaScript minificado y ofuscado.
- `assembleRelease`, `bundleRelease` y `lintRelease`, sin errores de compilación o de Android Lint.
- Las pruebas unitarias de preparación Android, recursos de iconos y puente de eventos/archivos.
- La batería de regresiones web existente.

Una compilación correcta no acredita por sí sola que todos los recorridos funcionen dentro de Android. Las pruebas unitarias del puente nativo simulan sus respuestas; la ejecución en un sistema Android se registra por separado.

## Correcciones durante la preparación

- La preparación encontraba un nombre antiguo en los recursos nativos. Ahora conserva «Rendo Fit» también en el acceso directo y la actividad.
- El generador anterior redibujaba y sobrescribía los iconos web después de copiarlos al paquete. Ahora deriva los recursos Android del logo existente y deja los dos iconos web intactos. Se verifican los PNG en cinco densidades.
- Se descubre automáticamente el SDK instalado en la ubicación estándar de Windows y se configura `ANDROID_HOME` para las nuevas terminales.
- Se conecta el botón Atrás mediante `@capacitor/app`: cancela el diálogo abierto, sale del entrenamiento conservando el progreso, vuelve al inicio y finalmente minimiza la app.
- Al pasar a segundo plano se guarda y pausa el cronómetro. Un TUT interrumpido no concede automáticamente una serie.
- JSON, CSV y PNG utilizan archivos de caché privada y el selector nativo de Android mediante Filesystem/Share. La cancelación y los fallos se comunican sin afirmar que se guardó un archivo. Las pruebas no seleccionan contactos ni envían archivos a terceros.
- Se sustituye `Object.hasOwn` por una comprobación compatible con motores WebView anteriores.
- La preparación acepta `--protected`; la compilación de release activa esa protección automáticamente. Los fuentes y las imágenes de ejercicios permanecen disponibles para mantenimiento.

## Ejecución en emuladores

Los emuladores locales de Windows no completaron el arranque dentro de los intentos observados: Android 16 con WHPX y Android 11 con distintas configuraciones. Se conservan sus registros de kernel y de ADB; esos intentos no se cuentan como recorridos aprobados de la aplicación. Se probó también Emulator 36.1.9 del [archivo oficial de Google](https://developer.android.com/studio/emulator_archive), con su checksum verificado, separado de la instalación actual.

El flujo [Android native validation](../.github/workflows/android-native.yml) prepara una matriz en Ubuntu/KVM para API 30, 33, 34, 35, 36 y 37. Instala el APK protegido en AVD dedicados y usa el [controlador Android de Playwright](https://playwright.dev/docs/api/class-androiddevice) para interactuar con la WebView instalada.

El recorrido comprueba registro, teclado real y botón Atrás, calentamiento, serie, persistencia al terminar el proceso, rotación Android, veinte ventanas en día/noche, controles recortados y superficies del tema, archivos JSON/CSV/PNG y selector Android, arranque en modo avión y decodificación de las 186 láminas sin conexión. También comprueba que Atrás no se duplique después de recargar la WebView. Guarda resultados y capturas; únicamente limpia datos de AVD cuyo nombre comienza por `RendoFit_Audit_`.

La primera ejecución [48099973814](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48099973814) instaló y arrancó el APK en Android 11 y 16. Detectó dos problemas reales: WebView 83 no completaba el arranque y el teclado de Android 16 no reducía la altura disponible. No se cuenta como aprobación.

Se incorpora un controlador nativo de márgenes que contempla barras, recortes e IME; un plugin sincroniza fondo y contraste de las barras con día/noche y paleta. El mínimo del motor web queda explícito en 106, con una página local de actualización para versiones anteriores. La prueba de ese aviso se registra como `testScope: unsupported_webview_notice` y no equivale al recorrido funcional completo. Se añaden respaldos vh para motores sin dvh. Los recursos nativos de inicio y los iconos adaptativos/monocromáticos se generan desde el logo actual.

### Selección de versiones

Según [Statcounter, Perú, noviembre de 2026](https://gs.statcounter.com/android-version-market-share/mobile-tablet/peru), Android 16 representa 31,67 % del uso web medido; 15, 19,39 %; 14, 16,85 %; 13, 10,43 %; 12, 5,98 % y 11, 5,84 %. Es una medición de tráfico, no un censo de instalaciones. Se priorizan 13–16 por relevancia, 17 por ser la versión actual y 11 como contraste antiguo. [Google recomienda recorrer los flujos en Android 17](https://developer.android.com/about/versions/17). Esta matriz no certifica todas las versiones, fabricantes ni tamaños; Android 12 y el mínimo declarado API 23 no tienen aún recorrido nativo completo.

La [segunda ejecución](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48143814474) verificó el aviso en Android 11/WebView 83 y el teclado/Atrás en Android 13–16. La inspección visual de la captura de Android 16 confirma el panel ajustado y los iconos oscuros de estado sobre fondo claro. El recorrido posterior requería volver a seleccionar lunes antes de consultar su cronómetro, ya que un arranque frío puede seleccionar el día actual. Se mantiene la comprobación de duración persistida del lunes, además de la restauración del reloj al seleccionarlo.

Android 17 se detuvo antes del arranque porque su paquete SDK se llama `37.0`, no `37`; se corrigió `system-image-api-level` tras contrastar el repositorio oficial de Google. No se cuenta ese intento como validación de la app.

La [tercera ejecución](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48145451468) verificó en Android 13 y 16 la serie, la duración persistida y la rotación; Android 16 completó las veinte ventanas en ambos modos. La prueba de exportación no obtenía bytes del archivo. La inspección posterior del puente identificó la causa: el runtime inyectado expone `Capacitor.Plugins`, mientras que la exportación dependía de `registerPlugin`, que se obtiene al cargar el paquete core. Se admite ahora ambos accesos, también para el plugin de apariencia; se prueba explícitamente el runtime sin registerPlugin. El resultado anterior no demostraba por sí solo que se hubiera creado un archivo vacío. Los textos se escriben directamente en UTF-8 y se contrasta el tamaño real antes de compartir.

Se elimina el enfoque automático del nombre al editar un perfil existente para evitar el teclado innecesario en horizontal. Se cambia la espera del test en segundo plano a sondeo con temporizador porque Android puede suspender requestAnimationFrame; se comprueba también el XML nuevo cuando UIAutomator termina con 137 después de escribirlo correctamente.

Se unifica la lista de archivos del servidor local y de los empaquetadores: el nuevo aviso WebView había quedado fuera de localhost, impidiendo completar cache.addAll del service worker. Una prueba exige que todas sus entradas de aplicación respondan 200. El servidor se reinició con la corrección.

La compilación local más reciente de APK y AAB protegidos, junto con lintRelease, terminó correctamente: cero errores y 14 advertencias de recursos/dependencias. Las advertencias no equivalen a una certificación de seguridad ni a fallos de ejecución.

La [quinta ejecución, commit 9e6a178](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48148266580) aprobó 51 comprobaciones completas en cada una de las versiones Android 13, 14, 15 y 16: 204 casos. Android 11 aprobó el aviso de WebView antiguo, no el recorrido completo. Android 17 quedó detenido antes de ejecutar la app: primero hubo un fallo transitorio del servicio de entrada al arrancar; al repetir, el instalador informó falta de espacio interno. Se amplía a 6 GB el disco del AVD de API 37 y a 3 GB su RAM para el siguiente intento.

La intro nueva dispone de pruebas específicas de navegador y debe volver a verificarse en la matriz. Durante la inspección de capturas se detectó que el reloj pausado podía mostrar cero aunque su duración estuviera correctamente restaurada. Se actualizan sus dígitos al renderizar y se añaden comprobaciones de lo visible al volver a un día.

La sexta ejecución encontró límites de descargas en Maven y un fallo del servicio de paquetes al instalar en Android 17. El flujo se reorganiza para construir un único APK protegido y distribuirlo con checksum verificado a todos los emuladores. El instalador espera al servicio de paquetes y usa instalación desde archivo, con reintentos limitados a errores transitorios; no ignora rechazos de SDK, firma o paquete inválido. API 37 utiliza perfil Pixel 7, 4 GB de RAM y disco de 6 GB.

La [séptima ejecución, commit b317302](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48153020401) aprobó nuevamente Android 13–16 con la intro y el reloj visible restaurado, además del aviso en Android 11. Android 17 instaló el APK, pero el servicio de actividades falló al iniciarlo. Se contrasta con la imagen oficial estable 37.2 `google_apis_ps16k` y se recoge el registro nativo de fallos. El test exige páginas de 16 KB en esa instancia y registra el valor del kernel.

**Resultado final, actualizado el 9 de diciembre de 2026: Android 13–17 aprobaron 52 comprobaciones completas por versión, con el teclado corregido; Android 11 aprobó el aviso de actualización de WebView.** No se probaron teléfonos físicos. Se conservan abajo los fallos y correcciones que llevaron a este resultado.

La octava ejecución aprobó 13–15 y confirmó páginas de 16 KB en Android 17, pero este no llegó a abrir la app. Su registro de fallos identifica reinicios de `surfaceflinger` por `hasReadColorBufferDma`, además del servicio UWB. Android 16 perdió ADB al recargar offline, después de superar las ventanas y exportaciones; conserva la aprobación completa de la séptima ejecución. No se consideran estos intentos aprobados.

Un [incidente documentado en runner-images](https://github.com/actions/runner-images/issues/14484) relaciona ese mismo fallo gráfico con herramientas SDK antiguas que escriben `target=android-0` para versiones con sufijo. Se actualizan explícitamente las herramientas a 23.0 para API 37 y se exige comprobar `target=android-37.2` antes de arrancar. Se utiliza el modo gráfico `software`, entre los [modos vigentes documentados por Android](https://developer.android.com/studio/run/emulator-acceleration), para esa imagen; el modo indirecto anterior está obsoleto en emuladores recientes. Esta corrección del entorno requiere una nueva ejecución y no acredita por sí sola compatibilidad de la app.

La [novena ejecución, d7743f9](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48157175627), aprobó 51 comprobaciones completas en cada una de las cinco versiones Android 13–17, sin errores JavaScript registrados, y el aviso de WebView antiguo en Android 11. Se verificaron herramientas 23.0, `target=android-37.2` y páginas de 16.384 bytes en Android 17. Se revisaron visualmente sus capturas de teclado, sesión horizontal y apariencia oscura sin conexión.

Esa revisión visual detectó teclado alfabético en la calculadora pese a `type=number` e `inputmode=decimal`: `captureInput=true` sustituía la conexión estándar de WebView por la simplificada de Capacitor. Se desactiva esa opción y se amplía el recorrido con la comprobación del tipo numérico informado a Android y la introducción de `102.5` mediante ADB. Hasta ejecutar esa revisión del APK, la aprobación anterior no acredita la corrección del teclado.

La [décima ejecución, 19ec747](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48159251755) aprobó 52 verificaciones completas en Android 14–16. Android 17 confirmó el tipo numérico `0x6002`, la escritura decimal y las ventanas, pero la prueba envió Atrás cuando el selector todavía no estaba activo: buscaba su nombre en el historial de actividades. La captura mostró el selector llegando después de que Atrás navegara por la app. Se exige ahora comprobar la actividad reanudada antes de cancelar y esperar a MainActivity después, conservando Ajustes. Android 13 agotó el tiempo del trabajo sin terminar el comando ADB de instalación; se fuerza la terminación de esos subprocesos al vencer su timeout, evitando que ignoren SIGTERM. Estas correcciones afectan al recorrido de prueba, no al APK de 19ec747.

La [undécima ejecución, b8b1bc1](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48338974875), aprobó 52 comprobaciones en Android 13, 14, 15 y 17, incluida la cancelación del selector conservando Ajustes, y el aviso en Android 11. Android 16 agotó la espera de 3,5 segundos al abrir el perfil, aunque el informe y la captura posterior muestran ese panel visible y correctamente dispuesto; se repite ese trabajo. Conserva su aprobación completa de la décima ejecución. Se compararon todos los archivos internos de ambos APK: únicamente difiere `META-INF/CERT.RSA`, correspondiente a la firma debug. Los 663 archivos fuera de `META-INF/` son idénticos; el resumen JSON conserva su comparación y hash conjunto.

La repetición de Android 16 quedó bloqueada después de instalar, antes de registrar el primer caso, y fue sustituida por una ejecución con procesos acotados. La espera de paneles del recorrido nativo se amplía a 15 segundos; la auditoría de navegador conserva 3,5 segundos. Los comandos ADB tienen terminación forzada al vencer sus límites; el instalador y el proceso de pruebas tienen además límites externos de tres y doce minutos. Cada caso aprobado guarda el informe parcial, que permanece sin aprobación final hasta completar todo el recorrido.

La [duodécima ejecución, 457e5a9](https://github.com/P4UL92/gimnasio-rutinas/actions/runs/48343748184), terminó completamente aprobada: **261 comprobaciones registradas**, correspondientes a 52 en cada Android 13, 14, 15, 16 y 17, más el aviso en Android 11. No se registraron errores JavaScript. Android 17 utilizó páginas de 16 KB. Se verificó el checksum del APK común y la identidad de su contenido con la compilación anterior, salvo el certificado debug. El [resumen JSON](validacion-android-resultados-2026-12-08.json) contiene versiones de WebView, resultados, alcance y hashes de los artefactos locales.

El APK/AAB de release con la configuración del teclado corregida compiló correctamente; Android Lint informó cero errores y 14 advertencias. El APK pasó `zipalign -c -P 16 4` y no contiene bibliotecas `.so` propias. Esto no equivale a validar todos los fabricantes, dispositivos ARM ni requisitos de la tienda. R8 sigue pendiente, según el informe de protección; no se afirma que esté activado.

## Reproducir y revisar los artefactos

```sh
npm ci
npm run android:doctor
npm run test:native-unit
npm run android:build:protected
# Con un AVD de auditoría iniciado:
adb -s emulator-5554 install -r android/app/build/outputs/apk/debug/app-debug.apk
npm run test:native -- emulator-5554
npm run android:release
```

Los artefactos locales se generan en:

- `android/app/build/outputs/apk/debug/app-debug.apk`: instalable para pruebas, firmado con clave de depuración y con inspección WebView habilitada.
- `android/app/build/outputs/apk/release/app-release-unsigned.apk`: APK de release sin firma.
- `android/app/build/outputs/bundle/release/app-release.aab`: bundle sin firma de producción.
- `android/app/build/reports/lint-results-release.html`: informe de Android Lint.

Estos archivos están excluidos de Git. El APK de depuración no sustituye una versión de distribución. La publicación en Google Play sigue requiriendo firma de producción, configuración de la cuenta y revisión de los requisitos de la tienda. No se generó ni utilizó una clave de producción ni se publicó en una tienda.

Las evidencias locales de esta fase están en `.git/native-validation/`; las evidencias de los emuladores remotos se adjuntan a cada ejecución de Actions durante siete días.
