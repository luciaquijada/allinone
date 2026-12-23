const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const http = require("node:http");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const site = "http://127.0.0.1:3086";
const api = "http://127.0.0.1:3087";
let received, updated;
const mock = http.createServer(async (req, res) => {
  let body = "";
  for await (const data of req) body += data;
  const url = new URL(req.url, api);
  res.setHeader("content-type", "application/json");
  if (
    url.pathname === "/auth/v1/user" &&
    req.method === "GET" &&
    req.headers.authorization === "Bearer test-owner"
  )
    return res.end(
      JSON.stringify({ id: "test", email_confirmed_at: "2026-01-01" }),
    );
  if (url.pathname === "/auth/v1/recover") {
    received = {
      email: JSON.parse(body).email,
      redirect: url.searchParams.get("redirect_to"),
    };
    return res.end("{}");
  }
  if (url.pathname === "/rest/v1/allinone_links") return res.end("[]");
  if (url.pathname === "/rest/v1/allinone_owner")
    return res.end(
      req.headers.authorization === "Bearer test-owner"
        ? '[{"user_id":"test"}]'
        : "[]",
    );
  if (
    url.pathname === "/auth/v1/user" &&
    req.method === "PUT" &&
    req.headers.authorization === "Bearer test-owner"
  ) {
    updated = JSON.parse(body).password;
    return res.end("{}");
  }
  res.writeHead(400).end("{}");
});
async function run() {
  mock.listen(3087, "127.0.0.1");
  await once(mock, "listening");
  const server = spawn(
    process.execPath,
    [
      require.resolve("next/dist/bin/next"),
      "start",
      "-p",
      "3086",
      "-H",
      "127.0.0.1",
    ],
    {
      env: {
        ...process.env,
        SUPABASE_URL: api,
        SUPABASE_PUBLISHABLE_KEY: "test",
        SITE_URL: site,
      },
      stdio: "inherit",
    },
  );
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
    });
    const page = await browser.newPage({
      viewport: { width: 320, height: 780 },
    });
    page.setDefaultTimeout(5500);
    for (let n = 0; n < 40; n++) {
      try {
        if ((await fetch(site + "/login")).ok) break;
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    const click = (text) =>
      page.getByText(text, { exact: true }).first().click();
    const visible = (text) =>
      page.getByText(text, { exact: true }).first().waitFor();
    await page.goto(site + "/login");
    await click("He olvidado mi contraseña");
    await page.waitForURL(site + "/reset-password");
    await click("Modo claro");
    await page.locator("input[name=email]").fill("owner@example.com");
    await click("Enviar enlace");
    await visible("Revisa tu correo");
    assert.deepEqual(received, {
      email: "owner@example.com",
      redirect: site + "/reset-password",
    });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
    await page.goto(site + "/#error=access_denied&error_code=otp_expired");
    await visible("El enlace ha caducado o ya se ha utilizado.");
    await page.goto(site + "/#type=recovery&access_token=test-owner");
    await page.waitForSelector("#repeat");
    assert.equal(page.url(), site + "/reset-password");
    await page.fill("#password", "test-password-123");
    await page.fill("#repeat", "test-password-456");
    await click("Guardar contraseña");
    await visible("Las contraseñas no coinciden.");
    assert.equal(updated, undefined);
    await page.fill("#repeat", "test-password-123");
    await click("Guardar contraseña");
    await visible("Contraseña actualizada");
    assert.equal(updated, "test-password-123");
    await click("Iniciar sesión");
    await page.waitForURL(site + "/login");
    await page.goto(
      site + "/reset-password#type=recovery&access_token=invalid",
    );
    await page.fill("#password", "test-password-456");
    await page.fill("#repeat", "test-password-456");
    await click("Guardar contraseña");
    await visible("Solicitar otro enlace");
    assert.equal(updated, "test-password-123");
    console.log("OK · recuperación con API simulada");
  } finally {
    await browser?.close();
    server.kill();
    mock.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
