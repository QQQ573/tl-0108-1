import { ItemDef, LevelConfig } from '../types';

export function safeShuffle<T>(array: readonly T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateItemQueue(level: LevelConfig): ItemDef[] {
  const items = [...level.items];
  const distractorCount = Math.floor(level.targetCount * level.distractorRatio);
  const normalCount = level.targetCount - distractorCount;

  const shuffled = safeShuffle(items);
  const queue: ItemDef[] = [];

  for (let i = 0; i < normalCount && i < shuffled.length; i++) {
    queue.push(shuffled[i]);
  }

  const distractorItems = safeShuffle([...level.items]);
  for (let i = 0; i < distractorCount; i++) {
    queue.push(distractorItems[i % distractorItems.length]);
  }

  return safeShuffle(queue);
}

export function getDistractorCount(level: LevelConfig): number {
  return Math.floor(level.targetCount * level.distractorRatio);
}

export function allItemIdsFromPool(
  queue: readonly ItemDef[],
  level: LevelConfig
): boolean {
  const poolIds = new Set(level.items.map(item => item.id));
  return queue.every(item => poolIds.has(item.id));
}
