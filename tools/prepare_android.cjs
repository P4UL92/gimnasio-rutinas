const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { JSDOM } = require('jsdom');

const androidNS = 'http://schemas.android.com/apk/res/android';

function configureManifest(xml, appId) {
  const dom = new JSDOM(xml, { contentType: 'application/xml' });
  try {
    const doc = dom.window.document;
    const applications = doc.getElementsByTagName('application');
    if (doc.documentElement.tagName !== 'manifest' || applications.length !== 1) {
      throw new Error('Expected one Android application in AndroidManifest.xml');
    }
    const app = applications[0];
    let reordered = false;
    if(![...doc.getElementsByTagName('uses-permission')].some(n=>n.getAttributeNS(androidNS,'name')==='android.permission.CAMERA')){
      const permission=doc.createElement('uses-permission');permission.setAttributeNS(androidNS,'android:name','android.permission.CAMERA');doc.documentElement.insertBefore(permission,app);reordered=true;
    }
    for(const name of ['android.hardware.camera','android.hardware.camera.any','android.hardware.camera.autofocus']){
      let feature=[...doc.getElementsByTagName('uses-feature')].find(n=>n.getAttributeNS(androidNS,'name')===name);
      if(!feature){feature=doc.createElement('uses-feature');feature.setAttributeNS(androidNS,'android:name',name);doc.documentElement.insertBefore(feature,app);reordered=true;}
      if(feature.getAttributeNS(androidNS,'required')!=='false'){feature.setAttributeNS(androidNS,'android:required','false');reordered=true;}
    }
    for (const node of [...doc.documentElement.children]) {
      if (node.tagName === 'uses-permission' && (app.compareDocumentPosition(node) & 4)) {
        doc.documentElement.insertBefore(node, app);
        reordered = true;
      }
    }
    const activities = [...app.getElementsByTagName('activity')].filter(a =>
      ['.MainActivity', `${appId}.MainActivity`].includes(a.getAttributeNS(androidNS, 'name'))
    );
    if (activities.length !== 1) {
      throw new Error('Expected one Capacitor MainActivity');
    }
    const activity = activities[0];
    if (
      !activity.querySelector('intent-filter action') ||
      ![...activity.getElementsByTagName('action')].some(
        a => a.getAttributeNS(androidNS, 'name') === 'android.intent.action.MAIN'
      )
    ) {
      throw new Error('MainActivity has no MAIN intent');
    }
    if (
      !reordered && !activity.hasAttributeNS(androidNS, 'screenOrientation') &&
      activity.getAttributeNS(androidNS, 'windowSoftInputMode') === 'adjustResize' &&
      app.getAttributeNS(androidNS, 'appCategory') === 'productivity'
    ) {
      return xml;
    }
    activity.removeAttributeNS(androidNS, 'screenOrientation');
    activity.setAttributeNS(androidNS, 'android:windowSoftInputMode', 'adjustResize');
    app.setAttributeNS(androidNS, 'android:appCategory', 'productivity');
    return '<?xml version="1.0" encoding="utf-8"?>\n' + dom.serialize() + '\n';
  } finally {
    dom.window.close();
  }
}

function configureGradle(variables, build) {
  if (!/compileSdkVersion\s*=\s*\d+/.test(variables) || !/targetSdkVersion\s*=\s*\d+/.test(variables) || !/com\.android\.tools\.build:gradle:[\d.]+/.test(build)) {
    throw new Error('Review Android Gradle configuration before upgrading the target SDK.');
  }
  return {
    variables: variables.replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 24').replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36')
      .replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36'),
    build: build.replace(/com\.android\.tools\.build:gradle:[\d.]+/, 'com.android.tools.build:gradle:9.3.3')
  };
}

function configureToolchain(properties, wrapper) {
  if(!/^distributionUrl=/m.test(wrapper))throw new Error('Review Gradle wrapper configuration.');
  for(const key of ['android.newDsl','android.builtInKotlin']){
    const re=new RegExp('^'+key.replace(/\./g,'\\.')+'=.*$','m');
    properties=re.test(properties)?properties.replace(re,key+'=false'):properties+'\n'+key+'=false\n';
  }
  wrapper=wrapper.replace(/^distributionUrl=.*$/m,'distributionUrl=https\\://services.gradle.org/distributions/gradle-9.5.0-bin.zip');
  wrapper=wrapper.replace(/^networkTimeout=.*$/m,'networkTimeout=60000');
  const checksum='distributionSha256Sum=553c78f50dafcd54d65b9a444649057857469edf836431389695608536d6b746';
  wrapper=/^distributionSha256Sum=/m.test(wrapper)?wrapper.replace(/^distributionSha256Sum=.*$/m,checksum):wrapper+'\n'+checksum+'\n';
  return {properties,wrapper};
}

function configureAppGradle(build) {
  build=build.replace(/proguard-android\.txt/g,'proguard-android-optimize.txt');
  if(!build.includes("apply from: 'rendo-gemma.gradle'"))build+="\napply from: 'rendo-gemma.gradle'\n";
  return build;
}

function configureAppName(xml, name) {
  const dom = new JSDOM(xml, { contentType: 'application/xml' });
  try {
    const doc = dom.window.document;
    if (doc.documentElement.tagName !== 'resources' || typeof name !== 'string' || !name.trim()) throw new Error('Invalid Android app name resources.');
    for (const key of ['app_name', 'title_activity_main']) {
      let entry = [...doc.getElementsByTagName('string')].find(e => e.getAttribute('name') === key);
      if (!entry) { entry = doc.createElement('string'); entry.setAttribute('name', key); doc.documentElement.appendChild(entry); }
      entry.textContent = name;
    }
    const result = dom.serialize();
    return result === xml.trim() ? xml : '<?xml version="1.0" encoding="utf-8"?>\n' + result.replace(/^<\?xml[^>]*\?>\s*/, '') + '\n';
  } finally { dom.window.close(); }
}

function prepare(root = path.resolve(__dirname, '..'), settings = {}) {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8'));
  if (config.appId !== 'com.p4ul92.gimnasiorutinas' || config.webDir !== 'www') {
    throw new Error('Review Capacitor appId or webDir before preparing Android');
  }
  const cli = path.join(root, 'node_modules/@capacitor/cli/bin/capacitor');
  if (!fs.existsSync(cli)) {
    throw new Error('Install dependencies with npm install first');
  }
  const run = (file, args = []) =>
    execFileSync(process.execPath, [file, ...args], { cwd: root, stdio: 'inherit' });

  run(path.join(root, 'tools/build_web_dist.cjs'), settings.protected ? ['--protected'] : []);

  const native = path.join(root, 'android');
  if (!fs.existsSync(native)) {
    run(cli, ['add', 'android']);
  }
  run(cli, ['sync', 'android']);

  const variablesFile = path.join(native, 'variables.gradle');
  const buildFile = path.join(native, 'build.gradle');
  const gradle = configureGradle(fs.readFileSync(variablesFile, 'utf8'), fs.readFileSync(buildFile, 'utf8'));
  fs.writeFileSync(variablesFile, gradle.variables);
  fs.writeFileSync(buildFile, gradle.build);

  const propertiesFile=path.join(native,'gradle.properties');
  const wrapperFile=path.join(native,'gradle/wrapper/gradle-wrapper.properties');
  const toolchain=configureToolchain(fs.readFileSync(propertiesFile,'utf8'),fs.readFileSync(wrapperFile,'utf8'));
  fs.writeFileSync(propertiesFile,toolchain.properties);fs.writeFileSync(wrapperFile,toolchain.wrapper);

  const manifest = path.join(native, 'app/src/main/AndroidManifest.xml');
  const before = fs.readFileSync(manifest, 'utf8');
  const after = configureManifest(before, config.appId);
  if (before !== after) {
    fs.writeFileSync(manifest, after);
  }
  if (configureManifest(fs.readFileSync(manifest, 'utf8'), config.appId) !== after) {
    throw new Error('Android manifest configuration was not preserved');
  }

  const javaDir = path.join(native, 'app/src/main/java', ...config.appId.split('.'));
  fs.mkdirSync(javaDir, {recursive:true});
  for (const file of ['MainActivity.java', 'RendoAppearancePlugin.java', 'RendoGemmaPlugin.java', 'GemmaModelStore.java']) {
    fs.copyFileSync(path.join(root, 'native/android', file), path.join(javaDir, file));
  }

  fs.copyFileSync(path.join(root,'native/android/rendo-gemma.gradle'),path.join(native,'app/rendo-gemma.gradle'));
  const appBuild=path.join(native,'app/build.gradle');
  const appGradle=fs.readFileSync(appBuild,'utf8');
  const configuredApp=configureAppGradle(appGradle);if(configuredApp!==appGradle)fs.writeFileSync(appBuild,configuredApp);

  const strings = path.join(native, 'app/src/main/res/values/strings.xml');
  fs.writeFileSync(strings, configureAppName(fs.readFileSync(strings, 'utf8'), config.appName));

  const generateIconsScript = path.join(root, 'tools/generate_android_icons.cjs');
  if (fs.existsSync(generateIconsScript)) {
    run(generateIconsScript);
  }

  console.log('Android project prepared: adaptive MainActivity, current web assets synced, native icons generated.');
}

module.exports = { configureManifest, configureGradle, configureAppName, configureToolchain, configureAppGradle, prepare };

if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.some(arg => arg !== '--protected')) throw new Error('Use --protected to prepare obfuscated Android assets.');
    prepare(undefined, { protected: args.includes('--protected') });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
