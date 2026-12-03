# Herramientas opcionales, notas y personalización

## Estudio Prototipo

`prototype.html` es una herramienta de desarrollo: muestra seis pantallas de muestra y permite probar la aplicación en un simulador incrustado. No es necesaria para entrenar ni para configurar el perfil. Se conserva en el repositorio para desarrollo, pero se retiró el enlace del menú de Ajustes.

## Historial y notas

El historial conserva los entrenamientos registrados y sus estadísticas. La nota permite recordar sensaciones u observaciones; es opcional y no cambia la rutina.

- El borrador indica a qué día pertenece y se guarda al escribir. **Borrar borrador** lo vacía; las etiquetas se activan y se quitan al volver a pulsarlas.
- Al registrar una sesión se adjunta el borrador de ese día. Una nota vacía permanece vacía; no se inventa una descripción de técnica o rendimiento.
- Cada sesión guardada ofrece **Editar o borrar nota**. Guardar actualiza la nota; borrarla conserva la sesión y sus estadísticas. El cambio persiste al recargar y se refleja también en la copia del último registro del día.
- Las notas se muestran como texto literal, incluidos signos como `<` o `>`, y admiten varias líneas.

## Nombre de usuario

El registro inicial pide un nombre de usuario de 2 a 30 caracteres, sin rellenarlo automáticamente con «Atleta». Se eliminan espacios sobrantes. El nombre identifica el perfil local del dispositivo; no crea una cuenta en línea.

Se utiliza en la bienvenida, el perfil, el título de progreso, las confirmaciones de series y la tarjeta PNG. Cambiar solo el nombre conserva la planificación, las series y el historial. Los perfiles anteriores siguen usando su nombre guardado.

El registro se abre al iniciar si no hay un perfil completo o falta un nombre válido. Los perfiles antiguos que conservaban «Atleta» como valor automático deben introducir su nombre. En este primer registro se enfoca el campo y no se permite cerrar con Escape, el fondo o los botones de descarte hasta guardar. Los perfiles que ya tienen un nombre válido conservan su acceso habitual.

Los paneles usan una única animación de altura, reversible con clics rápidos; el cierre del contenido y el indicador se coordinan sin una segunda transición de CSS. Se respeta tanto la opción de movimiento de la app como la preferencia del sistema.

La herramienta de recuperación conserva el registro manual del sueño, sin cuenta externa ni suscripción. La conexión con Google se retiró tras revisar sus requisitos de registro y posibles costes. La investigación y las alternativas están en [Sueño con Google](conexion-sueno-google.md).

## Intercambio de días

El selector de reprogramación muestra el día y los grupos musculares de su rutina actual, por ejemplo «Martes · Espalda · Bíceps». Las etiquetas se regeneran desde la planificación guardada al abrir el diálogo y al actualizar la pantalla. Reflejan los intercambios, los traslados al domingo, las rutinas fusionadas y la restauración. Los días sin ejercicios muestran «Descanso» y los grupos repetidos en una fusión aparecen una sola vez. El día de origen queda deshabilitado como destino. Debajo del selector se resume qué dos entrenamientos se intercambiarán.

## Color y modo de pantalla

**Verde, Azul, Violeta y Coral** se pueden elegir durante el registro o en **Ajustes → Apariencia → Color de la app**. Cada color funciona con los modos **Día** y **Noche**. La elección se guarda junto con las preferencias de apariencia y movimiento, sin modificar los registros del entrenamiento.

Las tarjetas de progreso exportadas usan el nombre y la apariencia elegida. Los gráficos y controles emplean los mismos colores de la interfaz; las imágenes de calentamiento y ejercicios no se modifican.

En modo Día, cada paleta define también sus fondos, superficies suaves, bordes, sombras y textos secundarios. Los indicadores de hidratación, gráficos, controles y distintivos siguen el color seleccionado sin heredar el verde. La prueba `tools/test_palette_colors.cjs` comprueba esas variables y los cambios entre Día y Noche.

## Correcciones y validación

Se corrigieron los colores y contrastes heredados de movilidad, nutrición, hidratación, plantillas, logros, recuperación e historial. La calculadora actualiza también los rótulos de carga por lado, equivalencia en polea y fuerza máxima estimada; introducir cero no se sustituye por 60 kg.

Las pruebas incluyen registro obligatorio, persistencia del nombre y los colores, edición y borrado de notas, conservación del historial y de la rutina al cambiar el nombre, y actualización de la calculadora. La comprobación funcional en Chromium local cubre las ocho herramientas opcionales; la revisión de contraste y semántica con axe recorre sus 64 combinaciones de herramienta, color y modo.

Resultado: `npm test` completo, pruebas funcionales en Chromium y 88 comprobaciones de contraste y semántica sin incidencias (64 de herramientas, 16 de registro/inicio y 8 del historial con notas). Las 108 láminas de ejercicios y calentamientos conservan sus hashes originales.
