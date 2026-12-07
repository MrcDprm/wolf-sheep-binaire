/**
 * Uygulamanın Game Center'ı: yerel modülü istemciye bağlar (karar kaydı 006)
 *
 * Modül yalnızca iOS'ta var. Android'de, web'de ve bu modülden önceki derlemede
 * requireOptionalNativeModule null döner; istemci o zaman her şeyi sessizce geçer.
 */
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { createGameCenter, type GameCenterNative } from './gameCenterClient';

export { LEADERBOARD_IDS, type LeaderboardKind } from './gameCenterClient';

export const gameCenter = createGameCenter(
  Platform.OS === 'ios' ? requireOptionalNativeModule<GameCenterNative>('GameCenter') : null,
);
