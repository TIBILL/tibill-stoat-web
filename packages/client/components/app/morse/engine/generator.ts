// Copie de packages/engine/src/generator.ts du dépôt morse-stoat (c7a8bc4).
// Ne pas modifier ici : changer le moteur, puis relancer
// tools/sync-client-engine.sh dans morse-stoat.

import { codeFor } from "./alphabet";
import type { Timing } from "./timing";

export interface MorseElement {
  tone: boolean;
  /** Début de l'élément depuis le début de la séquence, en ms. */
  start: number;
  duration: number;
  /**
   * Position dans le texte d'origine du caractère joué, pour le surlignage.
   * Un silence entre caractères porte le caractère qui précède, un silence
   * entre mots porte l'espace.
   */
  charIndex: number;
}

export interface MorseSequence {
  text: string;
  elements: MorseElement[];
  /** Durée totale en ms. */
  duration: number;
  /** Positions des caractères ignorés parce qu'ils n'ont pas de code morse. */
  skipped: number[];
}

/** Convertit un texte en suite de tonalités et de silences. */
export function textToSequence(text: string, timing: Timing): MorseSequence {
  const elements: MorseElement[] = [];
  const skipped: number[] = [];
  let time = 0;
  let pendingWordGap = -1;
  let hasChar = false;

  const push = (tone: boolean, duration: number, charIndex: number) => {
    elements.push({ tone, start: time, duration, charIndex });
    time += duration;
  };

  const chars = Array.from(text);
  let index = 0;
  for (const char of chars) {
    const position = index;
    index += char.length;
    if (/\s/u.test(char)) {
      if (hasChar && pendingWordGap < 0) pendingWordGap = position;
      continue;
    }
    const code = codeFor(char);
    if (code === undefined) {
      skipped.push(position);
      continue;
    }
    if (hasChar) {
      if (pendingWordGap >= 0) push(false, timing.wordGap, pendingWordGap);
      else
        push(false, timing.letterGap, elements[elements.length - 1]!.charIndex);
    }
    pendingWordGap = -1;
    hasChar = true;
    Array.from(code).forEach((symbol, i) => {
      if (i > 0) push(false, timing.elementGap, position);
      push(true, symbol === "." ? timing.dit : timing.dah, position);
    });
  }
  return { text, elements, duration: time, skipped };
}

/** Retourne l'élément joué au temps donné (ms), ou undefined hors de la séquence. */
export function elementAt(
  sequence: MorseSequence,
  time: number,
): MorseElement | undefined {
  const { elements } = sequence;
  let low = 0;
  let high = elements.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const element = elements[mid]!;
    if (time < element.start) high = mid - 1;
    else if (time >= element.start + element.duration) low = mid + 1;
    else return element;
  }
  return undefined;
}
