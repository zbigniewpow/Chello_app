/** Konto rodzica i kopia postępu w Firebase. Ładowane dopiero, gdy jest potrzebne, żeby start był lekki. */
import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, initializeAuth,
  onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import { connectFirestoreEmulator, deleteDoc, doc, getFirestore, runTransaction } from 'firebase/firestore/lite';
import { polacz, pusty, type Postep } from './postep';

// Ta konfiguracja jest jawna z założenia. Danych pilnują reguły w firestore.rules.
const app = initializeApp({
  apiKey: 'AIzaSyDbAngDmy2XSAfmJL45eO-XEuf7iOX1meI',
  authDomain: 'chelloapp-8165b.firebaseapp.com',
  projectId: 'chelloapp-8165b',
  appId: '1:987609503907:web:193fa6f41c599b745b4716',
});
const auth = initializeAuth(app, { persistence: browserLocalPersistence }), db = getFirestore(app);
if (import.meta.env.MODE === 'emulator') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
auth.languageCode = 'pl';
export interface Konto { uid: string; email: string }
const konto = () => (auth.currentUser ? { uid: auth.currentUser.uid, email: auth.currentUser.email || '' } : null);
// Na razie jedno dziecko na konto; ścieżka pozwala dodać kolejne.
const miejsce = (uid: string) => doc(db, 'rodziny', uid, 'dzieci', 'pierwsze');

export const sluchaj = (f: (k: Konto | null) => void) => onAuthStateChanged(auth, () => f(konto()));
export const zaloz = (e: string, h: string) => createUserWithEmailAndPassword(auth, e, h);
export const zaloguj = (e: string, h: string) => signInWithEmailAndPassword(auth, e, h);
export const przypomnij = (e: string) => sendPasswordResetEmail(auth, e);
export const wyloguj = () => signOut(auth);

/** Łączy postęp z urządzenia z zapisanym na koncie i zwraca wspólny wynik. */
export function synchronizuj(uid: string, lokalny: Postep): Promise<Postep> {
  return runTransaction(db, async t => {
    const s = await t.get(miejsce(uid)), p = s.exists() ? polacz(lokalny, { ...pusty(), ...(s.data() as Partial<Postep>) }) : lokalny;
    t.set(miejsce(uid), { pseudonim: p.pseudonim, maskotka: p.maskotka, ukonczone: p.ukonczone, dni: p.dni, opieka: p.opieka });
    return p;
  });
}
export const usunPostep = (uid: string) => deleteDoc(miejsce(uid));
export async function usunKonto(haslo: string) {
  const u = auth.currentUser!;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, haslo));
  await deleteDoc(miejsce(u.uid));
  await deleteUser(u);
}
const BLEDY: Record<string, string> = {
  'auth/email-already-in-use': 'Ten adres ma już konto. Wybierz logowanie.',
  'auth/invalid-email': 'Sprawdź adres e-mail.',
  'auth/invalid-credential': 'Adres lub hasło się nie zgadza.',
  'auth/wrong-password': 'Adres lub hasło się nie zgadza.',
  'auth/user-not-found': 'Adres lub hasło się nie zgadza.',
  'auth/weak-password': 'Hasło musi mieć co najmniej 8 znaków.',
  'auth/password-does-not-meet-requirements': 'Hasło jest za słabe. Użyj dłuższego.',
  'auth/too-many-requests': 'Za dużo prób. Odczekaj kilka minut.',
  'auth/network-request-failed': 'Brak internetu. Spróbuj ponownie później.',
};
export const opisBledu = (e: unknown) => BLEDY[(e as { code?: string }).code || ''] || 'Nie udało się. Sprawdź internet i spróbuj ponownie.';
