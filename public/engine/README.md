# Stockfish engine (vendored)

- Files: `stockfish-19-lite-single.js` and `stockfish-19-lite-single.wasm`
- Source: npm package `stockfish@19.0.1` (Stockfish.js by Nathan Rugg, https://github.com/nmrugg/stockfish.js),
  tarball verified against the registry integrity hash
  `sha512-bTwsO4e9HAwPBKls1+szcfibmaWRNzTF20rQE/XPdB3LOSoT6XTZDr1zYwriwSRRFT5MkvqrglPmJrKEVXGnyQ==`.
- Only the lite single-threaded build is copied (≈1.9 MB). It needs no cross-origin-isolation headers.
- Licence: GNU GPL v3 (`COPYING.txt`). Engine source: https://github.com/official-stockfish/Stockfish
  and https://github.com/nmrugg/stockfish.js. Confirm licence fit for client deliverables with IT/legal.
- sha256:
  ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a  public/engine/stockfish-19-lite-single.js
  ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de  public/engine/stockfish-19-lite-single.wasm
