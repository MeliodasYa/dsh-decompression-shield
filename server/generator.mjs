/**
 * Zero-dependency bounded gzip buffer & Transform stream bomb guard generator.
 */
function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "maxOutputMb=16 maxRatio=50 maxEntries=256" } = {}) {
  const kv = parseKv(input);
  const maxOutputMb = Number(kv.maxOutputMb || 16);
  const maxRatio = Number(kv.maxRatio || 50);
  const maxEntries = Number(kv.maxEntries || 256);

  if (!Number.isFinite(maxOutputMb) || maxOutputMb <= 0 || maxOutputMb > 512) return { ok: false, error: "maxOutputMb must be > 0 and <= 512." };
  if (!Number.isFinite(maxRatio) || maxRatio < 2 || maxRatio > 1000) return { ok: false, error: "maxRatio must be between 2 and 1000." };
  if (!Number.isInteger(maxEntries) || maxEntries < 1 || maxEntries > 10000) return { ok: false, error: "maxEntries must be between 1 and 10000." };

  const maxOutputBytes = Math.round(maxOutputMb * 1024 * 1024);
  const code = `import { Transform } from "node:stream";
import zlib from "node:zlib";

export const DECOMPRESS_LIMITS = Object.freeze({
  maxOutputBytes: ${maxOutputBytes},
  maxRatio: ${maxRatio},
  maxEntries: ${maxEntries},
});

export function decompressBufferBounded(compressedBuf, opts = {}) {
  const maxOutputBytes = Number(opts.maxOutputBytes || DECOMPRESS_LIMITS.maxOutputBytes);
  const maxRatio = Number(opts.maxRatio || DECOMPRESS_LIMITS.maxRatio);
  const buf = Buffer.isBuffer(compressedBuf) ? compressedBuf : Buffer.from(compressedBuf);
  if (buf.byteLength === 0) return Buffer.alloc(0);
  const out = zlib.gunzipSync(buf, { maxOutputLength: maxOutputBytes });
  const ratio = out.byteLength / Math.max(1, buf.byteLength);
  if (ratio > maxRatio) {
    throw new RangeError(\`Decompression ratio \${ratio.toFixed(1)}:1 exceeds limit of \${maxRatio}:1.\`);
  }
  return out;
}

export function createBoundedGunzip(opts = {}) {
  const maxOutputBytes = Number(opts.maxOutputBytes || DECOMPRESS_LIMITS.maxOutputBytes);
  let byteCount = 0;
  const gunzip = zlib.createGunzip({ maxOutputLength: maxOutputBytes });
  const meter = new Transform({
    transform(chunk, _enc, cb) {
      byteCount += chunk.byteLength;
      if (byteCount > maxOutputBytes) {
        cb(new RangeError(\`Decompressed stream exceeded \${maxOutputBytes} bytes.\`));
        return;
      }
      cb(null, chunk);
    },
  });
  return { gunzip, meter };
}
`;
  return { ok: true, maxOutputBytes, maxRatio, maxEntries, code };
}
