# 🏋️‍♂️ Rendo Fit — Planificador Android (Lunes a Sábado + Excepción Domingo)

La interfaz organiza la aplicación en **Hoy, Progreso, Asistente y Ajustes**, con inicio directo, modos **día/noche** persistentes y animaciones que pueden desactivarse. Consulta [las decisiones de diseño y la validación](docs/rediseno-interfaz.md). Para probarla: `npm start` y abrir `http://localhost:8080`.

**Gemma 4 E2B forma parte de la app Android**, con motor LiteRT-LM incluido y pantalla principal de Asistente personal. La primera preparación descarga y verifica el modelo de 2,59 GB; las consultas posteriores son locales. Requiere Android 7/API 24 o superior y arquitectura de 64 bits. El navegador de desarrollo muestra la interfaz, pero no simula una IA real. Consulta [la integración, requisitos y alcance de validación](docs/gemma-integracion.md).

La [auditoría integral del 8 de diciembre de 2026](docs/auditoria-integral-2026-12-08.md) documenta las correcciones funcionales, 186 láminas revisadas, pruebas responsive y los límites de validación Android. `npm run test:audit` ejecuta la matriz visual; `npm run test:responsive` comprueba cierres y rotación. `npm run release:web` prepara una copia web minificada y ofuscada en `release-web/`; `npm run test:release` verifica esa distribución con caché offline real. La validación web no certifica un APK/AAB para Google Play.

La [validación Android nativa](docs/validacion-android-nativa.md) añade preparación del SDK, compilaciones protegidas, Android Lint, manejo del botón Atrás/segundo plano, exportación de archivos y pruebas del APK instalado en emuladores. `npm run android:build:protected` genera el APK de pruebas; `npm run android:release` compila APK/AAB sin firma de producción.

La [intro de arranque](docs/intro-rendo-fit.md) conserva el logo y utiliza movimiento breve, adaptable al tema y a movimiento reducido. La [investigación sobre REA y protección frente a IA](docs/proteccion-frente-a-ia-2026-12-08.md) distingue las defensas implementadas de las recomendaciones pendientes. El [resumen de validación](docs/validacion-android-resultados-2026-12-08.json) registra resultados, alcance y hashes de los artefactos locales.

El registro pide tu nombre de usuario y permite elegir **Verde, Azul, Violeta o Coral**. Puedes cambiar el color en Apariencia y editar o borrar las notas de tus sesiones en Herramientas opcionales. Consulta [las herramientas y la personalización](docs/ajustes-y-personalizacion.md).

El catálogo visual incluye **43 ejercicios principales, 39 variantes con referencia propia y 11 secuencias de calentamiento**, todos con imágenes de tres fases, con versiones masculinas y femeninas según el perfil guardado. Las 186 láminas (93 por perfil) están disponibles sin conexión. Consulta también la [auditoría de imágenes y temas](docs/auditoria-imagenes-y-temas.md). Para añadir uno al día actual: **Opciones del Día → Agregar Ejercicio**, buscar y seleccionar del catálogo, ajustar la carga y guardar. Consulta [el catálogo y su validación](docs/catalogo-uniforme.md) y [las versiones femeninas](docs/imagenes-perfil-femenino.md).

Aplicación Android (Capacitor 7 + PWA Offline) diseñada para gestionar y registrar tu rutina semanal de gimnasio de **Lunes a Sábado**, con soporte para **reprogramar al día Domingo** aquellos días que por excepción no se pueda entrenar.

---

## 🎯 Marcas Base Configuradas (4 Series × 12 Repeticiones)

| Ejercicio | Modo de Carga | Valor Inicial | Series × Reps | Días Asignados |
| :--- | :--- | :--- | :--- | :--- |
| **Espalda en polea con agarre estrecho** | `Nivel / Placa` *(sin peso visible)* | **Nivel 6** | **4 × 12** | Lunes y Viernes |
| **Espalda con agarre amplio en máquina** | `Kilogramos (kg)` | **20 kg** | **4 × 12** | Lunes y Viernes |
| **Bíceps en press / curl en polea** | `Kilogramos (kg)` | **10 kg** | **4 × 12** | Lunes y Viernes |

---

## 📅 Distribución Semanal por Grupos Musculares

- **Lunes — Espalda y Bíceps (Tracción / Pull)**:
  1. Espalda en polea con agarre estrecho — **Nivel 6** (4 × 12)
  2. Espalda con agarre amplio en máquina — **20 kg** (4 × 12)
  3. Bíceps en press / curl en polea — **10 kg** (4 × 12)
  4. Remo horizontal sentado en polea baja — **Nivel 6** (4 × 12)
  5. Pull-over en polea alta con cuerda — **Nivel 4** (4 × 12)
  6. Curl martillo con mancuernas o cuerda — **8 kg** (4 × 12)
- **Martes — Pecho y Tríceps (Empuje / Push)**:
  1. Press de pecho sentado en máquina — **20 kg** (4 × 12)
  2. Press inclinado en máquina o mancuernas — **15 kg** (4 × 12)
  3. Aperturas en máquina Contractora (Pec Deck) — **Nivel 5** (4 × 12)
  4. Extensión de tríceps en polea alta (Pushdown) — **10 kg** (4 × 12)
  5. Extensión de tríceps sobre la cabeza en polea — **Nivel 4** (4 × 12)
  6. Fondos de tríceps en máquina sentada — **20 kg** (4 × 12)
- **Miércoles — Pierna Completa (Cuádriceps, Femoral y Gemelos)**:
  1. Prensa de piernas inclinada (Leg Press) — **40 kg** (4 × 12)
  2. Extensión de cuádriceps en máquina — **20 kg** (4 × 12)
  3. Curl femoral tumbado o sentado en máquina — **15 kg** (4 × 12)
  4. Sentadilla Hack en máquina o Goblet — **15 kg** (4 × 12)
  5. Aductores en máquina sentada — **Nivel 5** (4 × 12)
  6. Elevación de talones en máquina (Gemelos) — **25 kg** (4 × 12)
- **Jueves — Hombro y Core (Deltoides, Trapecio y Abdomen)**:
  1. Press militar de hombros en máquina — **15 kg** (4 × 12)
  2. Elevaciones laterales en polea o mancuernas — **5 kg** (4 × 12)
  3. Face Pull en polea alta con cuerda — **Nivel 4** (4 × 12)
  4. Vuelos posteriores en máquina (Rear Delt) — **Nivel 4** (4 × 12)
  5. Encogimientos de hombros (Trapecio) — **12 kg** (4 × 12)
  6. Crunch abdominal en polea alta — **Nivel 5** (4 × 12)
- **Viernes — Torso Completo (Frecuencia 2 Espalda, Pecho y Brazos)**:
  1. Espalda en polea con agarre estrecho — **Nivel 6** (4 × 12)
  2. Espalda con agarre amplio en máquina — **20 kg** (4 × 12)
  3. Press de pecho convergente en máquina — **20 kg** (4 × 12)
  4. Cruces de pecho en polea alta — **Nivel 4** (4 × 12)
  5. Bíceps en press / curl en polea — **10 kg** (4 × 12)
  6. Extensión de tríceps en polea con cuerda — **10 kg** (4 × 12)
- **Sábado — Pierna y Glúteo (Cadena Posterior)**:
  1. Hip Thrust en máquina o multipower — **30 kg** (4 × 12)
  2. Peso muerto rumano con mancuernas — **20 kg** (4 × 12)
  3. Prensa de piernas (Pies en parte alta) — **35 kg** (4 × 12)
  4. Abducción de cadera en máquina — **Nivel 5** (4 × 12)
  5. Curl femoral sentado en máquina — **15 kg** (4 × 12)
  6. Elevación de talones sentado (Sóleo) — **20 kg** (4 × 12)
- **Domingo — Día Comodín / Recuperación (Excepciones)**:
  - Permite trasladar cualquier día no entrenado de la semana directamente al Domingo, recorrer la fila de días (+1 día hasta el Domingo) o intercambiar días.

---

## 📱 Despliegue en Android (Antigravity CLI / GitHub Actions / Local)

### 1. Despliegue desde Antigravity CLI en Android
```bash
git clone https://github.com/P4UL92/gimnasio-rutinas.git
cd gimnasio-rutinas
npm install
npm test
npm run android:prepare
```

### 2. Descarga directa del APK desde GitHub Actions
Cada `git push` a la rama `main` ejecuta el flujo `.github/workflows/build_apk.yml`, que compila el instalador de pruebas `app-debug.apk` con Java 21 + Capacitor 7 y lo adjunta en **Actions** (`RendoFit-Android-APK-de-pruebas`). Solo los tags de versión crean una prerelease de pruebas; un push normal no publica una release ni una app en Google Play. Consulta la [validación nativa y sus límites](docs/validacion-android-nativa.md).

### 3. Compilación local de APK
```bash
npm run android:build -- --java-home "D:/AndroidRETools/jdk/jdk-21.0.12.1+1" --sdk-dir "D:/Desarrollo - Android/lex-peru-rpg/tmp/android-sdk"
```

La política de privacidad para adultos de varios países está en **borrador**, disponible desde Registro y Ajustes y en `privacy.html`. Se retiró el documento separado de términos de uso por indicación del titular; se conservan privacidad y licencias. Faltan los datos del responsable y la revisión de producción: [alcance y pendientes legales](docs/legal-produccion.md). `npm run legal:build` regenera las páginas; `npm run legal:check -- --production` informa el bloqueo pendiente.

La [revisión de técnica por cámara](docs/camara-integrada.md) dispone de perfiles explícitos para **82 ejercicios y 11 calentamientos**, incluidos máquinas, poleas y variantes. Permite buscar por ejercicio/equipo, comprobar la referencia masculina o femenina y elegir el lado en movimientos unilaterales. Hay conteo estimado en 77 ejercicios de entrenamiento; cinco variantes cuya mecánica no se distingue de forma fiable en 2D tienen observación parcial sin conteo ni correcciones automáticas. Las reglas, mediciones, vistas y límites están en el [informe del catálogo](docs/camara-catalogo-validacion.json). El asistente recibe un resumen del perfil, sin imágenes. No se reconoce ni certifica la máquina, su ajuste o la seguridad de la ejecución. Pruebas: `npm run test:technique`, `npm run test:coach` y `npm run test:release`; Android emulado se verifica por separado.
