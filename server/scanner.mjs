/**
 * Decompression bomb, zip-ratio & pixel-flood static scanner (zero deps).
 */
import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/archive.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  const win = (a, b) => lines.slice(Math.max(0, a), Math.min(lines.length, b + 1)).join("\n");
  const callSlice = (lineIdx, startCol, maxLines = 6) => {
    let depth = 0; let started = false; let out = "";
    const endLine = Math.min(lines.length, lineIdx + maxLines);
    for (let r = lineIdx; r < endLine; r += 1) {
      const chunk = r === lineIdx ? lines[r].slice(startCol) : "\n" + lines[r];
      for (let c = 0; c < chunk.length; c += 1) {
        const ch = chunk[c]; out += ch;
        if (ch === "(") { depth += 1; started = true; }
        else if (ch === ")") { depth -= 1; if (started && depth <= 0) return out; }
      }
    }
    return out;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    // 1. ZLIB_SYNC_UNBOUNDED_DECOMPRESS
    const syncM = /(?:zlib\.)?(?:gunzipSync|inflateSync|brotliDecompressSync|unzipSync|zlib\.decompress)\s*\(/.exec(code);
    if (syncM) {
      const slice = callSlice(i, syncM.index, 4);
      if (!/\b(?:maxOutputLength|max_length)\b/.test(slice)) {
        push("ZLIB_SYNC_UNBOUNDED_DECOMPRESS", "CRITICAL", i, syncM.index,
          "Synchronous decompression runs without `maxOutputLength`, allowing a tiny gzip bomb to exhaust the entire Node/Python heap.",
          "Pass `{ maxOutputLength }` or decompress via `decompressBufferBounded()`.");
      }
    }

    // 2. STREAM_DECOMPRESS_WITHOUT_BYTE_BUDGET
    const strmM = /(?:zlib\.)?(?:createGunzip|createInflate|createBrotliDecompress|createUnzip)\s*\(/.exec(code);
    if (strmM) {
      const w = win(i - 2, i + 10);
      if (!/\b(?:maxOutputLength|maxOutputBytes|byteCount|totalBytes|createBoundedGunzip)\b/.test(w)) {
        push("STREAM_DECOMPRESS_WITHOUT_BYTE_BUDGET", "HIGH", i, strmM.index,
          "Streaming zlib decompressor lacks an incremental byte-budget cutoff and ratio check.",
          "Wrap with a Transform counter (`createBoundedGunzip`) that destroys the stream past `maxOutputBytes`.");
      }
    }

    // 3. ZIP_ARCHIVE_UNCHECKED_UNCOMPRESSED_RATIO
    const zipM = /\.extractAllTo\s*\(|\bextractall\s*\(|\bextract_all\s*\(|\bopenZip\b|\byauzl\.open\s*\(/.exec(code);
    if (zipM) {
      const w = win(i - 6, i + 10);
      if (!/\b(?:uncompressedSize|file_size|maxRatio|MAX_ENTRIES|uncompressed_size)\b/.test(w)) {
        push("ZIP_ARCHIVE_UNCHECKED_UNCOMPRESSED_RATIO", "CRITICAL", i, zipM.index,
          "Archive extraction unpacks entries without bounding total uncompressed bytes, entry count, or compression ratio.",
          "Inspect headers and cumulative extracted bytes before decompressing archive entries.");
      }
    }

    // 4. HTTP_CLIENT_AUTO_DECOMPRESS_UNBOUNDED
    const axM = /\b(?:axios|got|urllib|requests)\.(?:get|post|request)\s*\(|\baxios\s*\(/.exec(code);
    if (axM) {
      const w = callSlice(i, axM.index, 6);
      if (/\bdecompress\s*:\s*true\b/.test(w) && !/\b(?:maxContentLength|maxBodyLength)\b/.test(w)) {
        push("HTTP_CLIENT_AUTO_DECOMPRESS_UNBOUNDED", "HIGH", i, axM.index,
          "HTTP client enables automatic compressed response expansion without `maxContentLength` / `maxBodyLength` caps.",
          "Enforce `maxContentLength` and `maxBodyLength` on outbound requests to untrusted URLs.");
      }
    }

    // 5. IMAGE_PIXEL_FLOOD_DECODE_BOMB
    const imgM = /Image\.MAX_IMAGE_PIXELS\s*=\s*None|\bsharp\s*\(/.exec(code);
    if (imgM) {
      const isSharp = /\bsharp\s*\(/.test(imgM[0]);
      if (!isSharp || !/\blimitInputPixels\b/.test(callSlice(i, imgM.index, 5))) {
        push("IMAGE_PIXEL_FLOOD_DECODE_BOMB", "HIGH", i, imgM.index,
          "Image decoder disables or omits input pixel limits, leaving the worker vulnerable to 100k x 100k pixel-flood OOMs.",
          "Configure an explicit `limitInputPixels` cap in `sharp()` and keep `Image.MAX_IMAGE_PIXELS` bounded.");
      }
    }
  }

  return findings;
}
