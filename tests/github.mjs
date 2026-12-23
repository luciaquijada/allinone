import test from "node:test";
import assert from "node:assert/strict";
import { repository, repoStyle, fetchRepository } from "../app/github.mjs";

test("identifica repositorios sin enviar rutas internas ni parámetros", () => {
  for (const url of [
    "https://github.com/user/repo.git",
    "github.com/user/repo/tree/main?view=1#readme",
    "https://www.github.com/user/repo/",
  ]) {
    assert.equal(repository(url).path, "user/repo");
  }
  for (const url of [
    "github.com/user",
    "https://github.com/topics/react",
    "https://github.com.example.com/a/b",
    "https://github.com/a/invalid%20name",
  ]) {
    assert.equal(repository(url), null);
  }
});

test("la portada es estable y se adapta al nombre", () => {
  const style = (url) => repoStyle(repository(url));
  assert.equal(style("github.com/user/new-api"), "apis");
  assert.equal(
    style("github.com/user/another"),
    style("https://github.com/USER/another/"),
  );
});

test("ajusta los metadatos a los límites y admite descripciones vacías", async (t) => {
  let description = null;
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://api.github.com/repos/user/repo");
    return Response.json({ name: "repo", description });
  });
  const load = () => fetchRepository("user/repo", new AbortController().signal);
  assert.deepEqual(await load(), {
    title: "repo",
    description: "",
    truncated: false,
  });
  description = "a".repeat(158) + "🧑‍💻" + "b".repeat(10);
  const result = await load();
  assert.ok(result.truncated && result.description.length <= 160);
  assert.ok(result.description.isWellFormed());
});
