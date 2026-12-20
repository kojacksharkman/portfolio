import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import handler from "../api/messages.js";

const db = new PGlite();
const owner = "33333333-3333-4333-8333-333333333333";
const stranger = "44444444-4444-4444-8444-444444444444";
const login = async (id, provider = "google") =>
  db.exec(
    `reset role; set role authenticated; set request.test_id='${id}'; set request.provider='${provider}'`,
  );
const count = async () =>
  (await db.query("select * from public.portfolio_messages")).rows.length;
try {
  await db.exec(`
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
insert into auth.users values ('${owner}'), ('${stranger}');
create table auth.sessions (id uuid primary key,user_id uuid,created_at timestamptz);
insert into auth.sessions select id,id,now() from auth.users;
create table auth.identities (user_id uuid,provider text);
insert into auth.identities select id,'google' from auth.users;
create function auth.uid() returns uuid language sql as $$ select current_setting('request.test_id')::uuid $$;
create function auth.jwt() returns jsonb language sql as $$ select jsonb_build_object('session_id',auth.uid(),'amr',jsonb_build_array(jsonb_build_object('method',case when current_setting('request.provider')='google' then 'oauth' else 'password' end))) $$;
`);
  await db.exec(
    await readFile(new URL("../supabase/inbox.sql", import.meta.url), "utf8"),
  );
  const insert =
    "select public.submit_portfolio_message('Test','test@example.org','hello','hash') as ok";
  await db.exec("set role service_role");
  await assert.rejects(db.query(insert), /Inbox unavailable/);
  await db.exec(
    `reset role; insert into inbox_private.owner (user_id) values ('${owner}'); set role service_role;`,
  );
  for (let i = 0; i < 6; i++)
    assert.equal((await db.query(insert)).rows[0].ok, i < 5);
  await db.exec("reset role; set role anon");
  await assert.rejects(count, /permission denied/);
  await assert.rejects(db.query(insert), /permission denied/);
  for (const [id, provider] of [
    [stranger, "google"],
    [owner, "email"],
  ]) {
    await login(id, provider);
    assert.equal(await count(), 0);
    await assert.rejects(db.query(insert), /permission denied/);
    await assert.rejects(
      db.exec("select * from inbox_private.owner"),
      /permission denied/,
    );
    await db.exec(
      "update public.portfolio_messages set archived=true;delete from public.portfolio_messages;",
    );
  }
  await db.exec(
    "reset role;update auth.sessions set created_at=now()-interval '2 hours';",
  );
  await login(owner);
  assert.equal(await count(), 0);
  await db.exec("reset role;update auth.sessions set created_at=now();");
  await login(owner);
  assert.equal(await count(), 5);
  await assert.rejects(
    db.exec("update public.portfolio_messages set message='change'"),
    /permission denied/,
  );
  await db.exec(
    "update public.portfolio_messages set starred=true,is_read=true where archived=false;delete from public.portfolio_messages where starred and is_read;",
  );
  assert.equal(await count(), 0);
  console.log("RLS, limited updates, owner access and database quotas passed.");
} finally {
  await db.close();
}

const env = {
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "secret",
  TURNSTILE_SITE_KEY: "sitekey",
  TURNSTILE_SECRET_KEY: "captcha",
  PORTFOLIO_HOST: "example.org",
};
const headers = {
  origin: "https://example.org",
  "content-type": "application/json",
  "x-vercel-forwarded-for": "192.0.2.2",
};
const body = {
  name: "Visitor",
  email: "test@example.org",
  message: "Hello",
  token: "test",
};
const send = async (req = {}) => {
  const res = {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json(value) {
      this.value = value;
    },
  };
  await handler({ method: "POST", headers, body, ...req }, res);
  return res;
};
const original = globalThis.fetch;
try {
  Object.assign(process.env, env);
  let verified = {
      hostname: env.PORTFOLIO_HOST,
      action: "portfolio_contact",
      success: true,
    },
    saved = true,
    calls = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    if (url.startsWith("https://challenges.cloudflare.com/"))
      return Response.json(verified);
    assert.equal(
      url,
      env.SUPABASE_URL + "/rest/v1/rpc/submit_portfolio_message",
    );
    assert.ok(!options.body.includes("192.0.2.2"));
    return Response.json(saved);
  };
  assert.deepEqual((await send({ method: "GET" })).value, {
    url: env.SUPABASE_URL,
    key: env.SUPABASE_PUBLISHABLE_KEY,
    sitekey: "sitekey",
  });
  assert.equal(
    (await send({ headers: { ...headers, origin: "https://other.example" } }))
      .code,
    403,
  );
  for (const invalid of [
    { email: "test" },
    { website: "bot" },
    { message: " " },
    { message: "x".repeat(3001) },
    { token: null },
  ]) {
    assert.equal((await send({ body: { ...body, ...invalid } })).code, 400);
  }
  assert.equal(calls, 0);
  assert.equal((await send()).code, 201);
  saved = false;
  assert.equal((await send()).code, 429);
  verified.hostname = "wrong.example";
  assert.equal((await send()).code, 403);
  verified.hostname = env.PORTFOLIO_HOST;
  verified.success = false;
  assert.equal((await send()).code, 403);
  assert.equal(calls, 6);
  delete process.env.SUPABASE_SECRET_KEY;
  assert.equal((await send()).code, 503);
  console.log("Contact validation, verification and secret isolation passed.");
} finally {
  globalThis.fetch = original;
}
