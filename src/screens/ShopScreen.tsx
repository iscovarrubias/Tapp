import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Text from '../components/Text';
import { getLocale, tr } from '../i18n';
import type { StackScreenProps } from '@react-navigation/stack';
import type { RootStackParamList } from '../types';
import Screen from '../components/Screen';
import Card from '../components/Card';
import Button from '../components/Button';
import BackLink from '../components/BackLink';
import Coin, { CoinAmount } from '../components/Coin';
import { useStats } from '../stats/StatsContext';
import { ads } from '../monetization/ads';
import {
  PLUS_DAYS,
  PLUS_PRICE_LABEL,
  PURCHASES_TEST_MODE,
  canPurchase,
} from '../monetization/purchases';
import {
  EXTRA_SECONDS,
  EXTRA_TIME_PACK,
  MAX_FREEZES,
  PRICES,
  REWARDED_AD_COINS,
  canUseTheme,
  dailyRewardAmount,
} from '../utils/economy';
import { REPAIR_WINDOW_DAYS, daysBetween, dayKey } from '../utils/streak';
import { THEMES, THEME_GROUPS } from '../styles/themes';
import { colors, fonts, scale } from '../styles/theme';

type Props = StackScreenProps<RootStackParamList, 'Tienda'>;

const PLUS_FEATURES = [
  'Sin anuncios',
  'Todos los temas',
  'Monedas al doble',
  'Un protector de racha gratis cada semana',
];

export default function ShopScreen({ navigation }: Props) {
  const shop = useStats();
  const { wallet, stats, plus, theme } = shop;
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(
    null,
  );
  const [confirmPlus, setConfirmPlus] = useState(false);
  const [watching, setWatching] = useState(false);

  const notify = (error: string | null, success: string) =>
    setMessage(
      error ? { text: error, ok: false } : { text: success, ok: true },
    );

  const claim = () => {
    const amount = shop.claimDaily();
    notify(
      amount ? null : 'Ya reclamaste hoy',
      `¡Recibiste ${amount} monedas!`,
    );
  };

  const watchAd = async () => {
    setWatching(true);
    const completed = await ads.show('rewarded');
    setWatching(false);
    if (completed) {
      shop.rewardAd();
      notify(null, `¡Recibiste ${REWARDED_AD_COINS} monedas!`);
    }
  };

  const lost = stats.lostStreak;
  const repairDaysLeft = lost
    ? REPAIR_WINDOW_DAYS - daysBetween(lost.on, dayKey())
    : 0;
  const plusUntil = wallet.plusUntil ? new Date(wallet.plusUntil) : null;

  return (
    <Screen>
      <View style={styles.topBar}>
        <BackLink onPress={() => navigation.goBack()} />
        <View style={styles.balance}>
          <CoinAmount amount={wallet.coins} light />
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Tienda</Text>
          <Text style={styles.subtitle}>
            Ganas una moneda por cada respuesta correcta
          </Text>
          {message && (
            <Text
              style={[styles.message, !message.ok && styles.messageError]}
              accessibilityLiveRegion="polite"
            >
              {message.text}
            </Text>
          )}

          {/* Monedas gratis */}
          <Section title="Monedas gratis">
            <Row
              title="Recompensa diaria"
              description={
                shop.dailyAvailable
                  ? 'Más racha, más monedas'
                  : 'Vuelve mañana por más'
              }
            >
              <PriceButton
                label={`+${dailyRewardAmount(shop.dayStreak) * (plus ? 2 : 1)}`}
                onPress={claim}
                disabled={!shop.dailyAvailable}
                accessibilityLabel={tr('Reclamar recompensa diaria')}
              />
            </Row>
            {ads.available && (
              <Row
                title="Ver un anuncio"
                description={
                  shop.rewardedLeft > 0
                    ? `Te quedan ${shop.rewardedLeft} hoy`
                    : 'Vuelve mañana por más'
                }
              >
                <PriceButton
                  label={`+${REWARDED_AD_COINS}`}
                  onPress={watchAd}
                  disabled={shop.rewardedLeft === 0 || watching}
                  accessibilityLabel={tr('Ver un anuncio para ganar monedas')}
                />
              </Row>
            )}
          </Section>

          {/* Πrfect Plus */}
          <View style={[styles.plus, { backgroundColor: theme.background }]}>
            <Text style={styles.plusTitle}>Πrfect Plus</Text>
            {PLUS_FEATURES.map(feature => (
              <Text key={feature} style={styles.plusFeature}>
                ✓ {feature}
              </Text>
            ))}
            {plus && plusUntil ? (
              <>
                <Text style={styles.plusActive}>
                  {`Activo hasta el ${plusUntil.toLocaleDateString(
                    getLocale(),
                  )}`}
                </Text>
                {PURCHASES_TEST_MODE && (
                  <Text
                    style={styles.plusLink}
                    onPress={shop.cancelPlus}
                    accessibilityRole="button"
                  >
                    Desactivar (modo prueba)
                  </Text>
                )}
              </>
            ) : canPurchase ? (
              <Button
                label={`Suscribirme por ${PLUS_PRICE_LABEL}`}
                onPress={() => setConfirmPlus(true)}
                style={styles.plusButton}
              />
            ) : (
              <Text style={styles.plusActive}>
                {Platform.OS === 'web'
                  ? 'Disponible en la app para Android y iPhone'
                  : 'Disponible muy pronto'}
              </Text>
            )}
          </View>

          {/* Potenciadores */}
          <Section title="Potenciadores">
            <Row
              title="Protector de racha"
              description={`Si un día no juegas, tu racha sigue. Tienes ${stats.freezes} de ${MAX_FREEZES}`}
            >
              <PriceButton
                price={PRICES.freeze}
                onPress={() =>
                  notify(shop.buy('freeze'), '¡Protector de racha listo!')
                }
                disabled={stats.freezes >= MAX_FREEZES}
              />
            </Row>
            {lost && repairDaysLeft >= 0 && (
              <Row
                title="Recuperar racha"
                description={`Vuelve a tu racha de ${lost.days} ${
                  lost.days === 1 ? 'día' : 'días'
                }. ${
                  repairDaysLeft === 0
                    ? 'Hoy es el último día'
                    : repairDaysLeft === 1
                    ? 'Tienes hasta mañana'
                    : `Tienes ${repairDaysLeft} días más`
                }`}
              >
                <PriceButton
                  price={PRICES.repair}
                  onPress={() =>
                    notify(shop.buy('repair'), '¡Recuperaste tu racha!')
                  }
                />
              </Row>
            )}
            <Row
              title={`Tiempo extra ×${EXTRA_TIME_PACK}`}
              description={`Suma ${EXTRA_SECONDS} s a un ejercicio. Tienes ${wallet.extraTime}`}
            >
              <PriceButton
                price={PRICES.extraTimePack}
                onPress={() =>
                  notify(shop.buy('extraTime'), '¡Tiempo extra listo!')
                }
              />
            </Row>
          </Section>

          {/* Temas */}
          <Section title="Temas">
            {THEME_GROUPS.map(group => (
              <View key={group} style={styles.themeGroup}>
                <Text style={styles.themeGroupTitle}>{group}</Text>
                <View style={styles.themes}>
                  {THEMES.filter(t => t.group === group).map(t => {
                    const usable = canUseTheme(wallet, t.id, plus);
                    const inUse = theme.id === t.id;
                    const onPress = () => {
                      if (usable) {
                        shop.setTheme(t.id);
                        setMessage(null);
                      } else {
                        notify(shop.buyTheme(t.id), `¡Tema ${t.name} listo!`);
                      }
                    };
                    return (
                      <Pressable
                        key={t.id}
                        onPress={onPress}
                        accessibilityRole="button"
                        accessibilityLabel={tr(
                          `Tema ${t.name}${
                            inUse
                              ? ', en uso'
                              : usable
                              ? ''
                              : `, ${t.price} monedas`
                          }`,
                        )}
                        style={[styles.theme, inUse && styles.themeInUse]}
                      >
                        <View
                          style={[
                            styles.swatch,
                            { backgroundColor: t.background },
                          ]}
                        >
                          <View
                            style={[
                              styles.swatchCard,
                              { backgroundColor: t.card },
                            ]}
                          >
                            <View style={styles.swatchLine} />
                            <View
                              style={[styles.swatchLine, styles.swatchShort]}
                            />
                          </View>
                        </View>
                        <Text style={styles.themeName}>{t.name}</Text>
                        {inUse ? (
                          <Text style={styles.themeState}>En uso</Text>
                        ) : usable ? (
                          <Text style={styles.themeState}>Usar</Text>
                        ) : (
                          <View style={styles.themePrice}>
                            <Coin size={scale(16)} />
                            <Text style={styles.themeState}>{t.price}</Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </Section>
        </Card>
      </ScrollView>

      <Modal
        visible={confirmPlus}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmPlus(false)}
      >
        <View style={styles.overlay}>
          <View style={[styles.dialog, { backgroundColor: theme.card }]}>
            <Text style={styles.dialogTitle}>Πrfect Plus</Text>
            <Text style={styles.dialogText}>
              {PURCHASES_TEST_MODE
                ? 'Modo prueba: no se cobrará nada. Se activará Plus por un mes para que lo pruebes.'
                : `Se cobrarán ${PLUS_PRICE_LABEL}. Puedes cancelar cuando quieras.`}
            </Text>
            <Button
              label="Activar Plus"
              onPress={() => {
                shop.activatePlus(PLUS_DAYS);
                setConfirmPlus(false);
                notify(null, '¡Ya tienes Πrfect Plus!');
              }}
              style={styles.dialogButton}
            />
            <Button
              label="Ahora no"
              onPress={() => setConfirmPlus(false)}
              color={colors.lavender}
              style={styles.dialogButton}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      {children}
    </View>
  );
}

/** Botón pequeño con precio en monedas (o una recompensa "+N"). */
function PriceButton({
  price,
  label,
  onPress,
  disabled = false,
  accessibilityLabel,
}: {
  price?: number;
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={tr(
        accessibilityLabel ?? (price ? `Comprar por ${price} monedas` : label),
      )}
      style={({ pressed }) => [
        styles.price,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Coin size={scale(18)} />
      <Text onLight style={styles.priceText}>
        {label ?? price}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balance: {
    paddingHorizontal: scale(20),
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: scale(24),
  },
  card: {
    borderRadius: scale(40),
    paddingTop: scale(28),
    paddingBottom: scale(32),
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: scale(32),
    color: colors.navy,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: scale(14),
    color: colors.navyMuted,
    textAlign: 'center',
  },
  message: {
    marginTop: scale(12),
    fontFamily: fonts.semibold,
    fontSize: scale(15),
    color: colors.green,
    textAlign: 'center',
  },
  messageError: {
    color: colors.wine,
  },
  section: {
    alignSelf: 'stretch',
    marginTop: scale(22),
    gap: scale(10),
  },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(17),
    color: colors.green,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
    borderRadius: scale(18),
    backgroundColor: colors.navySoft,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(16),
    color: colors.navy,
  },
  rowDescription: {
    fontFamily: fonts.regular,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    minWidth: scale(84),
    justifyContent: 'center',
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
    borderRadius: scale(16),
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.lavender,
  },
  priceText: {
    fontFamily: fonts.bold,
    fontSize: scale(15),
    color: colors.navy,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.4,
  },
  plus: {
    alignSelf: 'stretch',
    marginTop: scale(22),
    borderRadius: scale(24),
    padding: scale(20),
    gap: scale(4),
  },
  plusTitle: {
    fontFamily: fonts.bold,
    fontSize: scale(24),
    color: colors.white,
    marginBottom: scale(6),
  },
  plusFeature: {
    fontFamily: fonts.medium,
    fontSize: scale(15),
    color: colors.whiteMuted,
  },
  plusActive: {
    marginTop: scale(12),
    fontFamily: fonts.semibold,
    fontSize: scale(15),
    color: colors.green,
  },
  plusLink: {
    marginTop: scale(6),
    fontFamily: fonts.medium,
    fontSize: scale(13),
    color: colors.whiteMuted,
    textDecorationLine: 'underline',
  },
  plusButton: {
    marginTop: scale(14),
  },
  themes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(10),
  },
  theme: {
    flexBasis: '31%',
    maxWidth: '32%',
    alignItems: 'center',
    gap: scale(4),
    paddingVertical: scale(12),
    borderRadius: scale(18),
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.navySoft,
  },
  themeInUse: {
    borderColor: colors.green,
  },
  // Vista previa del tema: una pantalla en miniatura con su tarjeta
  // centrada (mismo margen por todos lados).
  swatch: {
    width: scale(46),
    height: scale(64),
    borderRadius: scale(12),
    padding: scale(6),
  },
  swatchCard: {
    flex: 1,
    borderRadius: scale(8),
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(4),
  },
  swatchLine: {
    width: '60%',
    height: scale(3),
    borderRadius: scale(2),
    backgroundColor: colors.lavender,
  },
  swatchShort: {
    width: '36%',
  },
  themeGroup: {
    marginTop: scale(6),
    gap: scale(8),
  },
  themeGroupTitle: {
    fontFamily: fonts.semibold,
    fontSize: scale(14),
    color: colors.navyMuted,
  },
  themeName: {
    fontFamily: fonts.semibold,
    fontSize: scale(14),
    color: colors.navy,
  },
  themeState: {
    fontFamily: fonts.medium,
    fontSize: scale(13),
    color: colors.navyMuted,
  },
  themePrice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(4),
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.overlay,
    padding: scale(24),
  },
  dialog: {
    width: '100%',
    maxWidth: scale(420),
    borderRadius: scale(28),
    padding: scale(24),
    alignItems: 'center',
  },
  dialogTitle: {
    fontFamily: fonts.bold,
    fontSize: scale(24),
    color: colors.navy,
  },
  dialogText: {
    fontFamily: fonts.regular,
    fontSize: scale(15),
    color: colors.navyMuted,
    textAlign: 'center',
    marginTop: scale(8),
    marginBottom: scale(12),
  },
  dialogButton: {
    alignSelf: 'stretch',
    marginTop: scale(10),
  },
});
