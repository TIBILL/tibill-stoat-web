// Copie de packages/engine/src/alphabet.ts du dépôt morse-stoat (c7a8bc4).
// Ne pas modifier ici : changer le moteur, puis relancer
// tools/sync-client-engine.sh dans morse-stoat.

/** Table de l'alphabet morse international, avec les lettres accentuées du français. */
export const MORSE: Readonly<Record<string, string>> = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--..",
  "0": "-----",
  "1": ".----",
  "2": "..---",
  "3": "...--",
  "4": "....-",
  "5": ".....",
  "6": "-....",
  "7": "--...",
  "8": "---..",
  "9": "----.",
  ".": ".-.-.-",
  ",": "--..--",
  "?": "..--..",
  "'": ".----.",
  "!": "-.-.--",
  "/": "-..-.",
  "(": "-.--.",
  ")": "-.--.-",
  "&": ".-...",
  ":": "---...",
  ";": "-.-.-.",
  "=": "-...-",
  "+": ".-.-.",
  "-": "-....-",
  '"': ".-..-.",
  "@": ".--.-.",
  É: "..-..",
  È: ".-..-",
  À: ".--.-",
  Ç: "-.-..",
};

/** Table inverse : code morse vers caractère. */
export const DECODE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MORSE).map(([char, code]) => [code, char]),
);

/**
 * Retourne le code morse d'un caractère, ou undefined s'il n'en a pas.
 * Les accents absents de la table sont retirés (Ê devient E).
 */
export function codeFor(char: string): string | undefined {
  const upper = char.toUpperCase();
  const direct = MORSE[upper];
  if (direct !== undefined) return direct;
  const base = upper.normalize("NFD").replace(/\p{M}/gu, "");
  return MORSE[base];
}
