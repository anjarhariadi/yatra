import { test } from "node:test";
import assert from "node:assert/strict";

// encryption.ts reads the secret at import time
process.env.ENCRYPTION_SECRET = "test-secret";
const { deriveKey, encrypt, decrypt } = await import("./encryption.ts");

test("encrypt/decrypt round trip", () => {
  const { key } = deriveKey("user-1");
  const cipher = encrypt("1500000.50", key);
  assert.notEqual(cipher, "1500000.50");
  assert.equal(decrypt(cipher, key), "1500000.50");
});

test("decrypt with the wrong key throws instead of returning ''", () => {
  const cipher = encrypt("42", deriveKey("user-1").key);
  assert.throws(() => decrypt(cipher, deriveKey("user-2").key));
});

test("deriveKey is stable per user", () => {
  assert.equal(deriveKey("user-1"), deriveKey("user-1"));
  assert.notDeepEqual(deriveKey("user-1").key, deriveKey("user-2").key);
});

test("empty input stays empty", () => {
  assert.equal(decrypt("", deriveKey("user-1").key), "");
});
