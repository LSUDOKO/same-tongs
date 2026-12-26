import { beforeAll, expect, test } from "vitest";
import { apply } from "@/engine/changes";
import { SAMPLE } from "@/engine/sample";
import { owner, visitor } from "./local";

type Client = Awaited<ReturnType<typeof owner>>;
let ana: Client, ben: Client, nobody: Client;
let id: string;

beforeAll(async () => {
  [ana, ben] = await Promise.all([owner(), owner()]);
  nobody = visitor();
  const { data, error } = await ana.from("kitchens").insert({ name: "Ana's cafe", doc: SAMPLE }).select("id").single();
  if (error) throw new Error(error.message);
  id = data.id;
});

test("only the owner can read, change or delete a kitchen", async () => {
  expect((await ana.from("kitchens").select("id")).data).toEqual([{ id }]);
  expect((await ben.from("kitchens").select("id")).data).toEqual([]);
  expect((await nobody.from("kitchens").select("id")).error).toBeTruthy();
  expect((await ben.from("kitchens").update({ name: "Mine now" }).eq("id", id).select("id")).data).toEqual([]);
  expect((await ben.from("kitchens").delete().eq("id", id).select("id")).data).toEqual([]);
  expect((await nobody.from("kitchens").insert({ name: "x", doc: SAMPLE })).error).toBeTruthy();
});

test("nobody can create a kitchen in someone else's name or set a share link by hand", async () => {
  expect((await ben.from("kitchens").insert({ name: "x", doc: SAMPLE, owner_id: "ana" })).error).toBeTruthy();
  expect((await ana.from("kitchens").update({ share_token: "guessable" }).eq("id", id)).error).toBeTruthy();
});

test("a save that names an old version changes nothing", async () => {
  const save = (version: number, name: string) =>
    ana.from("kitchens").update({ name, doc: SAMPLE }).eq("id", id).eq("version", version).select("version");
  const { data } = await ana.from("kitchens").select("version").eq("id", id).single();
  expect((await save(data!.version, "First tab")).data).toEqual([{ version: data!.version + 1 }]);
  expect((await save(data!.version, "Second tab")).data).toEqual([]);
});

test("a card is worked out by the database and goes out of date when a route could change", async () => {
  const forged = await ana.from("cards").insert({ kitchen_id: id, confirmed_by: "Ana", result: {} });
  expect(forged.error).toBeTruthy();
  const { data: card } = await ana.from("cards").insert({ kitchen_id: id, confirmed_by: "Ana" }).select("result, revision").single();
  expect(card!.result.peanut.route).toContain("Chips");
  expect(card!.result.peanut.holds).toEqual(["Chicken satay"]);

  const { data: token } = await ana.rpc("share_kitchen", { kitchen: id, enabled: true });
  const shared = async () => (await nobody.rpc("shared_card", { token })).data;
  expect((await shared()).card.stale).toBe(false);

  const moved = { ...SAMPLE, items: SAMPLE.items.map((i) => ({ ...i, x: 0.5, price: 1 })) };
  await ana.from("kitchens").update({ doc: moved }).eq("id", id);
  expect((await shared()).card.stale).toBe(false);

  await ana.from("kitchens").update({ doc: apply(SAMPLE, { do: "second", item: "tongs" }, "peanut") }).eq("id", id);
  expect((await shared()).card.stale).toBe(true);
});

test("a share link shows the card only, and stops working when it is switched off", async () => {
  const { data: token } = await ana.rpc("share_kitchen", { kitchen: id, enabled: true });
  expect(token).toMatch(/^[0-9a-f]{64}$/);
  const { data } = await nobody.rpc("shared_card", { token });
  expect(Object.keys(data)).toEqual(["card", "kitchen"]);
  expect((await ben.rpc("share_kitchen", { kitchen: id, enabled: false })).data).toBeNull();
  expect((await nobody.rpc("shared_card", { token })).data).not.toBeNull();
  await ana.rpc("share_kitchen", { kitchen: id, enabled: false });
  expect((await nobody.rpc("shared_card", { token })).data).toBeNull();
  expect((await nobody.rpc("share_kitchen", { kitchen: id, enabled: true })).error).toBeTruthy();
});

test("cards and checks of one owner are invisible to another", async () => {
  await ana.from("checks").insert({ kitchen_id: id, dusted: "satay", marks: { tongs: "glow", tray: "dark" } });
  expect((await ana.from("checks").select("id")).data).toHaveLength(1);
  for (const table of ["cards", "checks"]) {
    expect((await ben.from(table).select("id")).data).toEqual([]);
    expect((await nobody.from(table).select("id")).error).toBeTruthy();
  }
  expect((await ben.from("cards").insert({ kitchen_id: id, confirmed_by: "Ben" })).error).toBeTruthy();
  expect((await ben.from("checks").insert({ kitchen_id: id, dusted: "satay", marks: {} })).error).toBeTruthy();
  expect((await ana.from("checks").insert({ kitchen_id: id, dusted: "satay", marks: { tongs: "safe" } })).error).toBeTruthy();
});

test("one account holds at most 20 kitchens", async () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ name: `Kitchen ${i}`, doc: { items: [], jobs: [] } }));
  for (const row of rows) expect((await ben.from("kitchens").insert(row)).error).toBeNull();
  expect((await ben.from("kitchens").insert(rows[0])).error).toBeTruthy();
});
