import { Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import {
  MorseReplay,
  MorseSettingsSliders,
  morsePlayer,
  useMorseSettings,
} from "@revolt/app/morse";
import { Button, Column, Text } from "@revolt/ui";

/**
 * Text played to try the settings
 */
const SAMPLE = "PARIS PARIS 73";

/**
 * Identifier of the sample playback
 */
const SAMPLE_ID = "morse-settings-sample";

/**
 * Configure morse replay
 */
export function MorseSettings() {
  const settings = useMorseSettings();

  return (
    <Column gap="lg">
      <Column>
        <Text class="title">
          <Trans>Morse replay</Trans>
        </Text>
        <Text>
          <Trans>
            In channels whose name contains “morse”, hover a message and press
            the replay button to hear it in morse with these settings. They can
            also be changed while a message is playing.
          </Trans>
        </Text>
      </Column>
      <MorseSettingsSliders />
      <Show
        when={morsePlayer.openId() === SAMPLE_ID}
        fallback={
          <div>
            <Button
              variant="tonal"
              onPress={() => morsePlayer.play(SAMPLE_ID, SAMPLE, settings())}
            >
              <Trans>Play a sample</Trans>
            </Button>
          </div>
        }
      >
        <MorseReplay id={SAMPLE_ID} text={SAMPLE} hideSettings />
      </Show>
    </Column>
  );
}
