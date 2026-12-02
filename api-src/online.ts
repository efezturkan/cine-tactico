// Vercel işlevi girişi: `npm run build:api` bunu api/online.mjs olarak paketler.
import { handle } from "../src/web/online/server/handler";
import { storeFromEnv } from "../src/web/online/server/store";

const store = storeFromEnv(process.env as Record<string, string | undefined>);
const run = (req: Request) => handle(req, store);
export const GET = run;
export const POST = run;
