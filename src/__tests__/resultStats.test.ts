import { describe, it, expect } from 'vitest';
import { buildConfusionRanking, zoneLabel } from '../game/resultStats';
import type { ItemCategory, ItemDef, ProcessedItem } from '../types';

const mockItem = (id: string, label: string, category: ItemCategory): ItemDef => ({
  id,
  label,
  category,
  shape: 'rect',
  color: 0xffffff,
  icon: '📦',
});

const itemKnife = mockItem('knife', '刀具', 'prohibited');
const itemLighter = mockItem('lighter', '打火机', 'prohibited');
const itemPower = mockItem('power_bank', '充电宝', 'inspect');
const itemScissors = mockItem('scissors', '剪刀', 'inspect');
const itemWater = mockItem('water_bottle', '水杯', 'allowed');
const itemBook = mockItem('books', '书本', 'allowed');
const itemMed = mockItem('medicine', '药品', 'inspect');
const itemCloth = mockItem('clothes', '衣物', 'allowed');

const mockProcessed = (
  def: ItemDef,
  assignedCategory: ItemCategory,
  correct: boolean
): ProcessedItem => ({
  def,
  assignedCategory,
  correct,
  timeSeconds: 1,
});

describe('混淆榜排序 (Confusion Ranking)', () => {
  it('空数组返回空榜', () => {
    expect(buildConfusionRanking([])).toEqual([]);
  });

  it('全对数据返回空榜', () => {
    const allCorrect: ProcessedItem[] = [
      mockProcessed(itemKnife, 'prohibited', true),
      mockProcessed(itemWater, 'allowed', true),
      mockProcessed(itemPower, 'inspect', true),
    ];
    expect(buildConfusionRanking(allCorrect)).toEqual([]);
  });

  it('返回按 timesMisclassified 降序排列', () => {
    const data: ProcessedItem[] = [
      ...Array(5).fill(null).map(() => mockProcessed(itemKnife, 'allowed', false)),
      ...Array(3).fill(null).map(() => mockProcessed(itemLighter, 'allowed', false)),
      ...Array(1).fill(null).map(() => mockProcessed(itemPower, 'allowed', false)),
    ];
    const ranking = buildConfusionRanking(data);
    expect(ranking).toHaveLength(3);
    expect(ranking[0].itemLabel).toBe('刀具');
    expect(ranking[0].timesMisclassified).toBe(5);
    expect(ranking[1].itemLabel).toBe('打火机');
    expect(ranking[1].timesMisclassified).toBe(3);
    expect(ranking[2].itemLabel).toBe('充电宝');
    expect(ranking[2].timesMisclassified).toBe(1);

    for (let i = 1; i < ranking.length; i++) {
      expect(ranking[i - 1].timesMisclassified).toBeGreaterThanOrEqual(
        ranking[i].timesMisclassified
      );
    }
  });

  it('榜首 timesMisclassified 最大', () => {
    const data: ProcessedItem[] = [
      ...Array(2).fill(null).map(() => mockProcessed(itemBook, 'prohibited', false)),
      ...Array(7).fill(null).map(() => mockProcessed(itemScissors, 'prohibited', false)),
      ...Array(4).fill(null).map(() => mockProcessed(itemMed, 'allowed', false)),
    ];
    const ranking = buildConfusionRanking(data);
    const top = ranking[0];
    expect(top.itemLabel).toBe('剪刀');
    expect(top.timesMisclassified).toBe(7);
    ranking.slice(1).forEach(entry => {
      expect(entry.timesMisclassified).toBeLessThanOrEqual(top.timesMisclassified);
    });
  });

  it('commonMistake 取该物品最高频误分栏', () => {
    const data: ProcessedItem[] = [
      mockProcessed(itemKnife, 'allowed', false),
      mockProcessed(itemKnife, 'allowed', false),
      mockProcessed(itemKnife, 'inspect', false),
      mockProcessed(itemKnife, 'allowed', false),
      mockProcessed(itemKnife, 'inspect', false),
    ];
    const ranking = buildConfusionRanking(data);
    expect(ranking[0].itemLabel).toBe('刀具');
    expect(ranking[0].timesMisclassified).toBe(5);
    expect(ranking[0].commonMistake).toBe(zoneLabel('allowed'));
  });

  it('仅取前 5 名 (slice(0,5))', () => {
    const defs = [itemKnife, itemLighter, itemPower, itemScissors, itemWater, itemBook, itemMed, itemCloth];
    const data: ProcessedItem[] = [];
    defs.forEach((def, idx) => {
      const count = 8 - idx;
      for (let i = 0; i < count; i++) {
        data.push(mockProcessed(def, 'prohibited' as ItemCategory, false));
      }
    });
    const ranking = buildConfusionRanking(data);
    expect(ranking.length).toBe(5);
    expect(ranking[0].timesMisclassified).toBe(8);
    expect(ranking[4].timesMisclassified).toBe(4);
  });

  it('各物品误分次数 = 该物品对应条目过滤后的 count 之和', () => {
    const data: ProcessedItem[] = [
      mockProcessed(itemLighter, 'allowed', false),
      mockProcessed(itemLighter, 'inspect', false),
      mockProcessed(itemLighter, 'allowed', false),
      mockProcessed(itemKnife, 'inspect', false),
      mockProcessed(itemPower, 'allowed', false),
      mockProcessed(itemPower, 'prohibited', false),
      mockProcessed(itemBook, 'inspect', true),
      mockProcessed(itemWater, 'allowed', true),
    ];
    const ranking = buildConfusionRanking(data);
    const lighter = ranking.find(r => r.itemLabel === '打火机');
    expect(lighter?.timesMisclassified).toBe(3);
    const knife = ranking.find(r => r.itemLabel === '刀具');
    expect(knife?.timesMisclassified).toBe(1);
    const power = ranking.find(r => r.itemLabel === '充电宝');
    expect(power?.timesMisclassified).toBe(2);
  });
});
