import { createEffect, createSignal, For, on, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";

import { useState } from "@revolt/state";
import { MORSE_LIMITS } from "@revolt/state/stores/Morse";
import { Column, IconButton, Row, Slider, Text } from "@revolt/ui";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { type MorsePlaybackSettings, morsePlayer } from "./player";

/**
 * Current morse settings of the user
 * @returns Settings accessor
 */
export function useMorseSettings(): () => MorsePlaybackSettings {
  const state = useState();
  return () => ({
    wpm: state.morse.wpm,
    effectiveWpm: state.morse.effectiveWpm,
    frequency: state.morse.frequency,
    volume: state.morse.volume,
  });
}

/**
 * Replay a text as morse, highlighting the character being heard.
 * Clicking a character restarts from it.
 */
export function MorseReplay(props: {
  id: string;
  text: string;
  hideSettings?: boolean;
}) {
  const settings = useMorseSettings();
  const [showSettings, setShowSettings] = createSignal(false);

  createEffect(
    on(settings, (value) => morsePlayer.update(value), { defer: true }),
  );

  const characters = () => {
    const list: { char: string; index: number }[] = [];
    let index = 0;
    for (const char of props.text) {
      list.push({ char, index });
      index += char.length;
    }
    return list;
  };

  const playFrom = (index: number) =>
    morsePlayer.play(props.id, props.text, settings(), index);

  return (
    <Column gap="sm">
      <div class={text}>
        <For each={characters()}>
          {(entry) => (
            <span
              class={character({
                current: morsePlayer.currentChar() === entry.index,
              })}
              onClick={() => playFrom(entry.index)}
            >
              {entry.char}
            </span>
          )}
        </For>
      </div>
      <Row align gap="xs">
        <IconButton
          size="xs"
          variant="tonal"
          onPress={() => morsePlayer.togglePause()}
        >
          <Symbol>
            {morsePlayer.playing() && !morsePlayer.paused()
              ? "pause"
              : "play_arrow"}
          </Symbol>
        </IconButton>
        <IconButton size="xs" variant="standard" onPress={() => playFrom(0)}>
          <Symbol>replay</Symbol>
        </IconButton>
        <IconButton
          size="xs"
          variant="standard"
          onPress={() => morsePlayer.close()}
        >
          <Symbol>close</Symbol>
        </IconButton>
        <Show when={!props.hideSettings}>
          <IconButton
            size="xs"
            variant={showSettings() ? "tonal" : "standard"}
            onPress={() => setShowSettings((value) => !value)}
          >
            <Symbol>tune</Symbol>
          </IconButton>
        </Show>
        <Text class="label" size="small">
          {settings().wpm} / {Math.min(settings().effectiveWpm, settings().wpm)}{" "}
          WPM · {settings().frequency} Hz
        </Text>
      </Row>
      <Show when={showSettings()}>
        <MorseSettingsSliders />
      </Show>
    </Column>
  );
}

/**
 * Sliders for every morse setting, saved for the user
 */
export function MorseSettingsSliders() {
  const state = useState();
  const { t } = useLingui();

  return (
    <div class={sliders}>
      <Text class="label">
        <Trans>Character speed</Trans>
      </Text>
      <Slider
        min={MORSE_LIMITS.wpm.min}
        max={MORSE_LIMITS.wpm.max}
        step={1}
        value={state.morse.wpm}
        onInput={(event) => (state.morse.wpm = event.currentTarget.value)}
        labelFormatter={(value) => t`${value} WPM`}
      />
      <Text class="label">
        <Trans>Effective speed (Farnsworth)</Trans>
      </Text>
      <Slider
        min={MORSE_LIMITS.effectiveWpm.min}
        max={MORSE_LIMITS.effectiveWpm.max}
        step={1}
        value={state.morse.effectiveWpm}
        onInput={(event) =>
          (state.morse.effectiveWpm = event.currentTarget.value)
        }
        labelFormatter={(value) =>
          value >= state.morse.wpm ? t`Off` : t`${value} WPM`
        }
      />
      <Text class="label">
        <Trans>Pitch</Trans>
      </Text>
      <Slider
        min={MORSE_LIMITS.frequency.min}
        max={MORSE_LIMITS.frequency.max}
        step={10}
        value={state.morse.frequency}
        onInput={(event) => (state.morse.frequency = event.currentTarget.value)}
        labelFormatter={(value) => `${value} Hz`}
      />
      <Text class="label">
        <Trans>Volume</Trans>
      </Text>
      <Slider
        min={MORSE_LIMITS.volume.min}
        max={MORSE_LIMITS.volume.max}
        step={0.05}
        value={state.morse.volume}
        onInput={(event) => (state.morse.volume = event.currentTarget.value)}
        labelFormatter={(value) => `${Math.round(value * 100)} %`}
      />
    </div>
  );
}

const text = css({
  fontFamily: "var(--fonts-monospace)",
  fontSize: "1.1em",
  letterSpacing: "0.05em",
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
});

const character = cva({
  base: {
    cursor: "pointer",
    borderRadius: "var(--borderRadius-xs)",
    transition: "background 60ms",
    "&:hover": {
      outline: "1px solid var(--md-sys-color-outline-variant)",
    },
  },
  variants: {
    current: {
      true: {
        background: "var(--md-sys-color-primary)",
        color: "var(--md-sys-color-on-primary)",
      },
    },
  },
});

const sliders = css({
  display: "flex",
  flexDirection: "column",
  maxWidth: "360px",
});
