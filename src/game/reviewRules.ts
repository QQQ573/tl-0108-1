export interface ReviewRuleResult {
  triggerReview: boolean;
  nextConsecutiveErrors: number;
}

export function shouldTriggerSupervisorReview(
  prevConsecutiveErrors: number,
  isCorrect: boolean
): ReviewRuleResult {
  if (isCorrect) {
    return { triggerReview: false, nextConsecutiveErrors: 0 };
  }
  const next = prevConsecutiveErrors + 1;
  if (next >= 2) {
    return { triggerReview: true, nextConsecutiveErrors: 0 };
  }
  return { triggerReview: false, nextConsecutiveErrors: next };
}

export function applySafetyScoreDeduction(
  currentScore: number,
  isCorrect: boolean,
  deduction: number = 10
): number {
  if (isCorrect) return currentScore;
  return Math.max(0, currentScore - deduction);
}
