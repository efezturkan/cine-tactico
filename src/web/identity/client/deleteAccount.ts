"use client";
import { deleteIdentityAccount } from "./identityClient";
import { clearSessionToken } from "./secureStorage";
import { online } from "../../online/client/client";

export interface DeleteAccountDeps {
  leaveOnline: () => Promise<unknown>;
  deleteRemote: () => Promise<unknown>;
  clearToken: () => Promise<void>;
}

const defaultDeps: DeleteAccountDeps = {
  leaveOnline: () => online.leave(),
  deleteRemote: () => deleteIdentityAccount(),
  clearToken: () => clearSessionToken(),
};

/**
 * Apple 5.1.1(v): hesap ya da misafir kimliği uygulama içinden silinir. Sıra önemlidir:
 * 1) bekleyen kuyruk/oda kapatılır (en iyi çaba), 2) sunucu kimliği anonimleştirir ve oturumu iptal eder,
 * 3) yerel oturum anahtarı silinir. Sunucu adımı başarısızsa fırlatır ve yerel veri SİLİNMEZ (kullanıcı yeniden dener).
 */
export async function deleteAccountEverywhere(deps: DeleteAccountDeps = defaultDeps): Promise<void> {
  await deps.leaveOnline().catch(() => {});
  await deps.deleteRemote();
  await deps.clearToken();
}
