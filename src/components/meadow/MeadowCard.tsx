/**
 * Menüdeki mera kartı
 *
 * Solda meranın küçük, kıpırdamayan bir görüntüsü; ortada başlık ve aşama, sağda yün bakiyesi.
 * Kayıtlar yüklenmeden aşama ve bakiye yazılmaz (bir an yanlış görünüp değişmesin).
 * Günün bulmacası kartıyla aynı dokunsal yüzey.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDayPhase } from '../../hooks/useDayPhase';
import { useWool } from '../../hooks/useWool';
import { useTranslation } from '../../i18n';
import { currentStage } from '../../utils/meadow';
import { EDGE, fontSize, fonts, radius } from '../../theme';
import { MeadowScene } from './MeadowScene';
import { YarnIcon } from './YarnIcon';

/** Boş satırın yerini tutar; yalnızca boşluk olan yazı web'de yükseklik almıyor */
const BLANK = '\u00A0';

export function MeadowCard({ onPress }: { onPress: () => void }) {
  const t = useTranslation();
  const dayPhase = useDayPhase();
  const { ready, balance, owned } = useWool();
  const stage = currentStage(owned);

  const status = !ready ? BLANK : stage ? t('meadow.stage', { stage }) : t('meadow.completeShort');
  const label = [t('meadow.title'), ready ? status : null, ready ? t('meadow.balanceLabel', { count: balance }) : null]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.wrap}>
      {({ pressed }) => (
        <>
          <View style={[styles.edge, { backgroundColor: dayPhase.surfaceEdge }]} />
          <View
            style={[
              styles.face,
              { backgroundColor: dayPhase.surface, transform: [{ translateY: pressed ? EDGE : 0 }] },
            ]}
          >
            <MeadowScene width={58} owned={owned} animate={false} style={styles.mini} />
            <View style={styles.texts}>
              <Text style={[styles.title, { color: dayPhase.text }]} numberOfLines={1}>
                {t('meadow.title')}
              </Text>
              <Text style={[styles.status, { color: dayPhase.textMuted }]} numberOfLines={1}>
                {status}
              </Text>
            </View>
            <View style={styles.balance}>
              <YarnIcon size={22} />
              <Text style={[styles.balanceText, { color: dayPhase.text }]}>{ready ? balance : BLANK}</Text>
            </View>
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingBottom: EDGE,
  },
  edge: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: EDGE,
    bottom: 0,
    borderRadius: radius.button,
  },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 9,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: radius.button,
  },
  mini: {
    borderRadius: 10,
  },
  texts: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body + 1,
    lineHeight: (fontSize.body + 1) * 1.3,
  },
  status: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.small,
    lineHeight: fontSize.small * 1.3,
  },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  balanceText: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.heading,
    fontVariant: ['tabular-nums'],
  },
});
