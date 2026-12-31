// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  detectAndValidate, generateEGN, generateEIK, generateIBAN, generateLNCH,
  validateEGN, validateEIK, validateIBAN, validateLNCH,
} from "../js/validators.js";

test("validates known EGN and decodes birth date, gender and region", () => {
  const res = validateEGN("7523169263", new Date("2026-12-31T00:00:00Z"));
  assert.equal(res.valid, true);
  assert.equal(res.details.birthDate, "16.03.1875");
  assert.equal(res.details.gender, "Мъж");
  assert.equal(res.details.region, "Друг / Неизвестен");

  const bad = validateEGN("7523169264");
  assert.equal(bad.valid, false);
  assert.match(bad.error, /контролна цифра/);

  const badDate = validateEGN("9902310010");
  assert.equal(badDate.valid, false);
  assert.match(badDate.error, /Несъществуваща дата/);
});

test("generated EGN values always validate with requested options", () => {
  for (let i = 0; i < 40; i++) {
    const egn = generateEGN({ gender: "female", yearMin: 2000, yearMax: 2005, regionIndex: 20 });
    const res = validateEGN(egn);
    assert.equal(res.valid, true, egn);
    assert.equal(res.details.gender, "Жена");
    assert.equal(res.details.region, "София – град");
    assert.ok(res.details.birthDate.endsWith("2000") || Number(res.details.birthDate.slice(-4)) <= 2005);
  }
});

test("validates and generates LNCH", () => {
  for (let i = 0; i < 20; i++) {
    const lnch = generateLNCH();
    assert.equal(validateLNCH(lnch).valid, true, lnch);
  }
  assert.equal(validateLNCH("1234567890").valid, false);
});

test("validates and generates 9- and 13-digit EIK", () => {
  assert.equal(validateEIK("121396123").valid, true);
  assert.equal(validateEIK("121396124").valid, false);
  for (let i = 0; i < 20; i++) {
    assert.equal(validateEIK(generateEIK(9)).valid, true);
    assert.equal(validateEIK(generateEIK(13)).valid, true);
  }
});

test("validates and generates Bulgarian IBANs", () => {
  const bnb = validateIBAN("BG80 BNBG 9661 1020 3456 78");
  assert.equal(bnb.valid, true);
  assert.equal(bnb.details.bankCode, "BNBG");
  assert.equal(validateIBAN("BG81 BNBG 9661 1020 3456 78").valid, false);

  for (let i = 0; i < 20; i++) {
    const iban = generateIBAN("STSA");
    const res = validateIBAN(iban);
    assert.equal(res.valid, true, iban);
    assert.equal(res.details.bankCode, "STSA");
  }
});

test("auto-detects identifier type", () => {
  assert.equal(detectAndValidate("BG80BNBG96611020345678")[0].type, "IBAN");
  assert.equal(detectAndValidate("121396123")[0].type, "EIK");
  assert.equal(detectAndValidate("7523169263")[0].type, "EGN");
});
