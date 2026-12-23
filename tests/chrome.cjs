const { chromium } = require("playwright");
const { createServer } = require("node:http");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const origin = "http://127.0.0.1:3088";
const api = "http://127.0.0.1:3089";
const ext = "chrome-extension://hkbjokjammbkjimicihacojkoajiclef";
const folder = fs.mkdtempSync(
  path.join(require("node:os").tmpdir(), "allinone-test-"),
);
fs.cpSync("extension", folder, { recursive: true });
for (const f of ["manifest.json", "worker.js", "popup.html"]) {
  const filename = path.join(folder, f);
  fs.writeFileSync(
    filename,
    fs
      .readFileSync(filename, "utf8")
      .replaceAll("https://allinone-quijadadev.vercel.app", origin),
  );
}
// Simulate the tab data normally granted by clicking the toolbar action.
fs.writeFileSync(
  path.join(folder, "worker.js"),
  fs
    .readFileSync(path.join(folder, "worker.js"), "utf8")
    .replace(
      /await chrome\.tabs\.query\(\{[^}]+\}\)/,
      '[{title:"Example",url:"https://example.com/blog/post?utm_source=chrome"}]',
    ),
);
let row, published;
const id = "10000000-0000-4000-8000-000000000003";
const server = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  const url = new URL(req.url, api);
  res.setHeader("content-type", "application/json");
  const owner = req.headers.authorization === "Bearer test-owner";
  const send = (obj) => res.end(JSON.stringify(obj));
  if (url.pathname === "/auth/v1/user")
    return send({ id: "test", email_confirmed_at: "2026-01-01" });
  if (url.pathname.endsWith("/allinone_owner"))
    return send(owner ? [{ user_id: "test" }] : []);
  if (url.pathname.endsWith("/allinone_links")) {
    if (req.method === "POST") {
      published = JSON.parse(body);
      return send({ id });
    }
    return send([]);
  }
  if (url.pathname.endsWith("/allinone_saves")) {
    if (req.method === "GET") return send(row ? [row] : []);
    if (req.method === "POST") {
      if (row) {
        res.statusCode = 409;
        return send({ code: "23505" });
      }
      row = {
        id,
        folder: "",
        favorite: false,
        tags: "",
        note: "",
        description: "",
        description_en: "",
        ...JSON.parse(body),
      };
    }
    if (
      req.method === "PATCH" &&
      row &&
      (!url.searchParams.has("pending") || row.pending)
    )
      Object.assign(row, JSON.parse(body));
    if (req.method === "DELETE") row = null;
    return send({ id });
  }
  res.writeHead(400).end("{}");
});
async function run() {
  server.listen(3089, "127.0.0.1");
  await once(server, "listening");
  const next = spawn(
    process.execPath,
    [
      require.resolve("next/dist/bin/next"),
      "start",
      "-p",
      "3088",
      "-H",
      "127.0.0.1",
    ],
    {
      env: {
        ...process.env,
        SUPABASE_URL: api,
        SUPABASE_PUBLISHABLE_KEY: "test",
        SITE_URL: origin,
      },
      stdio: "inherit",
    },
  );
  let browser;
  try {
    browser = await chromium.launchPersistentContext("", {
      channel: "chromium",
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
      args: [
        "--disable-extensions-except=" + folder,
        "--load-extension=" + folder,
      ],
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(6000);
    const cookie = async (value) =>
      browser.addCookies([
        {
          name: "allinone-session",
          value,
          url: origin,
          httpOnly: true,
          sameSite: "Strict",
        },
      ]);
    await page.goto(origin + "/library");
    assert.match(page.url(), /login/);
    await cookie("test-member");
    await page.goto(ext + "/popup.html");
    await page.waitForFunction(
      () =>
        document.querySelector("button:not([hidden])") ||
        document.querySelector("#detail")?.textContent.length,
    );
    console.log(await page.locator("body").innerText());
    assert.equal(row?.url, "https://example.com/blog/post");
    await page.getByRole("button").click();
    await page.waitForFunction(() =>
      document.querySelector("h1").textContent.match(/undone|deshecho/i),
    );
    assert.equal(row, null);
    await page.reload();
    await page.waitForSelector("button:visible");
    await page.reload();
    await page.waitForFunction(() =>
      document.querySelector("h1").textContent.match(/Already|Ya está/i),
    );
    await page.goto(origin + "/library");
    await page.getByRole("button", { name: "Editar Example" }).click();
    assert.equal(
      await page.getByText("Revisar para publicar en portada").count(),
      0,
    );
    await page.getByLabel("Nota privada").fill("privada");
    await page.getByPlaceholder("Elige o crea una colección").fill("Lecturas");
    await page.getByText("Guardar cambios", { exact: true }).click();
    await page.waitForSelector("dialog", { state: "hidden" });
    assert.equal(row.note, "privada");
    await page.goto(origin + "/");
    assert.equal(await page.getByText("Añadir enlace").count(), 0);
    await cookie("test-owner");
    await page.goto(origin + "/library");
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 820 });
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
      await page.screenshot({ path: "/tmp/qd-library-" + width + ".png" });
    }
    await page.getByRole("button", { name: /Editar / }).click();
    await page.getByText("Revisar para publicar en portada").click();
    await page.getByRole("button", { name: "Publicar en portada" }).click();
    await page.waitForSelector("dialog", { state: "hidden" });
    assert.deepEqual(Object.keys(published).sort(), [
      "category",
      "description",
      "description_en",
      "title",
      "url",
    ]);
    console.log(
      "OK · Chrome popup, session, undo, duplicate, private notes and editorial review",
    );
  } finally {
    await browser?.close();
    next.kill();
    server.close();
    fs.rmSync(folder, { recursive: true, force: true });
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
