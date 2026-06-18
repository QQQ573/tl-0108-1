import { ItemCategory, ProcessedItem, ConfusionEntry } from '../types';

const ZONE_LABELS: Record<ItemCategory, string> = {
  allowed: '✅ 可入营',
  inspect: '🔍 需开箱',
  prohibited: '🚫 禁止携带',
};

export function zoneLabel(category: ItemCategory): string {
  return ZONE_LABELS[category];
}

export function buildConfusionRanking(
  processedItems: readonly ProcessedItem[]
): ConfusionEntry[] {
  const mistakeMap = new Map<string, Map<string, number>>();

  processedItems
    .filter(i => !i.correct)
    .forEach(i => {
      const label = i.def.label;
      const mistake = ZONE_LABELS[i.assignedCategory];
      if (!mistakeMap.has(label)) {
        mistakeMap.set(label, new Map());
      }
      const catMap = mistakeMap.get(label)!;
      catMap.set(mistake, (catMap.get(mistake) || 0) + 1);
    });

  return Array.from(mistakeMap.entries())
    .map(([label, mistakes]) => {
      let total = 0;
      let mostCommon = '';
      let mostCommonCount = 0;
      mistakes.forEach((count, mistake) => {
        total += count;
        if (count > mostCommonCount) {
          mostCommonCount = count;
          mostCommon = mistake;
        }
      });
      return {
        itemLabel: label,
        timesMisclassified: total,
        commonMistake: mostCommon,
      };
    })
    .sort((a, b) => b.timesMisclassified - a.timesMisclassified)
    .slice(0, 5);
}
