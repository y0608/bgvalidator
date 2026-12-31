# BG Валидатор (ЕГН, ЛНЧ, ЕИК, IBAN)

Zero-backend validator, decoder, and synthetic test-data generator for Bulgarian identifiers. Everything runs locally in the browser — no data ever leaves the visitor's machine.

## Features

- **ЕГН**: checksum validation, birth date, age, gender, and region code decoding (all 28 regions).
- **ЛНЧ**: checksum validation (weights `21, 19, 17, 13, 11, 9, 7, 3, 1`).
- **ЕИК / БУЛСТАТ**: two-pass checksum validation for both 9-digit and 13-digit (branch) numbers.
- **BG IBAN**: format check, ISO 13616 MOD-97 verification, bank lookup by BIC code, and spacing formatter.
- **Test data generator**: creates valid synthetic identifiers for QA/development with copy, JSON, and CSV export.

## Run locally

```sh
python3 -m http.server -d .   # http://localhost:8000
node --test                   # run unit tests (Node 22+)
```

## License

Copyright 2026 Yoan Ivanov (https://yivanov.com). Open source under GNU AGPL 3.0.
