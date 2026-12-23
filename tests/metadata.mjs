import test from "node:test";
import assert from "node:assert/strict";
import {
  extractMetadata,
  resolveTarget,
  publicAddress,
} from "../app/api/metadata/website.mjs";

test("Prioriza Open Graph y decodifica el HTML", () => {
  assert.deepEqual(
    extractMetadata(
      '<title>Sitio</title><meta content="Uno &amp; dos" property="og:title"><meta name="description" content="   Tres    cuatro   ">',
    ),
    { title: "Uno & dos", description: "Tres cuatro", truncated: false },
  );
});
test("Usa el contenido de la página cuando faltan las etiquetas", () => {
  const description =
    "Un párrafo de prueba con información útil para elegir el enlace.";
  const data = extractMetadata(
    "<svg><title>Icono</title></svg><h1>Título <em>real</em></h1><p>" +
      description +
      "</p>",
  );
  assert.equal(data.description, description);
  assert.equal(data.title, "Título real");
  assert.equal(
    extractMetadata("<title>" + "a".repeat(100) + "</title>").title.length,
    80,
  );
});
test("Limita la vista previa a páginas públicas", async () => {
  for (const address of [
    "127.0.0.1",
    "10.1.1.1",
    "::1",
    "169.254.169.254",
    "::ffff:127.0.0.1",
    "fe80::1",
  ])
    assert.equal(publicAddress(address), false);
  const mixed = async () => [
    { address: "8.8.8.8", family: 4 },
    { address: "192.168.1.1", family: 4 },
  ];
  await assert.rejects(resolveTarget(new URL("https://example.com/"), mixed));
});

import { suggestCategory } from "../app/classify.mjs";
test("Sugiere las seis categorías y da prioridad a repositorios y artículos", () => {
  for (const [url, desc, expected] of [
    ["github.com/example/design-ai", "UI", "Repositorios"],
    ["openai.com/blog/example", "AI", "Lecturas"],
    ["www.figma.com", "Tool", "Diseño"],
    ["example.com", "Una herramienta de inteligencia artificial", "IA"],
    ["nextjs.org", "The React framework for the web", "Herramientas"],
    ["example.org", "Bienvenida", "Webs"],
  ])
    assert.equal(suggestCategory("https://" + url, "", desc), expected);
});
