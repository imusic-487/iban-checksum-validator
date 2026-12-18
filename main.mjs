import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inName = '';
for (const name of readdirSync(inDir)) {
  if (name.endsWith('.in')) { inName = name; break; }
}
const data = readFileSync(inDir + '/' + inName);
const outName = inName.slice(0, -3) + '.out';

// Byte -> value: digit 0..9, letter (either case) 10..35, anything else 255.
const VAL = new Uint8Array(256).fill(255);
for (let i = 0; i < 10; i++) VAL[48 + i] = i;
for (let i = 0; i < 26; i++) { VAL[65 + i] = 10 + i; VAL[97 + i] = 10 + i; }

// Body bytes accumulate branchlessly: acc = acc * MUL[b] + ADD[b], with
// GOOD[b] clearing the pattern flag. A digit appends one decimal digit
// (x10), a letter two (x100), and anything else leaves acc untouched
// (x1 + 0) while marking the line invalid.
const MUL = new Uint8Array(256).fill(1);
const ADD = new Uint8Array(256);
const GOOD = new Uint8Array(256);
for (let i = 0; i < 10; i++) { MUL[48 + i] = 10; ADD[48 + i] = i; GOOD[48 + i] = 1; }
for (let i = 0; i < 26; i++) {
  MUL[65 + i] = 100; ADD[65 + i] = 10 + i; GOOD[65 + i] = 1;
  MUL[97 + i] = 100; ADD[97 + i] = 10 + i; GOOD[97 + i] = 1;
}

// Answers are written as bytes: "CC VALID\n" is 9 bytes, "CC INVALID\n" 11.
// The input length is a generous first guess; the buffer doubles if a test
// of mostly empty lines ever outgrows it.
let out = Buffer.allocUnsafe(data.length > 1024 ? data.length : 1024);
let outCap = out.length;   // cached so flush() need not read out.length
let outPos = 0;

// Per-line state, reset at every LF. A letter's upper-case byte is its
// value + 55, so the first two values double as the country code; a value
// outside 10..35 there means the answer's code is XX.
let n = 0;          // non-space characters seen on this line
let v0 = 255;       // value of first character (10..35 if a letter)
let v1 = 255;       // value of second character
let check = 0;      // the two check digits as a number 0..99
let pattern = 1;    // positions 2,3 digits and 4+ alphanumeric so far
let acc = 0;        // body (position >= 4) value, reduced mod 97 only
                    // when it grows large (see the loop)

function flush() {
  if (outPos + 11 > outCap) {
    const bigger = Buffer.allocUnsafe(outCap * 2);
    out.copy(bigger);
    out = bigger;
    outCap = bigger.length;
  }
  if (v0 < 10 || v0 > 35 || v1 < 10 || v1 > 35) {
    // "XX INVALID\n"
    out[outPos] = 88; out[outPos + 1] = 88; out[outPos + 2] = 32;
    out[outPos + 3] = 73; out[outPos + 4] = 78; out[outPos + 5] = 86;
    out[outPos + 6] = 65; out[outPos + 7] = 76; out[outPos + 8] = 73;
    out[outPos + 9] = 68; out[outPos + 10] = 10;
    outPos += 11;
  } else {
    out[outPos] = v0 + 55; out[outPos + 1] = v1 + 55; out[outPos + 2] = 32;
    // The checksum is only worth computing when pattern and length pass:
    // body digits are followed by the six digits of the first four chars,
    // and 10^6 mod 97 = 27.
    if (pattern && n >= 15 && n <= 34 &&
        ((acc % 97) * 27 + (v0 * 100 + v1) * 100 + check) % 97 === 1) {
      // "VALID\n"
      out[outPos + 3] = 86; out[outPos + 4] = 65; out[outPos + 5] = 76;
      out[outPos + 6] = 73; out[outPos + 7] = 68; out[outPos + 8] = 10;
      outPos += 9;
    } else {
      // "INVALID\n"
      out[outPos + 3] = 73; out[outPos + 4] = 78; out[outPos + 5] = 86;
      out[outPos + 6] = 65; out[outPos + 7] = 76; out[outPos + 8] = 73;
      out[outPos + 9] = 68; out[outPos + 10] = 10;
      outPos += 11;
    }
  }
  n = 0; v0 = 255; v1 = 255; check = 0; pattern = 1; acc = 0;
}

const len = data.length;
for (let i = 0; i < len; i++) {
  const b = data[i];
  if (b === 32) continue;                // spaces are removed
  if (b === 10) { flush(); continue; }   // LF ends the line

  if (n >= 4) {
    // Body character: append its one or two decimal digits to acc.
    // Reduction is deferred until acc passes 9*10^13: the next append
    // reaches at most 9*10^15 + 35, still an exact integer in a double
    // (2^53 is about 9.007*10^15), so a line needs only a reduction or
    // two instead of one per character.
    acc = acc * MUL[b] + ADD[b];
    pattern &= GOOD[b];
    if (acc > 90000000000000) acc %= 97;
    n++;
  } else if (n === 0) {
    v0 = VAL[b]; n = 1;
  } else if (n === 1) {
    v1 = VAL[b]; n = 2;
  } else if (n === 2) {
    const val = VAL[b];
    if (val < 10) check = val * 10; else pattern = 0;
    n = 3;
  } else {
    const val = VAL[b];
    if (val < 10) check += val; else pattern = 0;
    n = 4;
  }
}
// A final line without its LF still gets an answer; empty input gets none.
if (len > 0 && data[len - 1] !== 10) flush();

const outPath = outDir + '/' + outName;
const result = out.subarray(0, outPos);
try {
  writeFileSync(outPath, result);
} catch {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, result);
}
