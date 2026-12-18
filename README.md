# dsh-decompression-shield

Zero-token decompression bomb & amplification DoS auditor for JS/TS and Python: flags unbounded zlib gunzipSync/decompress calls, streaming gunzip/brotli pipelines without byte budgets, zip archive extractors ignoring uncompressed sizes/ratios, HTTP clients with unbounded auto-decompression, and unguarded image pixel flood decoders, plus a bounded stream/buffer guard generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `decompression_shield_scan`: Scan JS/TS and Python files for unbounded zlib decompression, uncapped gunzip/brotli streams, zip bomb extractors, HTTP decompression DoS, and image pixel flood bombs.
- `decompression_shield_generate_stream`: Generate zero-dep bounded Node.js gunzip buffer & Transform stream guards enforcing maxOutputLength and maxRatio from 'maxOutputMb=16 maxRatio=50 maxEntries=256'.

## Develop

```bash
npm run check
```

## License

MIT
