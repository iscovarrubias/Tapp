import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Video from 'react-native-video';
import { onSound, type Cue } from '../feedback/playSound';

const FILES: Record<Cue, any> = {
  correct: require('../../assets/sounds/correcto.wav'),
  wrong: require('../../assets/sounds/error.wav'),
  achievement: require('../../assets/sounds/logro.wav'),
  end: require('../../assets/sounds/fin.wav'),
};

/**
 * Reproduce los sonidos cortos del juego con un reproductor invisible.
 * No interrumpe la música de otras apps.
 */
export default function SoundHost() {
  const [current, setCurrent] = useState<{ kind: Cue; id: number } | null>(
    null,
  );
  useEffect(
    () =>
      onSound(kind => setCurrent(prev => ({ kind, id: (prev?.id ?? 0) + 1 }))),
    [],
  );
  if (!current) {
    return null;
  }
  return (
    <Video
      key={current.id}
      source={FILES[current.kind]}
      style={styles.hidden}
      disableFocus
      mixWithOthers="mix"
      ignoreSilentSwitch="obey"
      playInBackground={false}
      onEnd={() => setCurrent(null)}
      onError={() => setCurrent(null)}
    />
  );
}

const styles = StyleSheet.create({
  hidden: { width: 0, height: 0, position: 'absolute' },
});
