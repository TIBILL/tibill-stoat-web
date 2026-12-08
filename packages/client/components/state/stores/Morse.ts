import { State } from "..";

import { AbstractStore } from ".";

/**
 * Bounds of each morse replay setting
 */
export const MORSE_LIMITS = {
  wpm: { min: 5, max: 50 },
  effectiveWpm: { min: 2, max: 50 },
  frequency: { min: 300, max: 1200 },
  volume: { min: 0, max: 1 },
} as const;

export interface TypeMorse {
  /**
   * Character speed, in words per minute
   */
  wpm: number;

  /**
   * Effective speed (Farnsworth), in words per minute.
   * Equal to or above wpm to disable Farnsworth spacing.
   */
  effectiveWpm: number;

  /**
   * Tone frequency, in Hz
   */
  frequency: number;

  /**
   * Volume, between 0 and 1
   */
  volume: number;
}

/**
 * Clamp a value to the bounds of a setting
 * @param key Setting
 * @param value Value
 * @returns Clamped value
 */
function clamp(key: keyof typeof MORSE_LIMITS, value: number) {
  const { min, max } = MORSE_LIMITS[key];
  return Math.min(max, Math.max(min, value));
}

/**
 * Personal settings for morse replay
 */
export class Morse extends AbstractStore<"morse", TypeMorse> {
  /**
   * Construct store
   * @param state State
   */
  constructor(state: State) {
    super(state, "morse");
  }

  /**
   * Hydrate external context
   */
  hydrate(): void {
    /** nothing needs to be done */
  }

  /**
   * Generate default values
   */
  default(): TypeMorse {
    return {
      wpm: 20,
      effectiveWpm: 10,
      frequency: 600,
      volume: 0.5,
    };
  }

  /**
   * Validate the given data to see if it is compliant and return a compliant object
   */
  clean(input: Partial<TypeMorse>): TypeMorse {
    const data = this.default();

    for (const key of Object.keys(MORSE_LIMITS) as (keyof TypeMorse)[]) {
      const value = input[key];
      if (typeof value === "number" && Number.isFinite(value)) {
        data[key] = clamp(key, value);
      }
    }

    return data;
  }

  set wpm(value: number) {
    this.set("wpm", clamp("wpm", value));
  }

  set effectiveWpm(value: number) {
    this.set("effectiveWpm", clamp("effectiveWpm", value));
  }

  set frequency(value: number) {
    this.set("frequency", clamp("frequency", value));
  }

  set volume(value: number) {
    this.set("volume", clamp("volume", value));
  }

  get wpm(): number {
    return this.get().wpm;
  }

  get effectiveWpm(): number {
    return this.get().effectiveWpm;
  }

  get frequency(): number {
    return this.get().frequency;
  }

  get volume(): number {
    return this.get().volume;
  }
}
