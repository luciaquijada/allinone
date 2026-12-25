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
  create schema allinone_private;
  grant usage on schema auth to authenticated;
  create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
  create function auth.jwt() returns jsonb language sql stable as $$
    select current_setting('request.jwt.claims',true)::jsonb
  $$;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select current_setting('request.jwt.claim.sub',true)::uuid
  $$;
  insert into auth.users values ('${owner}'), ('${stranger}');
`);
for (const path of [
  "migrations/20261223000100_allinone.sql",
  "migrations/20261223000400_bilingual_links.sql",
  "migrations/20261224000100_active_owner_sessions.sql",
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
const session = "20000000-0000-4000-8000-000000000001";
await db.exec(
  `insert into auth.sessions values ('${session}','${owner}',null)`,
);
const claim = async (method, age = 0) => {
  const jwt = {
    session_id: session,
    amr: [{ method, timestamp: Math.floor(Date.now() / 1000) - age }],
  };
  await db.exec(`set request.jwt.claims = '${JSON.stringify(jwt)}'`);
};
const verify = async (expected) =>
  assert.equal(
    (await db.query("select public.allinone_recent_email_verification() as ok"))
      .rows[0].ok,
    expected,
  );
await claim("password");
await db.exec("set role anon");
await denied("select public.allinone_recent_email_verification()");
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
    await verify(false);
    await claim("otp", 1000);
    await verify(false);
    await claim("otp");
    await verify(true);
    await db.exec(
      `reset role; delete from auth.sessions; set role authenticated`,
    );
    await verify(false);
    await denied(insert);
    await count(edit, 0);
    await count(remove, 0);
    await db.exec(
      `reset role; insert into auth.sessions values ('${session}','${owner}',null); set role authenticated`,
    );
    await count(insert, 1);
    await count(edit, 7);
    await count(remove, 7);
  }
}
await db.close();
console.log("OK · lectura pública y escritura exclusiva de la propietaria");

const { allowAttempt } = await import("../app/authLimits.mjs");
for (let n = 0; n < 8; n++) assert.ok(allowAttempt("login", "192.0.2.1", 0));
assert.equal(allowAttempt("login", "192.0.2.1", 1), false);
assert.ok(allowAttempt("login", "192.0.2.2", 1));
for (let n = 0; n < 3; n++) assert.ok(allowAttempt("reset", "192.0.2.1", 1));
assert.equal(allowAttempt("reset", "192.0.2.1", 2), false);
assert.ok(allowAttempt("login", "192.0.2.1", 600000));
