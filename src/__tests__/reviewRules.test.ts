import { describe, it, expect } from 'vitest';
import { shouldTriggerSupervisorReview } from '../game/reviewRules';

describe('连错复核契约 (Supervisor Review Contract)', () => {
  describe('首次错分不触发', () => {
    it('prevErrors=0, isCorrect=false => 不触发, next=1', () => {
      const r = shouldTriggerSupervisorReview(0, false);
      expect(r.triggerReview).toBe(false);
      expect(r.nextConsecutiveErrors).toBe(1);
    });

    it('prevErrors=0, isCorrect=true => 不触发, next=0', () => {
      const r = shouldTriggerSupervisorReview(0, true);
      expect(r.triggerReview).toBe(false);
      expect(r.nextConsecutiveErrors).toBe(0);
    });
  });

  describe('第二次错分触发复核', () => {
    it('prevErrors=1, isCorrect=false => 触发, next=0', () => {
      const r = shouldTriggerSupervisorReview(1, false);
      expect(r.triggerReview).toBe(true);
      expect(r.nextConsecutiveErrors).toBe(0);
    });

    it('prevErrors=1, isCorrect=true => 不触发, next=0', () => {
      const r = shouldTriggerSupervisorReview(1, true);
      expect(r.triggerReview).toBe(false);
      expect(r.nextConsecutiveErrors).toBe(0);
    });
  });

  describe('复核后计数器归零场景（prevErrors 已在外部被清零）', () => {
    it('prevErrors=0, isCorrect=true => 不触发, next=0', () => {
      const r = shouldTriggerSupervisorReview(0, true);
      expect(r.triggerReview).toBe(false);
      expect(r.nextConsecutiveErrors).toBe(0);
    });

    it('prevErrors=0, isCorrect=false => 不触发, next=1', () => {
      const r = shouldTriggerSupervisorReview(0, false);
      expect(r.triggerReview).toBe(false);
      expect(r.nextConsecutiveErrors).toBe(1);
    });
  });

  describe('答对时计数器归零', () => {
    it('prevErrors=任意, isCorrect=true => 不触发且 next=0', () => {
      for (let prev = 0; prev <= 10; prev++) {
        const r = shouldTriggerSupervisorReview(prev, true);
        expect(r.triggerReview).toBe(false);
        expect(r.nextConsecutiveErrors).toBe(0);
      }
    });
  });

  describe('极端 prevErrors 边界', () => {
    it('prevErrors=5 (超过阈值多次), isCorrect=false => 仍然触发, next=0', () => {
      const r = shouldTriggerSupervisorReview(5, false);
      expect(r.triggerReview).toBe(true);
      expect(r.nextConsecutiveErrors).toBe(0);
    });

    it('prevErrors=-1 (异常输入), isCorrect=false => 不触发, next=0', () => {
      const r = shouldTriggerSupervisorReview(-1, false);
      expect(r.triggerReview).toBe(false);
      expect(r.nextConsecutiveErrors).toBe(0);
    });
  });

  describe('完整回合状态机模拟', () => {
    it('模拟：错-对-错-错-对-错-错 => 两次触发复核', () => {
      const sequence: [boolean, boolean, number][] = [
        // isCorrect, expectTrigger, expectNext
        [false, false, 1],
        [true, false, 0],
        [false, false, 1],
        [false, true, 0],
        [true, false, 0],
        [false, false, 1],
        [false, true, 0],
      ];
      let prev = 0;
      const triggers: boolean[] = [];
      sequence.forEach(([isCorrect, expTrigger, expNext], i) => {
        const r = shouldTriggerSupervisorReview(prev, isCorrect);
        triggers.push(r.triggerReview);
        expect(r.triggerReview).withContext(`第 ${i} 步 trigger 错误`).toBe(expTrigger);
        expect(r.nextConsecutiveErrors).withContext(`第 ${i} 步 next 错误`).toBe(expNext);
        prev = r.nextConsecutiveErrors;
      });
      const totalTriggered = triggers.filter(Boolean).length;
      expect(totalTriggered).toBe(2);
    });
  });
});
