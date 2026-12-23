import test from "node:test";
import assert from "node:assert/strict";
import { privateUrl } from "../extension/links.mjs";
test("Capture filters sensitive links and preserves article identifiers", () => {
  for (const url of [
    "chrome://settings",
    "https://user:pass@example.com/",
    "https://127.0.0.1/",
    "https://app.internal/",
    "https://example.com/?token=test",
    "https://example.com/#access_token=x",
    "https://example.com/?X-Amz-Signature=x",
  ])
    assert.equal(privateUrl(url), null);
  assert.equal(
    privateUrl("https://example.com/read?id=3&utm_campaign=x#section"),
    "https://example.com/read?id=3#section",
  );
  assert.equal(
    privateUrl("https://github.com/Test/APP.git/"),
    "https://github.com/test/app",
  );
  assert.equal(
    privateUrl("https://github.com/Test/APP/issues/1"),
    "https://github.com/Test/APP/issues/1",
  );
});
