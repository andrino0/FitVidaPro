import { initializeApp, getApp, getApps } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where
} from "firebase/firestore";

// Firebase Web configuration. These identifiers are public client settings;
// never place Firebase Admin credentials or service-account keys in the app.
const firebaseConfig = {
  apiKey: "AIzaSyASvVP0MkAmWrFoA98MtoQzUhj_RKvWbAc",
  authDomain: "fitvidapro.firebaseapp.com",
  projectId: "fitvidapro",
  storageBucket: "fitvidapro.firebasestorage.app",
  messagingSenderId: "372299939887",
  appId: "1:372299939887:web:7708486317b6e6f9a6c6da"
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

export const observeAuth = callback => onAuthStateChanged(auth, callback);
export const registerWithEmail = async (email, password, displayName = "") => {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) await updateProfile(credential.user, { displayName: displayName.trim() });
  await saveProfile(credential.user, { displayName: displayName.trim() });
  return credential;
};
export const loginWithEmail = (email, password) =>
  signInWithEmailAndPassword(auth, email.trim(), password);
export const requestPasswordReset = email => sendPasswordResetEmail(auth, email.trim());
export const logout = () => signOut(auth);

export async function saveProfile(user, fields = {}) {
  if (!user?.uid) throw new Error("Faça login para salvar seu perfil.");
  const ref = doc(db, "profiles", user.uid);
  const current = await getDoc(ref);
  await setDoc(ref, {
    displayName: fields.displayName ?? user.displayName ?? "",
    email: user.email ?? "",
    updatedAt: serverTimestamp(),
    ...(current.exists() ? {} : { createdAt: serverTimestamp() })
  }, { merge: true });
}

export async function getProfile(uid) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Acesso não autorizado ao perfil.");
  const snapshot = await getDoc(doc(db, "profiles", uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function listHealthRecords(uid, category = null, maxItems = 500) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Acesso não autorizado aos registros.");
  const base = collection(db, "users", uid, "health_records");
  const constraints = [orderBy("created_at", "desc"), limit(maxItems)];
  if (category) constraints.unshift(where("category", "==", category));
  const snapshot = await getDocs(query(base, ...constraints));
  return snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
}

export async function addHealthRecord(uid, category, payload) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Acesso não autorizado aos registros.");
  const ref = await addDoc(collection(db, "users", uid, "health_records"), {
    category,
    payload,
    created_at: new Date().toISOString(),
    createdAt: serverTimestamp()
  });
  return { id: ref.id, category, payload, created_at: new Date().toISOString() };
}

export async function removeHealthRecord(uid, recordId) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error("Acesso não autorizado aos registros.");
  await deleteDoc(doc(db, "users", uid, "health_records", recordId));
}
