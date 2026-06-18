import { describe, it, expect } from 'vitest';
import { LEVELS } from '../data/levels';
import {
  generateItemQueue,
  getDistractorCount,
  allItemIdsFromPool,
  safeShuffle,
} from '../game/queueGenerator';

describe('队列配比 (Queue Generation)', () => {
  const level = LEVELS[0];

  it('第一关 targetCount=15, distractorRatio=0.25 配置正确', () => {
    expect(level.targetCount).toBe(15);
    expect(level.distractorRatio).toBe(0.25);
  });

  it('生成队列长度恒为 targetCount (15)', () => {
    for (let seed = 0; seed < 50; seed++) {
      const queue = generateItemQueue(level);
      expect(queue.length).toBe(level.targetCount);
    }
  });

  it('干扰项数量 = floor(targetCount * distractorRatio) = 3', () => {
    const expectedDistractorCount = Math.floor(
      level.targetCount * level.distractorRatio
    );
    expect(expectedDistractorCount).toBe(3);
    expect(getDistractorCount(level)).toBe(3);

    const normalCount = level.targetCount - expectedDistractorCount;

    for (let seed = 0; seed < 100; seed++) {
      const queue = generateItemQueue(level);

      const poolIdFrequency = new Map<string, number>();
      level.items.forEach(item => poolIdFrequency.set(item.id, 0));
      queue.forEach(item => {
        poolIdFrequency.set(item.id, (poolIdFrequency.get(item.id) || 0) + 1);
      });

      const totalAppearances = Array.from(poolIdFrequency.values()).reduce(
        (a, b) => a + b,
        0
      );
      expect(totalAppearances).toBe(level.targetCount);

      const uniqueCount = Array.from(poolIdFrequency.values()).filter(
        v => v > 0
      ).length;

      const repeatedExtras = Array.from(poolIdFrequency.values()).reduce(
        (sum, freq) => sum + Math.max(0, freq - 1),
        0
      );

      const firstPassNewIds = Math.min(level.items.length, normalCount);
      expect(uniqueCount).toBeGreaterThanOrEqual(firstPassNewIds);
      expect(uniqueCount).toBeLessThanOrEqual(
        firstPassNewIds + expectedDistractorCount
      );

      expect(repeatedExtras).toBeGreaterThanOrEqual(0);
      expect(repeatedExtras).toBeLessThanOrEqual(expectedDistractorCount);
      expect(uniqueCount + repeatedExtras).toBe(level.targetCount);
    }
  });

  it('每项 id 均来自该关 items 池', () => {
    for (let seed = 0; seed < 50; seed++) {
      const queue = generateItemQueue(level);
      expect(allItemIdsFromPool(queue, level)).toBe(true);
    }
  });

  it('safeShuffle 不改变原数组且长度一致', () => {
    const original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const snapshot = [...original];
    const shuffled = safeShuffle(original);
    expect(original).toEqual(snapshot);
    expect(shuffled).not.toBe(original);
    expect(shuffled.length).toBe(original.length);
    expect(shuffled.sort()).toEqual(original.sort());
  });
});
