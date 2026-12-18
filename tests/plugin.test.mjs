import assert from "node:assert/strict";
import test from "node:test";
import zlib from "node:zlib";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches unbounded zlib, stream bomb, zip extract, HTTP auto-decompress & pixel flood", () => {
  const dirty = `
export function unpack(buf, stream, zip) {
  const a = zlib.gunzipSync(buf);
  const b = stream.pipe(zlib.createGunzip());
  zip.extractAllTo("/tmp/out");
  axios.get("https://cdn.example.com/data", { decompress: true });
  return sharp(buf).resize(100, 100);
}
`;
  const rules = new Set(scanText(dirty, "src/unpack.ts").map((f) => f.ruleId));
  for (const r of [
    "ZLIB_SYNC_UNBOUNDED_DECOMPRESS",
    "STREAM_DECOMPRESS_WITHOUT_BYTE_BUDGET",
    "ZIP_ARCHIVE_UNCHECKED_UNCOMPRESSED_RATIO",
    "HTTP_CLIENT_AUTO_DECOMPRESS_UNBOUNDED",
    "IMAGE_PIXEL_FLOOD_DECODE_BOMB",
  ]) {
    assert.ok(rules.has(r), r);
  }
});

test("Bounded gunzip rejects high-ratio & oversize payloads and passes self-audit", async () => {
  assert.equal(generate({ input: "maxOutputMb=0" }).ok, false);
  const res = generate({ input: "maxOutputMb=16 maxRatio=50 maxEntries=256" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.code, "bounded-gunzip.mjs").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.code));
  const smallZip = zlib.gzipSync(Buffer.from("hello-dsh-world"));
  assert.equal(mod.decompressBufferBounded(smallZip).toString("utf8"), "hello-dsh-world");

  const bomb = zlib.gzipSync(Buffer.alloc(200_000, 65));
  assert.throws(() => mod.decompressBufferBounded(bomb, { maxOutputBytes: 100_000, maxRatio: 200 }));
  assert.throws(() => mod.decompressBufferBounded(bomb, { maxOutputBytes: 1_000_000, maxRatio: 10 }));
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-decompression-shield/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-decompression-shield/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
