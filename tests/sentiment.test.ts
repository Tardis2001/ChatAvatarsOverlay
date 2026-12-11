import { describe, it, expect } from 'vitest';
import { analyzeSentiment } from '../src/sentiment';

// Usa o nlp.js de verdade (offline). O léxico é carregado na primeira chamada, então o timeout é maior.
describe('analyzeSentiment', () => {
    it('frase positiva tem pontuação positiva e voto positive', async () => {
        const result = await analyzeSentiment('eu amo esse jogo');
        expect(result.score).toBeGreaterThan(0);
        expect(result.vote).toBe('positive');
    }, 30_000);

    it('frase negativa tem pontuação negativa e voto negative', async () => {
        const result = await analyzeSentiment('odeio isso, que chato');
        expect(result.score).toBeLessThan(0);
        expect(result.vote).toBe('negative');
    }, 30_000);

    it('palavras extras do léxico (ex.: "feliz") contam como positivas', async () => {
        const result = await analyzeSentiment('estou feliz');
        expect(result.score).toBeGreaterThan(0);
    }, 30_000);

    it('a negação "não" inverte a polaridade', async () => {
        const result = await analyzeSentiment('não gosto disso');
        expect(result.score).toBeLessThan(0);
    }, 30_000);

    it('mensagem sem palavras de sentimento é neutra', async () => {
        const result = await analyzeSentiment('bola mesa janela');
        expect(result.score).toBe(0);
        expect(result.vote).toBe('neutral');
    }, 30_000);
});
