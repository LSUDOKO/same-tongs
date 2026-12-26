import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { createClient } from "@aws-amplifygen3/backend-client-js";

const { local } = JSON.parse(readFileSync("amplify.local.json", "utf8"));
if (!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(local?.endpoint ?? "")) throw new Error("Start the local backend first");

/** Runs a query that returns one JSON value, through the Amplify CLI. */
export function sql(text: string) {
  const file = join(mkdtempSync(join(tmpdir(), "same-tongs-")), "query.sql");
  writeFileSync(file, text);
  const out = execFileSync("aws", ["amplifygen3", "local", "db", "query", "--file", file, "--output", "json"], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  return JSON.parse(Object.values<string>(JSON.parse(out)[0])[0]);
}

export const visitor = () => createClient(local.endpoint, "hpk_v1.local");

export async function owner() {
  const client = visitor();
  const { error } = await client.auth.signUp.email({
    email: `test-${randomUUID()}@example.com`,
    password: randomUUID(),
    name: "Test owner",
  });
  if (error) throw new Error(error.message);
  return client;
}
