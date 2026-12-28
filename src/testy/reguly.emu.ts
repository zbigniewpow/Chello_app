import { afterAll, beforeAll, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
const ok = { pseudonim: 'Nutka', maskotka: 'wiola', ukonczone: [0, 1], dni: { '2026-12-28': 60 } };
const S = 'rodziny/ala/dzieci/pierwsze';
let e: RulesTestEnvironment;
beforeAll(async () => { e = await initializeTestEnvironment({ projectId: 'demo-chello', firestore: { rules: readFileSync('firestore.rules', 'utf8') } }); });
afterAll(() => e.cleanup());
const jako = (u?: string) => (u ? e.authenticatedContext(u) : e.unauthenticatedContext()).firestore();
it('rodzic zapisuje, czyta i usuwa swoje dane', async () => {
  const b = jako('ala');
  await assertSucceeds(setDoc(doc(b, S), ok)); await assertSucceeds(getDoc(doc(b, S))); await assertSucceeds(deleteDoc(doc(b, S)));
});
it('obcy i niezalogowany nie mają dostępu', async () => {
  await setDoc(doc(jako('ala'), S), ok);
  for (const b of [jako('ola'), jako()]) { await assertFails(getDoc(doc(b, S))); await assertFails(setDoc(doc(b, S), ok)); await assertFails(deleteDoc(doc(b, S))); }
});
it('odrzuca obce pola, zły typ i inne kolekcje', async () => {
  const b = jako('ala');
  await assertFails(setDoc(doc(b, S), { ...ok, nazwisko: 'x' }));
  await assertFails(setDoc(doc(b, S), { ...ok, maskotka: 'pies' }));
  await assertFails(setDoc(doc(b, S), { ...ok, pseudonim: 'x'.repeat(21) }));
  const opieka = { nutki: 3, najedzenie: 60, humor: 70, kiedy: 1 };
  await assertSucceeds(setDoc(doc(b, S), { ...ok, opieka }));
  await assertFails(setDoc(doc(b, S), { ...ok, opieka: { ...opieka, nutki: 1000 } }));
  await assertFails(setDoc(doc(b, S), { ...ok, opieka: { ...opieka, tekst: 'x' } }));
  await assertSucceeds(setDoc(doc(b, S), { ...ok, opieka, melodie: { a1: '["Kotek",2,"8q"]', a2: '' } }));
  await assertFails(setDoc(doc(b, S), { ...ok, melodie: 'x' }));
  await assertFails(setDoc(doc(b, S), { ...ok, melodie: Object.fromEntries(Array.from({ length: 81 }, (_, i) => ['m' + i, 'x'])) }));
  await assertFails(setDoc(doc(b, 'inne/ala'), ok));
  await assertFails(setDoc(doc(b, 'rodziny/ala'), ok));
});
