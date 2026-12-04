/**
 * Mera parçaları (karar kaydı 004)
 *
 * 18 parça dört aşamada açılır; bir aşamanın bütün parçaları alınınca sonraki görünür.
 * Fiyatlar yayından sonra düşürülebilir, yükseltilmez: bakiye kayıtlardan hesaplandığı için
 * fiyat artarsa bazı oyuncuların bakiyesi eksiye düşerdi.
 * Parçaların meradaki yeri mera ekranıyla birlikte eklenir.
 */

export type MeadowStage = 1 | 2 | 3 | 4;

export interface MeadowItem {
  id: string;
  stage: MeadowStage;
  /** Yün */
  price: number;
}

export const MEADOW_ITEMS: readonly MeadowItem[] = [
  { id: 'fence', stage: 1, price: 40 },
  { id: 'hay-bale', stage: 1, price: 40 },
  { id: 'water-trough', stage: 1, price: 40 },
  { id: 'tree', stage: 1, price: 40 },
  { id: 'barn', stage: 2, price: 70 },
  { id: 'sheepdog', stage: 2, price: 70 },
  { id: 'well', stage: 2, price: 70 },
  { id: 'flower-field', stage: 2, price: 70 },
  { id: 'lamb-1', stage: 2, price: 70 },
  { id: 'lamb-2', stage: 2, price: 70 },
  { id: 'stream-bridge', stage: 3, price: 120 },
  { id: 'shepherd-hut', stage: 3, price: 120 },
  { id: 'beehive', stage: 3, price: 120 },
  { id: 'fruit-tree', stage: 3, price: 120 },
  { id: 'windmill', stage: 4, price: 135 },
  { id: 'shepherd', stage: 4, price: 135 },
  { id: 'kaval', stage: 4, price: 135 },
  { id: 'rainbow', stage: 4, price: 135 },
];

const PRICE_BY_ID = new Map(MEADOW_ITEMS.map((item) => [item.id, item.price]));

/** Parçanın fiyatı; listede olmayan kimlikte undefined */
export function meadowPrice(id: string): number | undefined {
  return PRICE_BY_ID.get(id);
}
