const assert = require('node:assert/strict');
const { configureManifest, configureGradle, configureAppName } = require('./prepare_android.cjs');

const sampleManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application android:allowBackup="true" android:label="@string/app_name">
    <activity android:name=".MainActivity" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>`;

const updated = configureManifest(sampleManifest, 'com.p4ul92.gimnasiorutinas');
assert.ok(!updated.includes('android:screenOrientation'), 'Debe permitir orientación y tamaño adaptables');
assert.ok(updated.includes('android:windowSoftInputMode="adjustResize"'), 'El teclado debe reducir el área disponible');
const locked = sampleManifest.replace('android:exported="true"', 'android:exported="true" android:screenOrientation="portrait"');
assert.ok(!configureManifest(locked, 'com.p4ul92.gimnasiorutinas').includes('android:screenOrientation'), 'Debe quitar el bloqueo antiguo de orientación');
assert.ok(updated.includes('android:appCategory="productivity"'), 'Debe fijar categoría de app');
assert.equal(configureManifest(updated, 'com.p4ul92.gimnasiorutinas'), updated, 'Debe ser idempotente');
const permissions = configureManifest(updated.replace('</manifest>', '<uses-permission android:name="android.permission.INTERNET"/></manifest>'), 'com.p4ul92.gimnasiorutinas');
assert.ok(permissions.indexOf('<uses-permission') < permissions.indexOf('<application'), 'Permisos antes de la aplicación');
assert.equal(configureManifest(permissions, 'com.p4ul92.gimnasiorutinas'), permissions);

console.log('PASS: Configuración de AndroidManifest verificada.');
const gradle = configureGradle('ext { minSdkVersion = 23; compileSdkVersion = 35; targetSdkVersion = 35 }', "classpath 'com.android.tools.build:gradle:8.7.2'");
assert.match(gradle.variables, /minSdkVersion = 24/);
assert.match(gradle.variables, /compileSdkVersion = 36/);
assert.match(gradle.variables, /targetSdkVersion = 36/);
assert.match(gradle.build, /gradle:8\.9\.2/);
assert.deepEqual(configureGradle(gradle.variables, gradle.build), gradle);
assert.throws(()=>configureGradle('', ''), /Review/);
console.log('PASS: migración conservada de API 36 y AGP 8.9.2, sin compilar ni sincronizar Android.');
const names = configureAppName('<resources><string name="app_name">Gym Rutinas Pro</string><string name="package_name">com.p4ul92.gimnasiorutinas</string></resources>', 'Rendo Fit');
assert.match(names, /name="app_name">Rendo Fit</);
assert.match(names, /name="title_activity_main">Rendo Fit</);
assert.match(names, /com.p4ul92.gimnasiorutinas/);
assert.equal(configureAppName(names, 'Rendo Fit'), names);
