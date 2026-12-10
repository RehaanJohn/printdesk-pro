// node --test edge.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { clientKey, identityHeaders, corsHeaders, allowedOrigins } from "./edge.mjs";

const req = (ip, headers = {}, method = "GET") => ({ socket: { remoteAddress: ip }, headers, method });

test("a direct tailnet peer is its socket address, and can't forge a Tailscale login", () => {
  assert.equal(clientKey(req("100.64.1.2")), "100.64.1.2");
  assert.equal(clientKey(req("100.64.1.2", { "tailscale-user-login": "boss@x.com" })), "100.64.1.2");
  assert.equal(clientKey(req("::ffff:100.64.1.2")), "100.64.1.2");
});

test("via tailscale serve: loopback + Tailscale-User-Login names the user", () => {
  assert.equal(clientKey(req("127.0.0.1", { host: "ws.tail.ts.net", "tailscale-user-login": "Karan@X.com" })), "login:karan@x.com");
});

test("a browser on the workstation itself is local; a loopback request through some other proxy is not", () => {
  assert.equal(clientKey(req("127.0.0.1", { host: "localhost:3000" })), "127.0.0.1");
  assert.equal(clientKey(req("::1", { host: "[::1]:3000" })), "::1");
  assert.equal(clientKey(req("127.0.0.1", { host: "something.trycloudflare.com" })), "proxied-unknown");  // e.g. Funnel/tunnel
});

test("identity headers", () => {
  assert.deepEqual(identityHeaders("login:a@b.c"), { "x-shop-client-login": "a@b.c" });
  assert.deepEqual(identityHeaders("100.1.1.1"), { "x-shop-client-ip": "100.1.1.1" });
});

test("CORS: only the listed origins, exact, with private-network permission on preflight", () => {
  const allowed = ["https://printdesk-pro.vercel.app"];
  assert.equal(corsHeaders(req("100.1.1.1", { origin: "https://evil.example" }), allowed), null);
  assert.equal(corsHeaders(req("100.1.1.1", {}), allowed), null);
  const h = corsHeaders(req("100.1.1.1", { origin: "https://printdesk-pro.vercel.app" }), allowed);
  assert.equal(h["access-control-allow-origin"], "https://printdesk-pro.vercel.app");
  assert.ok(!("access-control-allow-credentials" in h));
  const pre = corsHeaders(req("100.1.1.1", { origin: "https://printdesk-pro.vercel.app", "access-control-request-private-network": "true", "access-control-request-headers": "content-type,apikey" }, "OPTIONS"), allowed);
  assert.equal(pre["access-control-allow-private-network"], "true");
  assert.equal(pre["access-control-allow-headers"], "content-type,apikey");
});

test("allowed origins: default is the Vercel site; env overrides; empty disables", () => {
  assert.deepEqual(allowedOrigins({}), ["https://printdesk-pro.vercel.app"]);
  assert.deepEqual(allowedOrigins({ ALLOWED_ORIGINS: "https://a.app/, https://b.app" }), ["https://a.app", "https://b.app"]);
  assert.deepEqual(allowedOrigins({ ALLOWED_ORIGINS: "" }), []);
});
