/**
 * Koleksiyon: koyun ve kurt görünümleri, mevsim şapkası (karar kaydı 005)
 *
 * Görünüm yalnızca renk ve küçük ayrıntı değiştirir: koyun hep yuvarlak, kurt hep köşeli
 * kalır. Renk ayırt edemeyen oyuncu taşları bu şekil farkıyla tanır. Koyu görünümlerin
 * kenar çizgisi açık renktir: gece keçesinde de silüet seçilsin.
 * Açılma saklanmaz, kayıtlardan hesaplanır (utils/unlocks.ts); saklanan yalnızca seçimdir.
 * Yeni görünüm eklemek için kod değişir, ayrı bir veri dosyası yok.
 */

/** Bir görünümün açılma koşulu */
export type Unlock =
  | { kind: 'start' }
  /** 1-300 numaralı seviyelerin en iyi yıldızlarının toplamı */
  | { kind: 'stars'; count: number }
  /** Herhangi bir ayın altın rozeti */
  | { kind: 'goldBadge' }
  /** Herhangi kademede rozet sayısı */
  | { kind: 'badges'; count: number }
  /** Geçilen serbest oyun seviyesi, bütün boyutlar */
  | { kind: 'freePlay'; count: number }
  /** Serbest oyunda bu numaralı seviyeyi geçmek (karar kaydı 009) */
  | { kind: 'freePlayLevel'; level: number };

export interface SheepColors {
  wool: string;
  woolEdge: string;
  face: string;
  nose: string;
  /** Göz rengi; yüz koyu olduğu için açık renk */
  eye: string;
}

export interface WolfColors {
  fur: string;
  furEdge: string;
  dark: string;
  muzzle: string;
  eye: string;
  nose: string;
}

export type SheepSkinId = 'curly' | 'merino' | 'karaman' | 'sakiz' | 'black';
export type WolfSkinId = 'grey' | 'red' | 'winter' | 'night' | 'old';

export interface SheepSkin {
  id: SheepSkinId;
  unlock: Unlock;
  colors: SheepColors;
  /** Yün tutamlarının yarıçapı; merinos daha kabarık */
  puff: number;
  /** Sakız koyununun göz çevresindeki siyah halka */
  eyePatch?: boolean;
}

export interface WolfSkin {
  id: WolfSkinId;
  unlock: Unlock;
  colors: WolfColors;
}

export const DEFAULT_SHEEP_SKIN: SheepSkinId = 'curly';
export const DEFAULT_WOLF_SKIN: WolfSkinId = 'grey';

export const SHEEP_SKINS: readonly SheepSkin[] = [
  {
    id: 'curly',
    unlock: { kind: 'start' },
    colors: { wool: '#FFF8EC', woolEdge: '#E2D3B8', face: '#3B3530', nose: '#5A524A', eye: '#FFF8EC' },
    puff: 17,
  },
  {
    id: 'merino',
    unlock: { kind: 'stars', count: 100 },
    colors: { wool: '#FBF3E1', woolEdge: '#DCC9A6', face: '#4A423B', nose: '#6A6058', eye: '#FFF8EC' },
    puff: 19.5,
  },
  {
    id: 'karaman',
    unlock: { kind: 'stars', count: 300 },
    colors: { wool: '#FFF6E6', woolEdge: '#E0CDAE', face: '#8A5A36', nose: '#5E3B22', eye: '#FFF8EC' },
    puff: 17,
  },
  {
    id: 'sakiz',
    unlock: { kind: 'goldBadge' },
    colors: { wool: '#FFFFFF', woolEdge: '#DADADA', face: '#F1E6D8', nose: '#B88F86', eye: '#FFF8EC' },
    puff: 17,
    eyePatch: true,
  },
  {
    id: 'black',
    unlock: { kind: 'freePlayLevel', level: 30 },
    colors: { wool: '#4A4440', woolEdge: '#857B73', face: '#2B2622', nose: '#46403B', eye: '#FFF8EC' },
    puff: 17,
  },
];

export const WOLF_SKINS: readonly WolfSkin[] = [
  {
    id: 'grey',
    unlock: { kind: 'start' },
    colors: { fur: '#4F5866', furEdge: '#3A414C', dark: '#2F353F', muzzle: '#D5D9E0', eye: '#E8B23A', nose: '#2F353F' },
  },
  {
    id: 'red',
    unlock: { kind: 'stars', count: 200 },
    colors: { fur: '#B4583A', furEdge: '#8A4029', dark: '#6E321F', muzzle: '#F0DCC8', eye: '#F2CF5B', nose: '#4A2216' },
  },
  {
    id: 'winter',
    unlock: { kind: 'badges', count: 3 },
    colors: { fur: '#E6ECF1', furEdge: '#AEBAC6', dark: '#93A1AF', muzzle: '#FFFFFF', eye: '#5C93C9', nose: '#56616D' },
  },
  {
    id: 'night',
    unlock: { kind: 'freePlay', count: 50 },
    colors: { fur: '#2C2F36', furEdge: '#6A707C', dark: '#121316', muzzle: '#4B505A', eye: '#F5D547', nose: '#0C0D0F' },
  },
  {
    id: 'old',
    unlock: { kind: 'stars', count: 900 },
    colors: { fur: '#6B7280', furEdge: '#4E545F', dark: '#3E434C', muzzle: '#A6ABB3', eye: '#E8B23A', nose: '#3E434C' },
  },
];

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

/**
 * Telefonun tarihinden mevsim: Aralık-Şubat kış, Mart-Mayıs ilkbahar, Haziran-Ağustos yaz,
 * Eylül-Kasım sonbahar. Gün anahtarı ("2026-12-04") ya da Date alır; bozuk girdide kış.
 */
export function seasonOf(date: Date | string): Season {
  const month = typeof date === 'string' ? Number(date.slice(5, 7)) : date.getMonth() + 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

export function sheepSkin(id: SheepSkinId): SheepSkin {
  return SHEEP_SKINS.find((skin) => skin.id === id) ?? SHEEP_SKINS[0];
}

export function wolfSkin(id: WolfSkinId): WolfSkin {
  return WOLF_SKINS.find((skin) => skin.id === id) ?? WOLF_SKINS[0];
}

export function isSheepSkinId(value: unknown): value is SheepSkinId {
  return SHEEP_SKINS.some((skin) => skin.id === value);
}

export function isWolfSkinId(value: unknown): value is WolfSkinId {
  return WOLF_SKINS.some((skin) => skin.id === value);
}
