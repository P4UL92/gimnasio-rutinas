# Investigación de sueño con Google

Revisión: 2 de diciembre de 2026. La conexión externa se retiró de la aplicación por indicación del usuario ante requisitos de registro y posibles costes. Se conserva la anotación manual y las horas guardadas. Ya no se cargan el cliente de conexión ni la biblioteca de autorización de Google.

## Qué servicio corresponde

Google Health ofrece registros de sueño; su aplicación puede recibir mediciones automáticas de dispositivos compatibles. Tener una cuenta o instalar una aplicación no convierte el navegador de esta app de gimnasio en un medidor de sueño. Véase [la ayuda de Google Health](https://support.google.com/googlehealth/answer/14236407?hl=es).

Google Fit no es una opción para una integración nueva: Google cerró las altas de desarrolladores el 1 de mayo de 2024 y anuncia la retirada de sus API durante 2026. Recomienda Google Health API para conexiones en la nube o Health Connect para Android. Véase [Google Fit](https://developers.google.com/fit/overview/).

## Registro y costes

Para la conexión en la nube, el desarrollador necesita un proyecto de Google Cloud, habilitar Google Health API y registrar un cliente OAuth. El usuario necesita una cuenta vinculada a un perfil de Google Health y debe autorizar el acceso al sueño. La documentación distingue las pruebas con usuarios autorizados y la publicación. Véase [configuración de Google Health](https://developers.google.com/health/setup).

No se ha confirmado una tarifa por consulta de sueño ni un pago previo universal para este caso. No debe afirmarse que toda conexión sea de pago. Sí hay posibles costes de publicación: la documentación exige revisión para permisos restringidos y describe una evaluación anual de seguridad con un tercero, con importes orientativos de USD 500 a 4500. También hay excepciones generales de verificación para uso personal o pruebas que deben comprobarse para el proyecto concreto. Véanse [verificación de Google Health](https://developers.google.com/health/app-verification) y [excepciones OAuth](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification).

La suscripción Premium del usuario es independiente de esos costes del desarrollador. La ayuda de sueño advierte que algunas funciones pueden requerir Premium; eso no demuestra que consultar únicamente la duración del sueño exija una suscripción. Los dispositivos y las funciones disponibles también varían. Véase [ayuda de sueño](https://support.google.com/googlehealth/answer/14236407?hl=es).

## Cómo sería la interconexión

La ruta web sería: cuenta vinculada a Google Health → consentimiento OAuth de solo lectura (`googlehealth.sleep.readonly`) → comprobación de identidad vinculada → consulta de sesiones con `sleep/dataPoints:reconcile` → lectura de `summary.minutesAsleep` → actualización del registro de recuperación. Se necesitaría manejar permisos denegados, caducidad, ausencia de datos y desconexión. No basta con colocar un enlace hacia Google Health. Véanse [configuración](https://developers.google.com/health/setup) y [formato de sueño](https://developers.google.com/health/data-types/sleep).

La alternativa local para Android es: aplicación o dispositivo que registra sueño → Health Connect → permiso `READ_SLEEP` → lectura de `SleepSessionRecord` → app de gimnasio. Health Connect comparte registros existentes; no mide el sueño por sí mismo. En este proyecto con Capacitor, habría que desarrollar un puente nativo Android y revisar los permisos de distribución. El navegador no dispone de ese SDK. Véanse [inicio de Health Connect](https://developer.android.com/health-and-fitness/health-connect/get-started) y [sesiones de sueño](https://developer.android.com/health-and-fitness/health-connect/experiences/sleep).

No se ha implementado esa alternativa ni se ha realizado ninguna inscripción, compra o publicación. El modo manual actual funciona sin cuenta externa ni suscripción.
