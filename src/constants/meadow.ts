/**
 * Mera parçaları (karar kaydı 004)
 *
 * 18 parça dört aşamada açılır; bir aşamanın bütün parçaları alınınca sonraki görünür.
 * Fiyatlar yayından sonra düşürülebilir, yükseltilmez: bakiye kayıtlardan hesaplandığı için
 * fiyat artarsa bazı oyuncuların bakiyesi eksiye düşerdi.
 *
 * Yerler mera sahnesinin 360×300 birimlik alanındadır: `x` parçanın ortası, `y` yere bastığı
 * alt kenarı, `w` ve `h` çiziminin boyu. Önde duran parça sonra çizilir (y'ye göre sıralanır).
 * `sky` katmanı tepelerin arkasında, `flat` katmanı yere serili olduğu için öteki parçaların
 * altında çizilir.
 */

/** Mera sahnesinin birim boyu */
export const SCENE_WIDTH = 360;
export const SCENE_HEIGHT = 300;

export type MeadowStage = 1 | 2 | 3 | 4;

export interface MeadowItem {
  id: string;
  stage: MeadowStage;
  /** Yün */
  price: number;
  x: number;
  y: number;
  w: number;
  h: number;
  layer?: 'sky' | 'flat';
}

export const MEADOW_ITEMS: readonly MeadowItem[] = [
  { id: 'fence', stage: 1, price: 40, x: 150, y: 204, w: 84, h: 26 },
  { id: 'hay-bale', stage: 1, price: 40, x: 252, y: 190, w: 34, h: 24 },
  { id: 'water-trough', stage: 1, price: 40, x: 64, y: 226, w: 42, h: 18 },
  { id: 'tree', stage: 1, price: 40, x: 30, y: 182, w: 54, h: 78 },
  { id: 'barn', stage: 2, price: 70, x: 200, y: 162, w: 80, h: 54 },
  { id: 'sheepdog', stage: 2, price: 70, x: 124, y: 248, w: 30, h: 24 },
  { id: 'well', stage: 2, price: 70, x: 108, y: 176, w: 32, h: 42 },
  { id: 'flower-field', stage: 2, price: 70, x: 254, y: 238, w: 76, h: 24, layer: 'flat' },
  { id: 'lamb-1', stage: 2, price: 70, x: 176, y: 236, w: 22, h: 18 },
  { id: 'lamb-2', stage: 2, price: 70, x: 214, y: 252, w: 22, h: 18 },
  { id: 'stream-bridge', stage: 3, price: 120, x: 180, y: 300, w: 360, h: 40, layer: 'flat' },
  { id: 'shepherd-hut', stage: 3, price: 120, x: 306, y: 152, w: 56, h: 48 },
  { id: 'beehive', stage: 3, price: 120, x: 282, y: 224, w: 22, h: 30 },
  { id: 'fruit-tree', stage: 3, price: 120, x: 332, y: 214, w: 50, h: 70 },
  { id: 'windmill', stage: 4, price: 135, x: 62, y: 132, w: 36, h: 64 },
  { id: 'shepherd', stage: 4, price: 135, x: 318, y: 268, w: 26, h: 48 },
  { id: 'kaval', stage: 4, price: 135, x: 150, y: 258, w: 14, h: 10 },
  { id: 'rainbow', stage: 4, price: 135, x: 190, y: 150, w: 280, h: 140, layer: 'sky' },
];

const PRICE_BY_ID = new Map(MEADOW_ITEMS.map((item) => [item.id, item.price]));

/** Parçanın fiyatı; listede olmayan kimlikte undefined */
export function meadowPrice(id: string): number | undefined {
  return PRICE_BY_ID.get(id);
}
