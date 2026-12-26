import { createClient } from "@aws-amplifygen3/backend-client-js";

const url = process.env.AMPLIFY_BACKEND_URL;
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

let client: ReturnType<typeof createClient> | undefined;

/** The database and sign-in, or null when this build has none. The sample cafe never needs it. */
export function backend() {
  if (!url || !key) return null;
  return (client ??= createClient(url, key));
}
