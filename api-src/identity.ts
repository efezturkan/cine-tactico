// Vercel işlevi girişi: `npm run build:api` bunu api/identity.mjs olarak paketler.
import { storeFromEnv } from "../src/web/online/server/store";
import { identityDbFromEnv } from "../src/web/identity/server/db";
import { handleIdentity } from "../src/web/identity/server/handler";
import { resolveSessionSecret } from "../src/web/identity/server/session";

const env = process.env as Record<string, string | undefined>;
let cachedStore: ReturnType<typeof storeFromEnv> | null = null;
function getStore() {
  if (!cachedStore) cachedStore = storeFromEnv(env);
  return cachedStore;
}

const run = async (req: Request) => {
  try {
    return await handleIdentity(req, {
      db: identityDbFromEnv(env),
      store: getStore(),
      secret: resolveSessionSecret(env),
      now: Date.now(),
      env,
    });
  } catch {
    return new Response(JSON.stringify({ error: "IDENTITY_UNAVAILABLE" }), {
      status: 503,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "x-robots-tag": "noindex, noai, noimageai",
      },
    });
  }
};

export const maxDuration = 10;
export const GET = run;
export const POST = run;
export const OPTIONS = run;
