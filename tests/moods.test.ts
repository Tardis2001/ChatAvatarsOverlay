import { describe, it, expect } from 'vitest';
import { moodFromScore, MOOD_FACES } from '../src/moods';
import { FACES } from '../src/shapes';

describe('moodFromScore', () => {
    it('pontuação neutra não troca o rosto', () => {
        expect(moodFromScore(0)).toBeNull();
    });

    it('pontuação positiva vira happy', () => {
        expect(moodFromScore(1)).toBe('happy');
        expect(moodFromScore(10)).toBe('happy');
    });

    it('pontuação -1 e -2 vira sad', () => {
        expect(moodFromScore(-1)).toBe('sad');
        expect(moodFromScore(-2)).toBe('sad');
    });

    it('pontuação -3 ou menor vira angry', () => {
        expect(moodFromScore(-3)).toBe('angry');
        expect(moodFromScore(-8)).toBe('angry');
    });
});

describe('MOOD_FACES', () => {
    it('todos os rostos de humor existem na lista de rostos', () => {
        const all = Object.values(MOOD_FACES).flat();
        for (const face of all) {
            expect(FACES).toContain(face);
        }
    });
});
