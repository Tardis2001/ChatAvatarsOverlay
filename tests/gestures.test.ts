import { describe, it, expect } from 'vitest';
import { gestureFromScore, DEFAULT_GESTURE } from '../src/gestures';

describe('gestureFromScore', () => {
    it('usa a mão aberta como gesto padrão', () => {
        expect(DEFAULT_GESTURE).toBe('open');
    });

    it.each([
        [5, 'thumb'],
        [3, 'thumb'],
        [2, 'peace'],
        [1, 'peace'],
        [0, 'open'],
        [-1, 'point'],
        [-2, 'point'],
        [-3, 'closed'],
        [-5, 'closed']
    ])('pontuação %i gera o gesto %s', (score, gesture) => {
        expect(gestureFromScore(score)).toBe(gesture);
    });
});
