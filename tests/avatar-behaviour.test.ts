import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createScene, createPlayer, flushPromises } from './support/game-helpers';
import { resetPhaserMock, tweens } from './support/phaser-mock';
import { analyzeSentiment } from '../src/sentiment';
import { handKey } from '../src/shapes';
import { MOOD_FACES } from '../src/moods';

vi.mock('phaser', async () => ({ default: (await import('./support/phaser-mock')).default }));
vi.mock('../src/sentiment', () => ({ analyzeSentiment: vi.fn() }));
vi.mock('../src/twitch', () => ({
    default: class {
        connect = vi.fn();
        onMessage = vi.fn();
    }
}));

// Dispara o onComplete do tween de troca de rosto (o rosto só muda nesse ponto)
function finishFaceTweens(): void {
    for (const tween of tweens.splice(0)) {
        if (tween.onComplete) tween.onComplete();
    }
}

describe('comportamento do personagem', () => {
    beforeEach(() => {
        resetPhaserMock();
        vi.spyOn(Math, 'random').mockReturnValue(0.99);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('fala', () => {
        it('a fala dura 8 segundos e depois some e volta o rosto de repouso', () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: 0, vote: 'neutral' });

            player.handleMessage('oi');
            const rest = player.restFace;

            player.update(7999);
            expect(player.talking).toBe(true);
            expect(player.speech.visible).toBe(true);

            player.update(1);
            expect(player.talking).toBe(false);
            expect(player.speech.visible).toBe(false);

            finishFaceTweens();
            expect(player.faceImage.texture.key).toBe(rest);
        });

        it('uma nova mensagem reinicia o tempo de fala', () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: 0, vote: 'neutral' });

            player.handleMessage('oi');
            player.update(7000);
            player.handleMessage('tudo bem?');
            player.update(7000);

            expect(player.talking).toBe(true);
            expect(player.speech.messageText.text).toBe('tudo bem?');
        });
    });

    describe('gesto pelo sentimento', () => {
        it('enquanto a análise não termina, as mãos ficam na mão aberta', () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockReturnValue(new Promise(() => {}));

            player.handleMessage('eu amo isso');
            expect(player.handL.texture.key).toBe(handKey(player.color, 'open'));
        });

        it('mensagem muito positiva usa o joinha', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: 4, vote: 'positive' });

            player.handleMessage('eu amo isso');
            await flushPromises();

            expect(player.mainGesture).toBe('thumb');
            expect(player.handL.texture.key).toBe(handKey(player.color, 'thumb'));
        });

        it('mensagem muito negativa usa o punho fechado', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: -4, vote: 'negative' });

            player.handleMessage('odeio isso');
            await flushPromises();

            expect(player.mainGesture).toBe('closed');
            expect(player.handL.texture.key).toBe(handKey(player.color, 'closed'));
        });

        it('mensagem neutra mantém a mão aberta', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: 0, vote: 'neutral' });

            player.handleMessage('bola mesa');
            await flushPromises();

            expect(player.mainGesture).toBe('open');
        });

        it('se a fala já acabou quando a análise chega, o gesto não muda', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: 4, vote: 'positive' });

            player.handleMessage('eu amo isso');
            player.update(9000);
            await flushPromises();

            expect(player.talking).toBe(false);
            expect(player.mainGesture).toBe('open');
        });

        it('falha na análise não derruba o personagem', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            vi.mocked(analyzeSentiment).mockRejectedValue(new Error('sem léxico'));

            player.handleMessage('oi');
            await flushPromises();

            expect(warn).toHaveBeenCalled();
            expect(player.mainGesture).toBe('open');
        });
    });

    describe('rosto pelo humor', () => {
        it('mensagem negativa troca para um rosto triste ou bravo', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: -1, vote: 'negative' });

            player.handleMessage('que chato');
            await flushPromises();
            finishFaceTweens();

            expect(MOOD_FACES.sad).toContain(player.faceImage.texture.key);
        });

        it('mensagem muito negativa troca para um rosto bravo', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: -5, vote: 'negative' });

            player.handleMessage('raiva');
            await flushPromises();
            finishFaceTweens();

            expect(MOOD_FACES.angry).toContain(player.faceImage.texture.key);
        });

        it('mensagem positiva troca para um rosto feliz', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: 2, vote: 'positive' });

            player.handleMessage('legal');
            await flushPromises();
            finishFaceTweens();

            expect(MOOD_FACES.happy).toContain(player.faceImage.texture.key);
        });

        it('mensagem neutra não troca o rosto', async () => {
            const scene = createScene();
            const player = createPlayer(scene);
            const before = player.faceImage.texture.key;
            vi.mocked(analyzeSentiment).mockResolvedValue({ score: 0, vote: 'neutral' });

            player.handleMessage('bola');
            await flushPromises();

            expect(tweens).toHaveLength(0);
            expect(player.faceImage.texture.key).toBe(before);
        });
    });

    describe('movimento', () => {
        it('anda no sentido em que está virado quando está parado para andar', () => {
            const scene = createScene();
            const player = createPlayer(scene);
            player.state = 'walk';
            player.direction = 1;
            player.update(1000);

            expect(player.vx).toBeGreaterThan(0);
        });

        it('bate na ponta direita do passeio e volta', () => {
            const scene = createScene();
            const player = createPlayer(scene);
            player.state = 'walk';
            player.direction = 1;
            player.x = 760;

            player.update(16);
            expect(player.direction).toBe(-1);
        });
    });
});
