#!/usr/bin/env node
// Run AFTER `npx cap add android`. Idempotently patches the generated AndroidManifest.xml with the
// permissions Tibb needs (camera PPG, medicine alarms, vibration) and privacy-hardening flags.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(root, 'android/app/src/main/AndroidManifest.xml');
if (!fs.existsSync(manifestPath)) {
  console.error('android/ not found. Run `npx cap add android` first.');
  process.exit(1);
}
let xml = fs.readFileSync(manifestPath, 'utf8');

const perms = [
  'android.permission.INTERNET',
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.VIBRATE',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.FLASHLIGHT',
];
const features = ['android.hardware.camera', 'android.hardware.camera.flash'];

const missingPerms = perms.filter((p) => !xml.includes(`"${p}"`));
const missingFeatures = features.filter((f) => !xml.includes(`"${f}"`));
const inject =
  missingPerms.map((p) => `    <uses-permission android:name="${p}" />`).join('\n') +
  (missingPerms.length && missingFeatures.length ? '\n' : '') +
  missingFeatures.map((f) => `    <uses-feature android:name="${f}" android:required="false" />`).join('\n');

if (inject.trim()) {
  xml = xml.replace(/<application/, `${inject}\n\n    <application`);
}
// Privacy hardening: no OS-level cloud backup of the encrypted vault, RTL support for Urdu.
const setAttr = (name, value) => {
  const re = new RegExp(`android:${name}="[^"]*"`);
  if (re.test(xml)) xml = xml.replace(re, `android:${name}="${value}"`);
  else xml = xml.replace(/<application/, `<application\n        android:${name}="${value}"`);
};
setAttr('allowBackup', 'false');
setAttr('supportsRtl', 'true');
setAttr('usesCleartextTraffic', 'false');

fs.writeFileSync(manifestPath, xml);
console.log(`Manifest patched: +${missingPerms.length} permissions, +${missingFeatures.length} features.`);
