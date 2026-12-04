/**
 * Sonuç penceresindeki yeni rozet
 *
 * Ayın kademesi bugün dolduysa rozet yıldızlardan sonra büyüyerek yerine oturur,
 * yanında rozetin adı yazar. Hareketi azalt ayarı açıksa doğrudan görünür.
 */
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { useDayPhase } from '../../hooks/useDayPhase';
import { useTranslation } from '../../i18n';
import type { BadgeTier } from '../../utils/badges';
import { cardColors, fontSize, fonts } from '../../theme';
import { MonthBadge } from './MonthBadge';

/** Yıldızların üçü de oturduktan sonra */
const AWARD_DELAY_MS = 760;

export function BadgeAward({ month, tier }: { month: number; tier: BadgeTier }) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const card = cardColors(dayPhase.dark);
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    scale.value = 0;
    scale.value = withDelay(AWARD_DELAY_MS, withSpring(1, { damping: 10, stiffness: 180 }));
  }, [reduceMotion, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const text = t('badges.earned', {
    month: t(`calendar.months.${month - 1}`),
    tier: t(`badges.tiers.${tier}`),
  });

  return (
    <Animated.View style={[styles.award, style]} accessible accessibilityLabel={text} accessibilityLiveRegion="polite">
      <MonthBadge month={month} tier={tier} size={64} dark={dayPhase.dark} />
      <Text style={[styles.text, { color: card.text }]}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  award: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: -6,
    marginBottom: 14,
  },
  text: {
    flexShrink: 1,
    fontFamily: fonts.extrabold,
    fontSize: fontSize.body,
  },
});
