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
  create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$
    select current_setting('request.jwt.claim.sub',true)::uuid
  $$;
  insert into auth.users values ('${owner}'), ('${stranger}');
`);
for (const path of [
  "migrations/20261223000100_allinone.sql",
  "migrations/20261223000200_owner_enrollment.sql",
  "migrations/20261223000300_private_access.sql",
  "migrations/20261223125837_private_library.sql",
  "migrations/20261223000400_bilingual_links.sql",
  "seed.sql",
]) {
  await db.exec(readFileSync("supabase/" + path, "utf8"));
}
await db.exec(`insert into public.allinone_owner(user_id) values ('${owner}')`);
const save =
  "insert into allinone_saves(title,url,category,note) values ('Site','https://example.com/','Webs','Private') returning id";
const insert =
  "insert into allinone_links(title,url,category) values ('Test','https://example.com/','Webs') returning id";
const edit =
  "update allinone_links set title='Updated', description_en='New translation' returning id";
const remove = "delete from allinone_links returning id";
const denied = (sql) => assert.rejects(db.query(sql), { code: "42501" });
const count = async (sql, n) =>
  assert.equal((await db.query(sql)).rows.length, n);
await db.exec("update auth.users set email_confirmed_at=now()");
await count("select * from allinone_owner", 1);
await db.exec(
  readFileSync(
    "supabase/migrations/20261223131725_social_profiles.sql",
    "utf8",
  ),
);
await db.exec(
  "insert into auth.users(id,email_confirmed_at) values ('10000000-0000-4000-8000-000000000003',now())",
);
await count("select * from allinone_owner", 1);
const asUser = async (id) =>
  db.exec(
    `reset role; set role authenticated; set request.jwt.claim.sub='${id}'`,
  );
const postQuery = "select * from allinone_posts";
await asUser(stranger);
await denied(
  "insert into allinone_profiles(handle,display_name) values ('admin','Other')",
);
await count(
  "insert into allinone_profiles(handle,display_name) values ('reader','Reader') returning user_id",
  1,
);
await count(
  "update allinone_profiles set bio='test' where handle='quijadadev' returning handle",
  0,
);
await assert.rejects(
  db.query(`insert into allinone_follows(followed) values ('${stranger}')`),
  { code: "23514" },
);
await count(
  `insert into allinone_follows(followed) values ('${owner}') returning followed`,
  1,
);
await count("select * from allinone_follows", 1);
await count(save, 1);
await count(postQuery, 0);
await count("update allinone_saves set is_public=true returning id", 1);
await denied("delete from allinone_posts");
await denied(insert);
await db.exec("reset role;set role anon");
await count(postQuery, 1);
await denied("select * from allinone_follows");
await denied("select note from allinone_saves");
const visible = (await db.query(postQuery)).rows[0];
assert.deepEqual(Object.keys(visible).sort(), [
  "author",
  "category",
  "description",
  "description_en",
  "id",
  "published_at",
  "title",
  "url",
]);
await asUser(owner);
await count("select * from allinone_follows", 0);
await count("update allinone_saves set is_public=false returning id", 0);
await count(postQuery, 1);
await asUser(stranger);
await count("delete from allinone_follows returning followed", 1);
await count("update allinone_saves set is_public=false returning id", 1);
await count(postQuery, 0);
await db.exec(
  "update allinone_saves set is_public=true;delete from allinone_saves",
);
await count(postQuery, 0);
await db.exec("reset role");
console.log(
  "OK · signup, reserved aliases, follow privacy, publish, withdraw, delete and editorial isolation",
);
await db.exec("set role anon");
await denied("select * from allinone_saves");
await denied(save);
await count("select * from allinone_links", 6);
for (const sql of [insert, edit, remove, "select user_id from allinone_owner"])
  await denied(sql);
for (const id of [stranger, owner]) {
  await db.exec(
    `reset role; set role authenticated; set request.jwt.claim.sub='${id}'`,
  );
  await count("select * from allinone_links", 6);
  await count("select * from allinone_saves", 0);
  await count("update allinone_saves set title='Other' returning id", 0);
  await count("delete from allinone_saves returning id", 0);
  await count(save, 1);
  await assert.rejects(db.query(save), { code: "23505" });
  await denied("update allinone_saves set user_id='" + owner + "'");
  await count("select * from allinone_saves", 1);
  await count("update allinone_saves set favorite=true returning id", 1);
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
