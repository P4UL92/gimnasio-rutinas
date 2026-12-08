# Validación Android nativa de Rendo Fit

Continuación de la auditoría del 8 de diciembre de 2026. El usuario autorizó las compilaciones y pidió continuar solo con emuladores.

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

El flujo [Android native validation](../.github/workflows/android-native.yml) prepara una matriz en Ubuntu/KVM para API 30 y 36. Instala el APK protegido en AVD dedicados y usa el [controlador Android de Playwright](https://playwright.dev/docs/api/class-androiddevice) para interactuar con la WebView instalada.

El recorrido comprueba registro, teclado real y botón Atrás, calentamiento, serie, persistencia al terminar el proceso, rotación Android, veinte ventanas en día/noche, controles recortados y superficies del tema, archivos JSON/CSV/PNG y selector Android, arranque en modo avión y decodificación de las 186 láminas sin conexión. También comprueba que Atrás no se duplique después de recargar la WebView. Guarda resultados y capturas; únicamente limpia datos de AVD cuyo nombre comienza por `RendoFit_Audit_`.

**Estado del recorrido remoto: pendiente de la ejecución del flujo.** Los resultados de GitHub Actions deben revisarse antes de declarar aprobada esa matriz. No se probaron teléfonos físicos.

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
