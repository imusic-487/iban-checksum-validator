# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![make.fun rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/imusic-487/iban-checksum-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![make.fun reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/imusic-487/iban-checksum-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

A single-pass bulk IBAN checksum validator for Node.js, entered in the
make.fun bounty above. It reads the one `.in` file in the input directory
(`MAKEFUN_INPUT_DIR`, falling back to `/input`), answers every line with
`CC VALID` or `CC INVALID` (`XX INVALID` when the first two non-space
characters are not both ASCII letters), and writes the matching `.out`
file to the output directory (`MAKEFUN_OUTPUT_DIR`, falling back to
`/output`).

The hot loop walks the input Buffer byte by byte with 256-entry tables
(value for the first four characters; multiplier/addend/validity for the
branchless body accumulation), skips spaces, tracks the country code,
check digits, pattern validity and length, and accumulates the body
mod 97 with reduction deferred until the accumulator passes 9*10^13.
Answers are written as bytes into a preallocated buffer, so
a ~95,000-line test needs no per-line strings, regex or BigInt. `main.ts`
is the entrypoint and imports `main.mjs`, where the program lives.
