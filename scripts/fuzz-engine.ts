// Robustness fuzz test: random profiles, extreme vitals/ages and hostile text must never crash or stall the engine.
// Run: npm run fuzz
import { evaluateStructuredSymptoms, matchFreeTextSymptomOffline, ALL_SYMPTOMS } from '../src/engine/offlineMedicalEngine';
import { detectEmergencyFromText } from '../src/engine/triageEngine';
const base:any={id:'a',accountId:'x',name:'A',ageMonths:420,sex:'M',isPregnantOrLactating:false,chronicConditions:[],allergies:[],workspace:'GHARANA'};
let errs:string[]=[]; const cats=[...new Set(ALL_SYMPTOMS.map(s=>s.categoryId))];
const rnd=(n:number)=>Math.floor(Math.random()*n);
for(let i=0;i<5000;i++){
  const pool=ALL_SYMPTOMS; const k=1+rnd(4); const ids=Array.from({length:k},()=>pool[rnd(pool.length)].id);
  const ages=[0,1,6,11,12,59,60,143,144,420,1200,-5,NaN,undefined,100000];
  const p={...base,ageMonths:ages[rnd(ages.length)],sex:['M','F','O',undefined][rnd(4)],isPregnantOrLactating:Math.random()<.3};
  const vit=[undefined,{bpSystolic:-1,bpDiastolic:0},{bpSystolic:NaN},{bloodGlucoseMgDl:1e9},{respiratoryRate:0},{respiratoryRate:-30},{heartRate:1e6}][rnd(7)];
  try{ evaluateStructuredSymptoms({patient:p,categoryId:cats[rnd(cats.length)],selectedSymptomIds:ids,severity:['MILD','MODERATE','SEVERE',undefined][rnd(4)] as any,vitals:vit as any,userNote:Math.random()<.2?'x'.repeat(rnd(5000)):undefined}); }catch(e:any){errs.push('struct:'+e.message.slice(0,80))}
}
const weird=['', ' ', '\u0000', '<script>alert(1)</script>', '😀'.repeat(2000), 'a'.repeat(200000), 'pregnan'+' '.repeat(100000)+'nausea', 'dizzy '+'stand '.repeat(30000), '(((((', '\\', 'گلے'.repeat(50000)];
for(const w of weird){ const t0=performance.now(); try{ detectEmergencyFromText(w); matchFreeTextSymptomOffline(w,base);}catch(e:any){errs.push('text:'+e.message.slice(0,80))} const ms=performance.now()-t0; if(ms>200) errs.push(`SLOW ${ms.toFixed(0)}ms for input len ${w.length}`); }
// proto pollution style ids
try{ evaluateStructuredSymptoms({patient:base,categoryId:'__proto__',selectedSymptomIds:['__proto__','constructor'] as any}); }catch(e:any){errs.push('proto:'+e.message.slice(0,80))}
console.log(errs.length ? 'FUZZ FAILURES: ' + [...new Set(errs)].slice(0, 15).join(' | ') : 'Fuzz OK: 5,000 random profiles and 10 hostile text inputs, no crashes, none over 200 ms.');
if (errs.length) process.exitCode = 1;
