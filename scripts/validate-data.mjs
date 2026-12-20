#!/usr/bin/env node
// Dependency-free data-integrity check for Tibb's offline knowledge base.
// Run with:  node scripts/validate-data.mjs   (also wired to `npm run validate:data`)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const errors = [];
const warn = [];
const fail = (m) => errors.push(m);

const med = 'src/data/medical/';
const symptomsBundle = read(med + 'symptoms.json');
const categories = read(med + 'categories.json').categories;
const rules = read(med + 'emergency_rules.json');
const conditions = [
  ...read(med + 'conditions_part1.json'),
  ...read(med + 'conditions_part2.json'),
  ...read(med + 'conditions_part3_rare_specialty.json'),
];
const facilities = read('src/data/facilities.pk.json');
const drap = read('src/data/drap_blocklist.json');
const locTs = fs.readFileSync(path.join(root, 'src/data/pakistanLocations.ts'), 'utf8');

const dup = (arr, label) => {
  const seen = new Set();
  for (const id of arr) { if (seen.has(id)) fail(`Duplicate ${label}: ${id}`); seen.add(id); }
  return seen;
};

const catIds = new Set(categories.map((c) => c.id));
const symIds = dup(symptomsBundle.symptoms.map((s) => s.id), 'symptom id');
const condIds = dup(conditions.map((c) => c.id), 'condition id');
dup(facilities.map((f) => f.id), 'facility id');
dup(symptomsBundle.contextualBranches.map((b) => b.id), 'branch id');
const assocIds = new Set(symptomsBundle.subOptionDimensions.associatedSymptoms.map((a) => a.id));
const warnIds = new Set(symptomsBundle.subOptionDimensions.warningSigns.map((w) => w.id));

// symptoms
for (const s of symptomsBundle.symptoms) {
  if (!catIds.has(s.categoryId)) fail(`Symptom ${s.id}: unknown category ${s.categoryId}`);
  if (!s.label_en?.trim() || !s.label_ur?.trim()) fail(`Symptom ${s.id}: missing English or Urdu label`);
}
// emergency rules
for (const r of rules) for (const sid of r.triggerSymptomIds) if (!symIds.has(sid)) fail(`Rule ${r.id}: unknown symptom ${sid}`);
// branches
for (const b of symptomsBundle.contextualBranches) {
  if (!catIds.has(b.categoryId)) fail(`Branch ${b.id}: unknown category`);
  for (const sid of b.triggerSymptomIds) if (!symIds.has(sid)) fail(`Branch ${b.id}: unknown trigger ${sid}`);
  dup(b.options.map((o) => o.id), `option id in ${b.id}`);
  for (const o of b.options) {
    for (const sid of o.boostSymptomIds ?? []) if (!symIds.has(sid)) fail(`Option ${o.id}: unknown symptom ${sid}`);
    for (const cid of o.boostConditionIds ?? []) if (!condIds.has(cid)) fail(`Option ${o.id}: unknown condition ${cid}`);
    if (o.isDanger && !(o.redFlagCategory || o.triggerWarningId || o.boostSymptomIds?.length)) fail(`Option ${o.id}: danger option needs a red-flag category, warning id or emergency symptom`);
    if (o.redFlagCategory && !(o.redFlagReason_en && o.redFlagReason_ur)) fail(`Option ${o.id}: red-flag option needs EN and UR reason`);
  }
}
// conditions
const blocked = [...drap.antibiotics_generic, ...drap.pakistan_brand_names].map((t) => t.toLowerCase());
const sevOk = new Set(['MILD', 'MODERATE', 'HIGH', 'EMERGENCY']);
for (const c of conditions) {
  if (!catIds.has(c.category)) fail(`Condition ${c.id}: unknown category ${c.category}`);
  if (!sevOk.has(c.possibleSeverity)) fail(`Condition ${c.id}: bad severity`);
  if (!c.name_ur?.trim() || !c.shortDescription_ur?.trim()) fail(`Condition ${c.id}: missing Urdu text`);
  if (!c.matchingRules.symptomIds.length) fail(`Condition ${c.id}: no matching symptoms`);
  for (const sid of c.matchingRules.symptomIds) if (!symIds.has(sid)) fail(`Condition ${c.id}: unknown symptom ${sid}`);
  for (const a of c.matchingRules.supportingAny ?? []) if (!assocIds.has(a) && !warnIds.has(a)) fail(`Condition ${c.id}: unknown supporting id ${a}`);
  const hc = c.safeHomeCare;
  if (hc.applicable) {
    if (!hc.steps_en.length || hc.steps_en.length !== hc.steps_ur.length) fail(`Condition ${c.id}: EN/UR home-care steps missing or unequal`);
  } else if (!hc.noteWhenNotApplicable_en || !hc.noteWhenNotApplicable_ur) fail(`Condition ${c.id}: no-home-remedy note missing`);
  // Only recommended home-care steps are screened: naming a drug in an "avoid" warning (e.g. no aspirin in dengue) is intentional.
  const text = JSON.stringify([hc.steps_en, hc.steps_ur]).toLowerCase();
  for (const term of blocked) {
    if (term.length > 3 && new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text)) {
      fail(`Condition ${c.id}: recommends blocked drug term in home-care steps "${term}"`);
    }
  }
  if (c.possibleSeverity !== 'MILD' && !c.whenEmergencyServices) fail(`Condition ${c.id}: missing emergency guidance`);
}
// facilities
const box = { minLat: 23.6, maxLat: 37.1, minLng: 60.8, maxLng: 77.6 };
const provinces = new Set(['ICT', 'Punjab', 'Sindh', 'KP', 'Balochistan', 'GB', 'AJK']);
for (const f of facilities) {
  if (!(f.lat >= box.minLat && f.lat <= box.maxLat && f.lng >= box.minLng && f.lng <= box.maxLng)) fail(`Facility ${f.id}: outside Pakistan bounding box`);
  if (!provinces.has(f.province)) fail(`Facility ${f.id}: bad province ${f.province}`);
  if (!f.name_en || !f.name_ur || !f.district || !f.tehsil) fail(`Facility ${f.id}: missing name/district/tehsil`);
}
// every facility district should be searchable as a location district
const locDistricts = new Set([...locTs.matchAll(/district: '([^']+)'/g)].map((m) => m[1]));
for (const d of new Set(facilities.map((f) => f.district))) if (!locDistricts.has(d)) warn.push(`District "${d}" has facilities but no location search entry`);
const locCoords = [...locTs.matchAll(/lat: ([\d.]+), lng: ([\d.]+)/g)];
for (const m of locCoords) {
  const lat = +m[1], lng = +m[2];
  if (lat >= 23 && lat <= 38 && !(lat >= box.minLat && lat <= box.maxLat && lng >= box.minLng && lng <= box.maxLng)) fail(`Location coordinate outside bounding box: ${lat},${lng}`);
}

const stats = {
  conditions: conditions.length, symptoms: symIds.size, branches: symptomsBundle.contextualBranches.length,
  emergencyRules: rules.length, facilities: facilities.length,
  facilityDistricts: new Set(facilities.map((f) => f.district)).size, locationEntries: (locTs.match(/id: 'loc/g) ?? []).length,
};
console.log('Tibb data validation:', JSON.stringify(stats));
for (const w of warn) console.warn('WARN ', w);
if (errors.length) { for (const e of errors) console.error('ERROR', e); process.exit(1); }
console.log('OK: all referential-integrity, bilingual and safety checks passed.');
