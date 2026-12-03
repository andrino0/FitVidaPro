import { supabase } from "./supabase.js";
import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  writeBatch
} from "firebase/firestore";

/**
 * Migra somente a conta autenticada pelo próprio titular.
 * A senha é usada apenas nas chamadas diretas aos provedores de autenticação;
 * não é armazenada nem enviada para qualquer servidor nosso.
 */
export async function migrateSignedInLegacyAccount({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) throw new Error("Informe o e-mail e a senha atuais.");

  const legacy = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password
  });
  if (legacy.error) throw new Error("Não foi possível confirmar sua conta antiga: " + legacy.error.message);

  const legacyUser = legacy.data.user;
  if (!legacyUser?.id) throw new Error("A conta antiga não retornou um usuário válido.");

  let firebaseUser;
  try {
    const signed = await signInWithEmailAndPassword(auth, normalizedEmail, password);
    firebaseUser = signed.user;
  } catch (error) {
    if (error.code !== "auth/user-not-found" && error.code !== "auth/invalid-credential") {
      if (error.code === "auth/email-already-in-use") {
        throw new Error("Este e-mail já possui conta Firebase com outra senha. Use a recuperação de senha do Firebase antes de migrar; seus dados antigos continuam preservados.");
      }
      throw error;
    }
    try {
      const created = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      firebaseUser = created.user;
    } catch (createError) {
      if (createError.code === "auth/email-already-in-use") {
        throw new Error("Já existe uma conta Firebase com este e-mail. Entre nela com a senha Firebase correspondente ou recupere essa senha. Nenhum registro antigo foi apagado.");
      }
      throw createError;
    }
  }

  const profileResult = await supabase.from("profiles")
    .select("display_name")
    .eq("id", legacyUser.id)
    .maybeSingle();
  if (profileResult.error) throw new Error("A conta foi autenticada, mas não foi possível ler o perfil antigo: " + profileResult.error.message);

  const profileRef = doc(db, "profiles", firebaseUser.uid);
  await setDoc(profileRef, {
    displayName: profileResult.data?.display_name || legacyUser.user_metadata?.display_name || firebaseUser.displayName || "",
    email: normalizedEmail,
    migratedFrom: "supabase",
    legacyUserId: legacyUser.id,
    migratedAt: new Date().toISOString()
  }, { merge: true });

  let offset = 0;
  let migratedCount = 0;
  const pageSize = 400;
  while (true) {
    const page = await supabase.from("health_records")
      .select("id, category, payload, created_at")
      .eq("user_id", legacyUser.id)
      .order("created_at", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (page.error) throw new Error("Falha ao ler o histórico antigo. Os dados de origem foram mantidos: " + page.error.message);
    const rows = page.data || [];
    if (!rows.length) break;

    const batch = writeBatch(db);
    for (const row of rows) {
      const target = doc(db, "users", firebaseUser.uid, "health_records", String(row.id));
      batch.set(target, {
        category: row.category,
        payload: row.payload || {},
        created_at: row.created_at || new Date().toISOString(),
        legacyRecordId: String(row.id),
        migratedFrom: "supabase"
      }, { merge: true });
    }
    await batch.commit();
    migratedCount += rows.length;
    offset += rows.length;
    if (rows.length < pageSize) break;
  }

  const verify = await getDocs(query(collection(db, "users", firebaseUser.uid, "health_records")));
  if (verify.size < migratedCount) {
    throw new Error("A verificação encontrou menos registros no Firebase do que foram enviados. Não saia da conta antiga; os dados de origem continuam preservados.");
  }

  // Copia os dados locais sem apagar a chave antiga, para permitir recuperação.
  const localKeys = [
    "data",
    "notifications",
    "notification-settings",
    "last-update-notified"
  ];
  for (const suffix of localKeys) {
    const oldValue = localStorage.getItem(`fitvidapro-${suffix}-${legacyUser.id}`);
    if (oldValue !== null) {
      const newKey = `fitvidapro-${suffix}-${firebaseUser.uid}`;
      if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, oldValue);
    }
  }

  await supabase.auth.signOut();
  return {
    user: firebaseUser,
    legacyUserId: legacyUser.id,
    recordsMigrated: migratedCount,
    recordsVerified: verify.size
  };
}
