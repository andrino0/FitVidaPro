import { supabase } from "./supabase.js";
import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut
} from "firebase/auth";
import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  writeBatch
} from "firebase/firestore";

const MIGRATION_FLAG = "fitvidapro-migration-in-progress";
const notifyAuthReady = () => window.dispatchEvent(new Event("fitvidapro-auth-updated"));

/**
 * Migra somente a conta autenticada pelo próprio titular.
 * A senha é usada apenas nas chamadas diretas aos provedores de autenticação.
 */
export async function migrateSignedInLegacyAccount({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) throw new Error("Informe o e-mail e a senha atuais.");

  const legacy = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
  if (legacy.error) throw new Error("Não foi possível confirmar sua conta antiga: " + legacy.error.message);

  const legacyUser = legacy.data.user;
  if (!legacyUser?.id) throw new Error("A conta antiga não retornou um usuário válido.");

  // Impede que o observador de autenticação abra o app antes da conferência final.
  localStorage.setItem(MIGRATION_FLAG, "true");
  try {
    let firebaseUser;
    try {
      firebaseUser = (await signInWithEmailAndPassword(auth, normalizedEmail, password)).user;
    } catch (error) {
      if (error.code !== "auth/user-not-found" && error.code !== "auth/invalid-credential") {
        if (error.code === "auth/email-already-in-use") {
          throw new Error("Este e-mail já possui conta Firebase com outra senha. Recupere a senha Firebase antes de migrar; os dados antigos continuam preservados.");
        }
        throw error;
      }
      try {
        firebaseUser = (await createUserWithEmailAndPassword(auth, normalizedEmail, password)).user;
      } catch (createError) {
        if (createError.code === "auth/email-already-in-use") {
          throw new Error("Já existe uma conta Firebase com este e-mail. Entre nela com a senha Firebase correspondente ou recupere essa senha. Nenhum registro antigo foi apagado.");
        }
        throw createError;
      }
    }

    // O esquema SQL versionado garante health_records, mas profiles pode não existir
    // em instalações antigas. O nome é complementar; sua ausência não bloqueia o histórico.
    let legacyDisplayName = legacyUser.user_metadata?.display_name
      || legacyUser.user_metadata?.full_name
      || firebaseUser.displayName
      || "";
    try {
      const profileResult = await supabase.from("profiles")
        .select("display_name").eq("id", legacyUser.id).maybeSingle();
      if (!profileResult.error && profileResult.data?.display_name) {
        legacyDisplayName = profileResult.data.display_name;
      }
    } catch {
      // Perfil antigo é opcional; a migração dos registros deve continuar.
    }

    await setDoc(doc(db, "profiles", firebaseUser.uid), {
      displayName: legacyDisplayName,
      email: normalizedEmail,
      migratedFrom: "supabase",
      legacyUserId: legacyUser.id,
      migratedAt: new Date().toISOString()
    }, { merge: true });

    let offset = 0;
    let migratedCount = 0;
    const migratedIds = new Set();
    const pageSize = 400;
    while (true) {
      const page = await supabase.from("health_records")
        .select("id, category, payload, created_at")
        .eq("user_id", legacyUser.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (page.error) throw new Error("Falha ao ler o histórico antigo. A origem foi mantida: " + page.error.message);
      const rows = page.data || [];
      if (!rows.length) break;

      const batch = writeBatch(db);
      for (const row of rows) {
        const recordId = String(row.id);
        migratedIds.add(recordId);
        // Prefixo evita colisão com documentos criados diretamente no Firebase.
        const firebaseRecordId = `legacy_${encodeURIComponent(recordId)}`;
        batch.set(doc(db, "users", firebaseUser.uid, "health_records", firebaseRecordId), {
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
    const verifiedIds = new Set(verify.docs.map(snapshot => String(snapshot.data().legacyRecordId ?? "")));
    const missingIds = [...migratedIds].filter(recordId => !verifiedIds.has(recordId));
    if (missingIds.length > 0) {
      throw new Error("A conferência não encontrou " + missingIds.length + " registro(s) no Firebase. Os dados antigos continuam preservados.");
    }

    // Mantém as chaves antigas; só preenche as novas quando ainda não existem.
    for (const suffix of ["data", "notifications", "notification-settings", "last-update-notified"]) {
      const oldValue = localStorage.getItem(`fitvidapro-${suffix}-${legacyUser.id}`);
      const newKey = `fitvidapro-${suffix}-${firebaseUser.uid}`;
      if (oldValue !== null && localStorage.getItem(newKey) === null) localStorage.setItem(newKey, oldValue);
    }

    await firebaseSignOut(auth);
    return {
      legacyUserId: legacyUser.id,
      recordsMigrated: migratedCount,
      recordsVerified: verify.size
    };
  } catch (error) {
    try { await firebaseSignOut(auth); } catch {}
    throw error;
  } finally {
    try { await supabase.auth.signOut(); } catch {}
    localStorage.removeItem(MIGRATION_FLAG);
    notifyAuthReady();
  }
}
