/**
 * İstatistikler'deki rozet rafı
 *
 * Üstte bu ayın ilerlemesi: kaç gün çözüldü, sıradaki kademeye kaç gün kaldı.
 * Altında yeniden eskiye yıllar, her yılda dörtlü üç sırada on iki ay rozeti.
 * Kazanılmamış ay gri silüet; ekran okuyucu her ayı tek satır olarak okur.
 */
import { StyleSheet, Text, View } from 'react-native';
import { useDayPhase } from '../../hooks/useDayPhase';
import { useTranslation } from '../../i18n';
import { nextTier, type ShelfMonth, type ShelfYear } from '../../utils/badges';
import { formatDays } from '../../utils/dailyText';
import { MonthBadge, TIER_COLORS } from '../badges/MonthBadge';
import { ProgressBar } from '../ui/ProgressBar';
import { cardColors, fontSize, fonts, radius } from '../../theme';

const BADGE_SIZE = 56;

export function BadgeShelf({ shelf }: { shelf: ShelfYear[] }) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const card = cardColors(dayPhase.dark);
  const current = shelf[0]?.months.find((m) => m.state === 'current');

  return (
    <View style={[styles.card, { backgroundColor: card.background }]}>
      <Text style={[styles.label, { color: card.muted }]} accessibilityRole="header">
        {t('badges.title')}
      </Text>
      {current ? <MonthProgress month={current} /> : null}
      <Text style={[styles.rule, { color: card.muted }]}>{t('badges.rule')}</Text>

      {shelf.map(({ year, months }) => (
        <View key={year} style={styles.year}>
          <Text style={[styles.yearLabel, { color: card.text }]}>{year}</Text>
          <View style={styles.grid}>
            {months.map((month) => (
              <ShelfCell key={month.month} month={month} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Bu ayın ilerlemesi: sayı, çubuk ve sıradaki kademe */
function MonthProgress({ month }: { month: ShelfMonth }) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const card = cardColors(dayPhase.dark);
  const next = nextTier(month.solvedDays, month.monthDays);
  const target = next?.target ?? month.monthDays;
  const name = t(`calendar.months.${month.month - 1}`);

  return (
    <View style={styles.progress}>
      <Text style={[styles.progressTitle, { color: card.text }]}>
        {t('badges.progress', { month: name, solved: month.solvedDays, target })}
      </Text>
      <ProgressBar
        value={month.solvedDays / target}
        color={next ? TIER_COLORS[next.tier].face : TIER_COLORS.gold.face}
        trackColor={card.starOff}
      />
      <Text style={[styles.progressNote, { color: card.muted }]}>
        {next
          ? t('badges.toNext', {
              tier: t(`badges.tiers.${next.tier}`),
              days: formatDays(next.target - month.solvedDays, t),
            })
          : t('badges.complete')}
      </Text>
    </View>
  );
}

/** Rafta bir ay: rozet ve kısa ay adı */
function ShelfCell({ month }: { month: ShelfMonth }) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const card = cardColors(dayPhase.dark);
  const name = t(`calendar.months.${month.month - 1}`);
  const label =
    month.state === 'future'
      ? t('badges.cellFuture', { month: name, year: month.year })
      : month.tier
        ? t('badges.cellEarned', {
            month: name,
            year: month.year,
            tier: t(`badges.tiers.${month.tier}`),
            days: formatDays(month.solvedDays, t),
          })
        : t('badges.cellNone', { month: name, year: month.year, days: formatDays(month.solvedDays, t) });

  return (
    <View style={styles.cell} accessible accessibilityLabel={label}>
      <MonthBadge month={month.month} tier={month.tier} size={BADGE_SIZE} />
      <Text
        style={[
          styles.cellLabel,
          { color: month.state === 'current' ? card.text : card.muted },
          month.state === 'current' && styles.cellLabelCurrent,
        ]}
      >
        {t(`calendar.monthsShort.${month.month - 1}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.board,
    padding: 18,
    gap: 10,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize.small,
  },
  progress: {
    gap: 6,
    marginTop: -4,
  },
  progressTitle: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.heading,
    fontVariant: ['tabular-nums'],
  },
  progressNote: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
  },
  rule: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
  },
  year: {
    gap: 4,
    marginTop: 4,
  },
  yearLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    fontVariant: ['tabular-nums'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '25%',
    alignItems: 'center',
    paddingVertical: 6,
  },
  cellLabel: {
    marginTop: 2,
    fontFamily: fonts.semibold,
    fontSize: fontSize.caption,
  },
  cellLabelCurrent: {
    fontFamily: fonts.extrabold,
  },
});
