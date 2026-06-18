import { describe, it, expect } from 'vitest';
import { applySafetyScoreDeduction, shouldTriggerSupervisorReview } from '../game/reviewRules';

describe('安全分扣减 (Safety Score Deduction)', () => {
  describe('单次错分扣 10 分且不低于 0', () => {
    it('初始 100 分，错 1 次 => 90', () => {
      expect(applySafetyScoreDeduction(100, false)).toBe(90);
    });

    it('初始 100 分，连续错 5 次 => 50', () => {
      let score = 100;
      for (let i = 0; i < 5; i++) {
        score = applySafetyScoreDeduction(score, false);
      }
      expect(score).toBe(50);
    });

    it('5 分时错 1 次 => 0（不低于 0）', () => {
      expect(applySafetyScoreDeduction(5, false)).toBe(0);
    });

    it('0 分时再错仍然 0（下垫面）', () => {
      let score = 0;
      for (let i = 0; i < 10; i++) {
        score = applySafetyScoreDeduction(score, false);
      }
      expect(score).toBe(0);
    });

    it('3 分时错 1 次 => 0（边界截断）', () => {
      expect(applySafetyScoreDeduction(3, false)).toBe(0);
    });
  });

  describe('答对时不扣分', () => {
    it('任意分数，答对 => 不变', () => {
      const samples = [100, 90, 50, 10, 0];
      samples.forEach(s => {
        expect(applySafetyScoreDeduction(s, true)).toBe(s);
      });
    });
  });

  describe('连续错分进入复核路径时不应二次扣分（与现有行为一致）', () => {
    it('复核触发时只扣一次 10 分（总共扣 20，而非 30）', () => {
      let score = 100;
      let prevErrors = 0;

      // 第 1 次错分：不触发复核，扣 10
      let r1 = shouldTriggerSupervisorReview(prevErrors, false);
      score = applySafetyScoreDeduction(score, false);
      prevErrors = r1.nextConsecutiveErrors;
      expect(r1.triggerReview).toBe(false);
      expect(score).toBe(90);

      // 第 2 次错分：触发复核，扣 10（共 20），复核本身不额外扣
      let r2 = shouldTriggerSupervisorReview(prevErrors, false);
      score = applySafetyScoreDeduction(score, false);
      prevErrors = r2.nextConsecutiveErrors;
      expect(r2.triggerReview).toBe(true);
      expect(score).toBe(80);
      expect(score).not.toBe(70);
    });

    it('模拟完整"对-错-错-复核归零-错-错"流程：分数变化符合预期', () => {
      let score = 100;
      let prevErrors = 0;
      const steps: [boolean, boolean, number][] = [
        // isCorrect, expectTrigger, expectScore
        [true, false, 100],
        [false, false, 90],
        [false, true, 80],
        [false, false, 70],
        [false, true, 60],
        [true, false, 60],
        [false, false, 50],
      ];
      steps.forEach(([isCorrect, expTrigger, expScore], i) => {
        const r = shouldTriggerSupervisorReview(prevErrors, isCorrect);
        score = applySafetyScoreDeduction(score, isCorrect);
        prevErrors = r.nextConsecutiveErrors;
        expect(r.triggerReview).withContext(`第 ${i} 步 trigger`).toBe(expTrigger);
        expect(score).withContext(`第 ${i} 步 score`).toBe(expScore);
      });
    });
  });

  describe('自定义扣减额度', () => {
    it('deduction=20：一次扣 20', () => {
      expect(applySafetyScoreDeduction(100, false, 20)).toBe(80);
    });

    it('deduction=20 且当前 15：扣到 0', () => {
      expect(applySafetyScoreDeduction(15, false, 20)).toBe(0);
    });
  });
});
