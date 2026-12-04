/**
 * Mera kuralları (saf fonksiyonlar, karar kaydı 004)
 *
 * Parçalar dört aşamada açılır: bir aşamanın bütün parçaları alınınca sonraki aşama
 * görünür. Her parça bir kez alınır, alınan parça geri alınmaz. Yün bakiyesi kayıtlardan
 * hesaplanır (utils/wool.ts); burada yalnızca alınan parçaların listesi işlenir.
 */
import { MEADOW_ITEMS, type MeadowItem, type MeadowStage } from '../constants/meadow';

const ITEM_BY_ID = new Map(MEADOW_ITEMS.map((item) => [item.id, item]));
const STAGES: readonly MeadowStage[] = [1, 2, 3, 4];

export function meadowItem(id: string): MeadowItem | undefined {
  return ITEM_BY_ID.get(id);
}

export function itemsOfStage(stage: MeadowStage): MeadowItem[] {
  return MEADOW_ITEMS.filter((item) => item.stage === stage);
}

/** Aşama açık mı: ilk aşama hep açık, sonrakiler bir öncekinin bütün parçaları alınınca */
export function isStageOpen(stage: MeadowStage, owned: readonly string[]): boolean {
  if (stage === 1) return true;
  const have = new Set(owned);
  return itemsOfStage((stage - 1) as MeadowStage).every((item) => have.has(item.id));
}

/** Şu an alışveriş yapılan aşama: açık ve eksiği olan ilk aşama; hepsi alındıysa null */
export function currentStage(owned: readonly string[]): MeadowStage | null {
  const have = new Set(owned);
  for (const stage of STAGES) {
    if (itemsOfStage(stage).some((item) => !have.has(item.id))) return stage;
  }
  return null;
}

export type BuyCheck = 'ok' | 'unknown' | 'owned' | 'locked' | 'notEnough';

/** Parça alınabilir mi; alınamıyorsa nedeni */
export function checkBuy(id: string, owned: readonly string[], balance: number): BuyCheck {
  const item = meadowItem(id);
  if (!item) return 'unknown';
  if (owned.includes(id)) return 'owned';
  if (!isStageOpen(item.stage, owned)) return 'locked';
  if (item.price > balance) return 'notEnough';
  return 'ok';
}

/** Parçayı alır; alınamıyorsa null. Liste değiştirilmez, yeni liste döner. */
export function buyMeadowItem(owned: readonly string[], id: string, balance: number): string[] | null {
  return checkBuy(id, owned, balance) === 'ok' ? [...owned, id] : null;
}

/**
 * Telefondan okunan alınan parçalar listesi. Listede olmayan kimlik ve tekrar eden kimlik
 * atılır. Aşama sırası denetlenmez: alınmış parça hiçbir durumda geri alınmaz.
 */
export function meadowOwnedFrom(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const owned: string[] = [];
  for (const id of value) {
    if (typeof id === 'string' && ITEM_BY_ID.has(id) && !owned.includes(id)) owned.push(id);
  }
  return owned;
}
