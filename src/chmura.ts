/** Konto rodzica i kopia postępu w Firebase. Ładowane dopiero, gdy jest potrzebne, żeby start był lekki. */
import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider,
  GoogleAuthProvider, initializeAuth, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut,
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
const auth = initializeAuth(app, { persistence: browserLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver }), db = getFirestore(app);
if (import.meta.env.MODE === 'emulator') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
auth.languageCode = 'pl';
/** haslo: czy konto ma własne hasło (konto tylko z Google go nie ma). */
export interface Konto { uid: string; email: string; google: boolean; haslo: boolean }
const konto = (): Konto | null => {
  const u = auth.currentUser, ma = (id: string) => u!.providerData.some(d => d.providerId === id);
  return u && { uid: u.uid, email: u.email || '', google: ma('google.com'), haslo: ma('password') };
};
// Na razie jedno dziecko na konto; ścieżka pozwala dodać kolejne.
const miejsce = (uid: string) => doc(db, 'rodziny', uid, 'dzieci', 'pierwsze');

export const sluchaj = (f: (k: Konto | null) => void) => onAuthStateChanged(auth, () => f(konto()));
export const zaloz = (e: string, h: string) => createUserWithEmailAndPassword(auth, e, h);
export const zaloguj = (e: string, h: string) => signInWithEmailAndPassword(auth, e, h);
// Na wspólnym tablecie Google ma zawsze zapytać, które konto wybrać.
const google = () => new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' });
export const zalogujGoogle = () => signInWithPopup(auth, google());
export const przypomnij = (e: string) => sendPasswordResetEmail(auth, e);
export const wyloguj = () => signOut(auth);

/** Łączy postęp z urządzenia z zapisanym na koncie i zwraca wspólny wynik. */
export function synchronizuj(uid: string, lokalny: Postep): Promise<Postep> {
  return runTransaction(db, async t => {
    const s = await t.get(miejsce(uid)), p = s.exists() ? polacz(lokalny, { ...pusty(), ...(s.data() as Partial<Postep>) }) : lokalny;
    t.set(miejsce(uid), { pseudonim: p.pseudonim, maskotka: p.maskotka, ukonczone: p.ukonczone, dni: p.dni, opieka: p.opieka, melodie: p.melodie });
    return p;
  });
}
export const usunPostep = (uid: string) => deleteDoc(miejsce(uid));
export async function usunKonto(haslo: string) {
  const u = auth.currentUser!;
  if (konto()!.haslo) await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, haslo));
  else await reauthenticateWithPopup(u, google());
  await deleteDoc(miejsce(u.uid));
  await deleteUser(u);
}
const ZLE_HASLO = 'Adres lub hasło się nie zgadza. Jeśli konto jest z Google, użyj przycisku Google.';
const BLEDY: Record<string, string> = {
  'auth/email-already-in-use': 'Ten adres ma już konto. Wybierz logowanie.',
  'auth/invalid-email': 'Sprawdź adres e-mail.',
  'auth/invalid-credential': ZLE_HASLO,
  'auth/wrong-password': ZLE_HASLO,
  'auth/user-not-found': ZLE_HASLO,
  'auth/weak-password': 'Hasło musi mieć co najmniej 8 znaków.',
  'auth/password-does-not-meet-requirements': 'Hasło jest za słabe. Użyj dłuższego.',
  'auth/too-many-requests': 'Za dużo prób. Odczekaj kilka minut.',
  'auth/popup-closed-by-user': 'Okno Google zostało zamknięte. Spróbuj jeszcze raz.',
  'auth/cancelled-popup-request': 'Okno Google zostało zamknięte. Spróbuj jeszcze raz.',
  'auth/popup-blocked': 'Przeglądarka zablokowała okno Google. Zezwól na wyskakujące okna i spróbuj ponownie.',
  'auth/operation-not-allowed': 'Ten sposób logowania nie jest jeszcze włączony.',
  'auth/user-mismatch': 'To inne konto Google. Wybierz to samo, którego używasz w aplikacji.',
  'auth/network-request-failed': 'Brak internetu. Spróbuj ponownie później.',
};
export const opisBledu = (e: unknown) => BLEDY[(e as { code?: string }).code || ''] || 'Nie udało się. Sprawdź internet i spróbuj ponownie.';
