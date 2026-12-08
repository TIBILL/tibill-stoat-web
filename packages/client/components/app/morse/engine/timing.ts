// Copie de packages/engine/src/timing.ts du dépôt morse-stoat (c7a8bc4).
// Ne pas modifier ici : changer le moteur, puis relancer
// tools/sync-client-engine.sh dans morse-stoat.

/** Durées en millisecondes de chaque partie du morse. */
export interface Timing {
  dit: number;
  dah: number;
  /** Silence entre deux éléments d'un même caractère. */
  elementGap: number;
  /** Silence entre deux caractères. */
  letterGap: number;
  /** Silence entre deux mots. */
  wordGap: number;
}

export interface TimingOptions {
  /** Vitesse des caractères, en mots par minute (référence PARIS). */
  wpm: number;
  /**
   * Vitesse effective (Farnsworth). Les caractères gardent la vitesse `wpm`,
   * seuls les silences entre caractères et entre mots sont allongés.
   */
  effectiveWpm?: number;
  /** Rapport dah/dit, 3 par défaut. */
  dahRatio?: number;
}

/**
 * Calcule les durées pour une vitesse donnée.
 * L'espacement Farnsworth suit la formule de l'ARRL :
 * délai total ta = (60c - 37,2s) / (s·c) secondes, réparti 3/19 entre
 * caractères et 7/19 entre mots.
 */
export function computeTiming(options: TimingOptions): Timing {
  const { wpm, effectiveWpm, dahRatio = 3 } = options;
  if (!(wpm > 0)) throw new RangeError("wpm doit être positif");
  const dit = 1200 / wpm;
  let letterGap = 3 * dit;
  let wordGap = 7 * dit;
  if (effectiveWpm !== undefined && effectiveWpm < wpm) {
    if (!(effectiveWpm > 0))
      throw new RangeError("effectiveWpm doit être positif");
    const ta = ((60 * wpm - 37.2 * effectiveWpm) / (effectiveWpm * wpm)) * 1000;
    letterGap = (3 * ta) / 19;
    wordGap = (7 * ta) / 19;
  }
  return { dit, dah: dit * dahRatio, elementGap: dit, letterGap, wordGap };
}
