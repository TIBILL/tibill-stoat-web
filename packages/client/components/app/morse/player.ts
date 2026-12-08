import { type Accessor, type Setter, createSignal } from "solid-js";

import { type MorseSequence, textToSequence } from "./engine/generator";
import { computeTiming } from "./engine/timing";

/**
 * Settings used while playing
 */
export interface MorsePlaybackSettings {
  wpm: number;
  effectiveWpm: number;
  frequency: number;
  volume: number;
}

/**
 * How far ahead tones are scheduled, in seconds.
 * A speed change takes effect at the first character past this window.
 */
const LOOKAHEAD_S = 0.2;

/**
 * Scheduler period, in milliseconds
 */
const TICK_MS = 25;

/**
 * Rise and fall time of each tone, in seconds (avoids clicks)
 */
const RAMP_S = 0.005;

/**
 * Delay before the first tone, in seconds
 */
const START_DELAY_S = 0.1;

/**
 * Time constant of live pitch and volume changes, in seconds
 */
const GLIDE_S = 0.01;

/**
 * Moment at which a character starts sounding
 */
interface Mark {
  time: number;
  charIndex: number;
}

/**
 * Plays a text as morse, one message at a time.
 * Exposes the message being played and the character being heard.
 */
class MorsePlayer {
  /**
   * Identifier of the text open in the player, undefined when closed.
   * The player stays open at the end of the text so settings can be changed
   * before playing it again.
   */
  readonly openId: Accessor<string | undefined>;

  /**
   * Whether a text is playing (paused included)
   */
  readonly playing: Accessor<boolean>;

  /**
   * Index in the text of the character being heard, or -1
   */
  readonly currentChar: Accessor<number>;

  /**
   * Whether playback is paused
   */
  readonly paused: Accessor<boolean>;

  private setOpenId: Setter<string | undefined>;
  private setPlaying: Setter<boolean>;
  private setCurrentChar: Setter<number>;
  private setPaused: Setter<boolean>;

  private context?: AudioContext;
  private oscillator?: OscillatorNode;
  private envelope?: GainNode;
  private output?: GainNode;
  private timer?: ReturnType<typeof setInterval>;

  private text = "";
  private settings?: MorsePlaybackSettings;
  private sequence?: MorseSequence;
  private cursor = 0;
  private nextTime = 0;
  private marks: Mark[] = [];
  private retime = false;

  constructor() {
    [this.openId, this.setOpenId] = createSignal<string>();
    [this.playing, this.setPlaying] = createSignal(false);
    [this.currentChar, this.setCurrentChar] = createSignal(-1);
    [this.paused, this.setPaused] = createSignal(false);
  }

  /**
   * Play a text, replacing whatever is playing
   * @param id Identifier of what is played, usually a message ID
   * @param text Text to play
   * @param settings Speed, pitch and volume
   * @param from Index in the text at which to start
   */
  play(id: string, text: string, settings: MorsePlaybackSettings, from = 0) {
    this.stop();

    const context = (this.context ??= new AudioContext());
    void context.resume();

    this.text = text;
    this.settings = settings;

    this.output = new GainNode(context, { gain: settings.volume });
    this.envelope = new GainNode(context, { gain: 0 });
    this.oscillator = new OscillatorNode(context, {
      frequency: settings.frequency,
    });
    this.oscillator.connect(this.envelope);
    this.envelope.connect(this.output);
    this.output.connect(context.destination);
    this.oscillator.start();

    this.sequenceFrom(from);
    this.nextTime = context.currentTime + START_DELAY_S;

    this.setOpenId(id);
    this.setPlaying(true);
    this.setCurrentChar(-1);
    this.setPaused(false);
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.tick();
  }

  /**
   * Stop playing and close the player
   */
  close() {
    this.stop();
    this.setOpenId(undefined);
  }

  /**
   * Stop playing, leaving the player open
   */
  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
    this.oscillator?.stop();
    this.output?.disconnect();
    this.oscillator = this.envelope = this.output = undefined;
    this.sequence = undefined;
    this.marks = [];
    this.setPlaying(false);
    this.setCurrentChar(-1);
    this.setPaused(false);
    void this.context?.resume();
  }

  /**
   * Pause or resume, or play again from the start once finished
   */
  togglePause() {
    const id = this.openId();
    if (!id) return;
    if (!this.playing()) {
      this.play(id, this.text, this.settings!);
    } else if (this.paused()) {
      void this.context!.resume();
      this.setPaused(false);
    } else {
      void this.context!.suspend();
      this.setPaused(true);
    }
  }

  /**
   * Apply new settings to the playback in progress.
   * Pitch and volume change at once, speed at the next character.
   * @param settings New settings
   */
  update(settings: MorsePlaybackSettings) {
    const previous = this.settings;
    this.settings = settings;
    if (!this.context || !previous) return;

    const now = this.context.currentTime;
    if (settings.frequency !== previous.frequency) {
      this.oscillator?.frequency.setTargetAtTime(
        settings.frequency,
        now,
        GLIDE_S,
      );
    }
    if (settings.volume !== previous.volume) {
      this.output?.gain.setTargetAtTime(settings.volume, now, GLIDE_S);
    }
    if (
      settings.wpm !== previous.wpm ||
      settings.effectiveWpm !== previous.effectiveWpm
    ) {
      this.retime = true;
    }
  }

  /**
   * Generate the sequence of the text from a character onwards
   * @param from Index in the text
   */
  private sequenceFrom(from: number) {
    const { wpm, effectiveWpm } = this.settings!;
    const timing = computeTiming({
      wpm,
      effectiveWpm: effectiveWpm < wpm ? effectiveWpm : undefined,
    });
    const sequence = textToSequence(this.text.slice(from), timing);
    for (const element of sequence.elements) element.charIndex += from;
    this.sequence = sequence;
    this.cursor = 0;
    this.retime = false;
  }

  /**
   * Schedule upcoming tones and follow the character being heard
   */
  private tick() {
    const context = this.context!;
    const now = context.currentTime;

    while (this.marks.length && this.marks[0].time <= now) {
      this.setCurrentChar(this.marks.shift()!.charIndex);
    }

    while (
      this.sequence &&
      this.cursor < this.sequence.elements.length &&
      this.nextTime < now + LOOKAHEAD_S
    ) {
      let element = this.sequence.elements[this.cursor];
      const startsCharacter =
        element.tone &&
        (this.cursor === 0 ||
          this.sequence.elements[this.cursor - 1].charIndex !==
            element.charIndex);

      if (startsCharacter && this.retime) {
        this.sequenceFrom(element.charIndex);
        element = this.sequence.elements[0];
      }

      const start = this.nextTime;
      const end = start + element.duration / 1000;
      if (element.tone) {
        const gain = this.envelope!.gain;
        gain.setValueAtTime(0, start);
        gain.linearRampToValueAtTime(1, start + RAMP_S);
        gain.setValueAtTime(1, end - RAMP_S);
        gain.linearRampToValueAtTime(0, end);
      }
      if (element.tone || !/\s/u.test(this.text[element.charIndex] ?? "")) {
        this.marks.push({ time: start, charIndex: element.charIndex });
      } else {
        this.marks.push({ time: start, charIndex: -1 });
      }

      this.nextTime = end;
      this.cursor++;
    }

    if (
      this.sequence &&
      this.cursor >= this.sequence.elements.length &&
      now >= this.nextTime
    ) {
      this.stop();
    }
  }
}

/**
 * Shared morse player
 */
export const morsePlayer = new MorsePlayer();

/**
 * Whether morse replay is offered in a channel
 * @param name Channel name
 * @returns Whether its name mentions morse
 */
export function isMorseChannel(name?: string) {
  return !!name && /morse/i.test(name);
}
