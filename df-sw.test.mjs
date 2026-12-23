import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("./public/df-sw.js", import.meta.url), "utf8");

function worker(fetch, entries = new Map()) {
  const handlers = new Map();
  const cache = {
    match: async (key) => entries.get(key),
    put: async (key, value) => entries.set(key, value),
  };
  vm.runInNewContext(source, {
    self: { location: { origin: "https://printdesk-pro.vercel.app" }, addEventListener: (name, handler) => handlers.set(name, handler) },
    caches: { open: async () => cache },
    fetch, URL, Response, setTimeout: (fn) => setTimeout(fn, 1), clearTimeout,
  });
  return (url) => {
    let response;
    handlers.get("fetch")({
      request: { url, method: "GET", mode: "cors", headers: new Headers() },
      respondWith: (promise) => { response = promise; },
      waitUntil: () => {},
    });
    return response;
  };
}

test("cross-origin workstation reads and previews bypass the worker", () => {
  const request = worker(() => assert.fail("worker must not fetch the private workstation"));
  for (const path of ["db/rest/v1/dreamforge_products", "db/rest/v1/social_posts", "batsy/me", "batsy/part/preview?id=2"]) {
    assert.equal(request(`https://workstation.example.ts.net:8443/api/${path}`), undefined);
  }
});

test("an uncached same-origin read can exceed the offline timeout", async () => {
  const request = worker(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
    return Response.json([{ id: 1 }]);
  });
  const result = await request("https://printdesk-pro.vercel.app/api/db/rest/v1/dreamforge_products");
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), [{ id: 1 }]);
});

test("a genuine HTTP error remains readable on a cold load", async () => {
  const request = worker(async () => Response.json({ message: "Database offline" }, { status: 503 }));
  const result = await request("https://printdesk-pro.vercel.app/api/db/rest/v1/dreamforge_products");
  assert.equal(result.status, 503);
  assert.equal((await result.json()).message, "Database offline");
});

test("the same-origin offline cache still responds when the network is slow", async () => {
  const url = "https://printdesk-pro.vercel.app/api/db/rest/v1/dreamforge_products";
  const request = worker(() => new Promise(() => {}), new Map([[url, Response.json([{ id: 2 }])]]));
  const result = await request(url);
  assert.deepEqual(await result.json(), [{ id: 2 }]);
});
