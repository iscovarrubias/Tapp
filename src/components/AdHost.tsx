import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Text from './Text';
import { ads, type AdRequest } from '../monetization/ads';
import { colors, fonts, scale, shadow } from '../styles/theme';
import Button from './Button';

const AD_SECONDS = 5;

/**
 * Muestra los anuncios. En modo prueba es una pantalla de ejemplo con cuenta
 * regresiva; con AdMob se reemplaza por el anuncio real.
 */
export default function AdHost() {
  const [request, setRequest] = useState<AdRequest | null>(null);
  const [left, setLeft] = useState(AD_SECONDS);

  useEffect(
    () =>
      ads.setHost(next => {
        setLeft(AD_SECONDS);
        setRequest(next);
      }),
    [],
  );

  useEffect(() => {
    if (!request || left <= 0) {
      return;
    }
    const timer = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(timer);
  }, [request, left]);

  if (!request) {
    return null;
  }
  const close = (completed: boolean) => {
    request.done(completed);
    setRequest(null);
  };
  const rewarded = request.kind === 'rewarded';

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Text style={styles.tag}>Anuncio de prueba</Text>
          <Text style={styles.title}>Aquí irá un anuncio</Text>
          <Text style={styles.text}>
            {rewarded
              ? 'Míralo completo para recibir tu recompensa.'
              : 'Gracias por apoyar el juego.'}
          </Text>
          {left > 0 ? (
            <Text style={styles.count}>{left}</Text>
          ) : (
            <Button
              label={rewarded ? 'Recibir recompensa' : 'Cerrar'}
              onPress={() => close(true)}
              style={styles.button}
            />
          )}
          {rewarded && left > 0 && (
            <Text
              style={styles.skip}
              onPress={() => close(false)}
              accessibilityRole="button"
            >
              Salir sin recompensa
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    padding: scale(24),
  },
  content: {
    width: '100%',
    maxWidth: scale(420),
    minHeight: scale(320),
    backgroundColor: colors.white,
    borderRadius: scale(24),
    padding: scale(24),
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  tag: {
    fontFamily: fonts.medium,
    fontSize: scale(12),
    color: colors.navyMuted,
    borderWidth: 1,
    borderColor: colors.lavender,
    borderRadius: scale(8),
    paddingHorizontal: scale(8),
    paddingVertical: scale(2),
    marginBottom: scale(16),
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(22),
    color: colors.navy,
    textAlign: 'center',
  },
  text: {
    fontFamily: fonts.regular,
    fontSize: scale(15),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(6),
    marginBottom: scale(20),
  },
  count: {
    fontFamily: fonts.bold,
    fontSize: scale(40),
    color: colors.lavender,
  },
  button: {
    alignSelf: 'stretch',
  },
  skip: {
    marginTop: scale(14),
    fontFamily: fonts.medium,
    fontSize: scale(14),
    color: colors.navyMuted,
    textDecorationLine: 'underline',
  },
});
