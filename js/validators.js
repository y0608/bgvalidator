// Pure validation, decoding and synthetic test-data generation for Bulgarian identifiers.
// No DOM, runs identically in browsers and Node tests.

export const EGN_REGIONS = [
  [0, 43, "Благоевград"],
  [44, 93, "Бургас"],
  [94, 139, "Варна"],
  [140, 169, "Велико Търново"],
  [170, 183, "Видин"],
  [184, 217, "Враца"],
  [218, 233, "Габрово"],
  [234, 281, "Кърджали"],
  [282, 301, "Кюстендил"],
  [302, 319, "Ловеч"],
  [320, 341, "Монтана"],
  [342, 377, "Пазарджик"],
  [378, 395, "Перник"],
  [396, 435, "Плевен"],
  [436, 501, "Пловдив"],
  [502, 527, "Разград"],
  [528, 555, "Русе"],
  [556, 575, "Силистра"],
  [576, 601, "Сливен"],
  [602, 623, "Смолян"],
  [624, 721, "София – град"],
  [722, 751, "София – област"],
  [752, 789, "Стара Загора"],
  [790, 821, "Добрич"],
  [822, 843, "Търговище"],
  [844, 871, "Хасково"],
  [872, 903, "Шумен"],
  [904, 925, "Ямбол"],
  [926, 999, "Друг / Неизвестен"],
];

export const BG_BANKS = {
  BGUS: "БАКБ",
  BNBG: "Българска народна банка (БНБ)",
  BPBI: "Пощенска банка (Юробанк България)",
  BUIN: "Алианц Банк България",
  CECB: "Централна кооперативна банка (ЦКБ)",
  CREX: "Токуда Банк",
  DEMI: "Търговска банка Д",
  FINV: "Първа инвестиционна банка (ПИБ)",
  INTF: "Интернешънъл Асет Банк",
  IORT: "Инвестбанк",
  NASB: "Българска банка за развитие (ББР)",
  PRCB: "ПроКредит Банк",
  STSA: "Банка ДСК",
  TBID: "tbi bank",
  TEXI: "Тексим Банк",
  TTBB: "Общинска банка",
  UBBS: "Обединена българска банка (ОББ)",
  UNCR: "УниКредит Булбанк",
};

const EGN_WEIGHTS = [2, 4, 8, 5, 10, 9, 7, 3, 6];
const LNCH_WEIGHTS = [21, 19, 17, 13, 11, 9, 7, 3, 1];
const EIK_W1 = [1, 2, 3, 4, 5, 6, 7, 8];
const EIK_W2 = [3, 4, 5, 6, 7, 8, 9, 10];
const EIK13_W1 = [2, 7, 3, 5];
const EIK13_W2 = [4, 9, 5, 7];

const digitsOf = (s) => [...s].map(Number);
const normalize = (raw) => String(raw ?? "").replace(/[\s\-_]+/g, "").toUpperCase();
const weightedSum = (digits, weights) => weights.reduce((acc, w, i) => acc + digits[i] * w, 0);

function isValidDate(year, month, day) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

export function egnRegion(code) {
  const found = EGN_REGIONS.find(([min, max]) => code >= min && code <= max);
  return found ? found[2] : "Неизвестен";
}

export function egnCheckDigit(first9) {
  const sum = weightedSum(digitsOf(first9), EGN_WEIGHTS);
  const rem = sum % 11;
  return rem === 10 ? 0 : rem;
}

export function validateEGN(raw, now = new Date()) {
  const value = normalize(raw);
  if (!/^\d{10}$/.test(value)) {
    return { type: "EGN", value, valid: false, error: "ЕГН трябва да съдържа точно 10 цифри." };
  }

  let year = Number(value.slice(0, 2));
  let month = Number(value.slice(2, 4));
  const day = Number(value.slice(4, 6));

  if (month >= 41 && month <= 52) {
    year += 2000;
    month -= 40;
  } else if (month >= 21 && month <= 32) {
    year += 1800;
    month -= 20;
  } else if (month >= 1 && month <= 12) {
    year += 1900;
  } else {
    return { type: "EGN", value, valid: false, error: `Невалиден месец в ЕГН (${value.slice(2, 4)}).` };
  }

  if (!isValidDate(year, month, day)) {
    return { type: "EGN", value, valid: false, error: `Несъществуваща дата: ${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}.${year}.` };
  }

  const expected = egnCheckDigit(value.slice(0, 9));
  const actual = Number(value[9]);
  const regionCode = Number(value.slice(6, 9));
  const genderDigit = Number(value[8]);
  const birthDate = `${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}.${year}`;

  let age = now.getUTCFullYear() - year;
  const beforeBirthday = now.getUTCMonth() + 1 < month || (now.getUTCMonth() + 1 === month && now.getUTCDate() < day);
  if (beforeBirthday) age -= 1;

  const details = {
    birthDate,
    age: age >= 0 ? age : null,
    gender: genderDigit % 2 === 0 ? "Мъж" : "Жена",
    region: egnRegion(regionCode),
    regionCode: value.slice(6, 9),
    checkDigitExpected: expected,
    checkDigitActual: actual,
  };

  if (expected !== actual) {
    return {
      type: "EGN",
      value,
      valid: false,
      error: `Грешна контролна цифра: очаква се ${expected}, въведена е ${actual}.`,
      details,
    };
  }
  return { type: "EGN", value, valid: true, details };
}

export function lnchCheckDigit(first9) {
  return weightedSum(digitsOf(first9), LNCH_WEIGHTS) % 10;
}

export function validateLNCH(raw) {
  const value = normalize(raw);
  if (!/^\d{10}$/.test(value)) {
    return { type: "LNCH", value, valid: false, error: "ЛНЧ трябва да съдържа точно 10 цифри." };
  }
  const expected = lnchCheckDigit(value.slice(0, 9));
  const actual = Number(value[9]);
  const details = { checkDigitExpected: expected, checkDigitActual: actual };
  if (expected !== actual) {
    return {
      type: "LNCH",
      value,
      valid: false,
      error: `Грешна контролна цифра: очаква се ${expected}, въведена е ${actual}.`,
      details,
    };
  }
  return { type: "LNCH", value, valid: true, details };
}

export function eik9CheckDigit(first8) {
  const d = digitsOf(first8);
  let rem = weightedSum(d, EIK_W1) % 11;
  if (rem === 10) rem = weightedSum(d, EIK_W2) % 11;
  return rem === 10 ? 0 : rem;
}

export function eik13CheckDigit(first12) {
  const tail = digitsOf(first12.slice(8, 12));
  let rem = weightedSum(tail, EIK13_W1) % 11;
  if (rem === 10) rem = weightedSum(tail, EIK13_W2) % 11;
  return rem === 10 ? 0 : rem;
}

export function validateEIK(raw) {
  const value = normalize(raw);
  if (!/^\d{9}$|^\d{13}$/.test(value)) {
    return { type: "EIK", value, valid: false, error: "ЕИК/БУЛСТАТ трябва да съдържа 9 или 13 цифри." };
  }
  const expected9 = eik9CheckDigit(value.slice(0, 8));
  const actual9 = Number(value[8]);
  if (expected9 !== actual9) {
    return {
      type: "EIK",
      value,
      valid: false,
      error: `Грешна контролна цифра (9-та позиция): очаква се ${expected9}, въведена е ${actual9}.`,
      details: { length: value.length, checkDigitExpected: expected9, checkDigitActual: actual9 },
    };
  }
  if (value.length === 13) {
    const expected13 = eik13CheckDigit(value.slice(0, 12));
    const actual13 = Number(value[12]);
    if (expected13 !== actual13) {
      return {
        type: "EIK",
        value,
        valid: false,
        error: `Грешна контролна цифра за клон (13-та позиция): очаква се ${expected13}, въведена е ${actual13}.`,
        details: { length: 13, baseEik: value.slice(0, 9), branch: value.slice(9, 13), checkDigitExpected: expected13, checkDigitActual: actual13 },
      };
    }
    return {
      type: "EIK",
      value,
      valid: true,
      details: { length: 13, baseEik: value.slice(0, 9), branch: value.slice(9, 13), checkDigitExpected: expected13, checkDigitActual: actual13 },
    };
  }
  return { type: "EIK", value, valid: true, details: { length: 9, checkDigitExpected: expected9, checkDigitActual: actual9 } };
}

export function mod97(iban) {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const expanded = ch >= "A" && ch <= "Z" ? String(ch.charCodeAt(0) - 55) : ch;
    for (const digit of expanded) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder;
}

export function formatIBAN(raw) {
  return normalize(raw).replace(/(.{4})(?=.)/g, "$1 ");
}

export function validateIBAN(raw) {
  const value = normalize(raw);
  if (!/^BG\d{2}[A-Z]{4}\d{6}[A-Z0-9]{8}$/.test(value)) {
    return {
      type: "IBAN",
      value,
      valid: false,
      error: "Българският IBAN има 22 знака: BG + 2 цифри + 4 букви (банка) + 6 цифри + 8 букви/цифри.",
    };
  }
  const bankCode = value.slice(4, 8);
  const rem = mod97(value);
  const details = {
    formatted: formatIBAN(value),
    checkDigits: value.slice(2, 4),
    bankCode,
    bankName: BG_BANKS[bankCode] ?? "Непозната или друга банка",
    branchCode: value.slice(8, 12),
    accountType: value.slice(12, 14),
    mod97: rem,
  };
  if (rem !== 1) {
    return {
      type: "IBAN",
      value,
      valid: false,
      error: `Невалидна MOD-97 контролна сума (остатък ${rem}, очаква се 1).`,
      details,
    };
  }
  return { type: "IBAN", value, valid: true, details };
}

export function detectAndValidate(raw, now = new Date()) {
  const value = normalize(raw);
  if (!value) return [];
  if (value.startsWith("BG") || /^[A-Z]{2}\d/.test(value)) {
    return [validateIBAN(value)];
  }
  if (/^\d{9}$|^\d{13}$/.test(value)) {
    return [validateEIK(value)];
  }
  if (/^\d{10}$/.test(value)) {
    const egn = validateEGN(value, now);
    const lnch = validateLNCH(value);
    if (egn.valid && !lnch.valid) return [egn];
    if (lnch.valid && !egn.valid) return [lnch];
    return [egn, lnch];
  }
  return [{ type: "UNKNOWN", value, valid: false, error: "Неразпознат формат. Очаква се ЕГН (10), ЛНЧ (10), ЕИК (9/13) или BG IBAN (22)." }];
}

// ---------- Synthetic test data generators ----------

const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

export function generateEGN({ gender = "any", yearMin = 1960, yearMax = 2006, regionIndex = -1 } = {}) {
  const year = randInt(yearMin, yearMax);
  const month = randInt(1, 12);
  const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = randInt(1, maxDay);

  let encodedMonth = month;
  if (year >= 2000) encodedMonth += 40;
  else if (year < 1900) encodedMonth += 20;

  const region = regionIndex >= 0 && EGN_REGIONS[regionIndex] ? EGN_REGIONS[regionIndex] : EGN_REGIONS[randInt(0, EGN_REGIONS.length - 2)];
  let seq = randInt(region[0], region[1]);
  if (gender === "male" && seq % 2 !== 0) seq = seq < region[1] ? seq + 1 : seq - 1;
  if (gender === "female" && seq % 2 === 0) seq = seq < region[1] ? seq + 1 : seq - 1;

  const first9 = `${String(year % 100).padStart(2, "0")}${String(encodedMonth).padStart(2, "0")}${String(day).padStart(2, "0")}${String(seq).padStart(3, "0")}`;
  return `${first9}${egnCheckDigit(first9)}`;
}

export function generateLNCH() {
  const first9 = String(randInt(100000000, 999999999));
  return `${first9}${lnchCheckDigit(first9)}`;
}

export function generateEIK(length = 9) {
  const first8 = String(randInt(10000000, 29999999));
  const eik9 = `${first8}${eik9CheckDigit(first8)}`;
  if (length !== 13) return eik9;
  const branch = String(randInt(0, 999)).padStart(3, "0");
  const first12 = `${eik9}${branch}`;
  return `${first12}${eik13CheckDigit(first12)}`;
}

export function generateIBAN(bankCode = "") {
  const codes = Object.keys(BG_BANKS);
  const bank = BG_BANKS[bankCode] ? bankCode : codes[randInt(0, codes.length - 1)];
  const branch = String(randInt(1, 9999)).padStart(4, "0");
  const type = "10";
  const account = String(randInt(10000000, 99999999));
  const bban = `${bank}${branch}${type}${account}`;
  const rem = mod97(`BG00${bban}`);
  const check = String(98 - rem).padStart(2, "0");
  return `BG${check}${bban}`;
}
