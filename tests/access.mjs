import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const db = new PGlite();
const owner = "10000000-0000-4000-8000-000000000001";
const stranger = "10000000-0000-4000-8000-000000000002";
await db.exec(`
  create role anon;
  create role authenticated;
  create schema auth;
  grant usage on schema auth to authenticated;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select current_setting('request.jwt.claim.sub',true)::uuid
  $$;
  insert into auth.users values ('${owner}'), ('${stranger}');
`);
for (const path of [
  "migrations/20261223000100_allinone.sql",
  "migrations/20261223000400_bilingual_links.sql",
  "seed.sql",
]) {
  await db.exec(readFileSync("supabase/" + path, "utf8"));
}
await db.exec(`insert into public.allinone_owner(user_id) values ('${owner}')`);
const insert =
  "insert into allinone_links(title,url,category) values ('Test','https://example.com/','Webs') returning id";
const edit =
  "update allinone_links set title='Updated', description_en='New translation' returning id";
const remove = "delete from allinone_links returning id";
const denied = (sql) => assert.rejects(db.query(sql), { code: "42501" });
const count = async (sql, n) =>
  assert.equal((await db.query(sql)).rows.length, n);
await db.exec("set role anon");
await count("select * from allinone_links", 6);
for (const sql of [insert, edit, remove, "select user_id from allinone_owner"])
  await denied(sql);
for (const id of [stranger, owner]) {
  await db.exec(
    `reset role; set role authenticated; set request.jwt.claim.sub='${id}'`,
  );
  await count("select * from allinone_links", 6);
  await denied("delete from allinone_owner");
  await denied(`insert into allinone_owner(user_id) values ('${stranger}')`);
  if (id === stranger) {
    await count("select user_id from allinone_owner", 0);
    await denied(insert);
    await count(edit, 0);
    await count(remove, 0);
  } else {
    await count("select user_id from allinone_owner", 1);
    await count(insert, 1);
    await count(edit, 7);
    await count(remove, 7);
  }
}
await db.close();
console.log("OK · lectura pública y escritura exclusiva de la propietaria");
