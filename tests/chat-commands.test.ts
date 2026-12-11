import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createScene, createPlayer } from './support/game-helpers';
import { resetPhaserMock } from './support/phaser-mock';
import { analyzeSentiment } from '../src/sentiment';
import { BODY_COLORS, BODY_SHAPES } from '../src/shapes';

vi.mock('phaser', async () => ({ default: (await import('./support/phaser-mock')).default }));
vi.mock('../src/sentiment', () => ({ analyzeSentiment: vi.fn() }));
vi.mock('../src/twitch', () => ({
    default: class {
        connect = vi.fn();
        onMessage = vi.fn();
    }
}));

type PhysicalObject = { body: { velocityY: number } };

describe('comandos do chat', () => {
    beforeEach(() => {
        resetPhaserMock();
        vi.spyOn(Math, 'random').mockReturnValue(0.99);
        vi.mocked(analyzeSentiment).mockResolvedValue({ score: 0, vote: 'neutral' });
    });

    describe('!cor', () => {
        it('troca a cor do corpo para uma cor válida', () => {
            const player = createPlayer(createScene());
            player.handleMessage('!cor blue');
            expect(player.color).toBe('blue');
        });

        it('aceita maiúsculas e espaços extras', () => {
            const player = createPlayer(createScene());
            player.handleMessage('!cor   GREEN  ');
            expect(player.color).toBe('green');
        });

        it('ignora uma cor que não existe', () => {
            const player = createPlayer(createScene());
            const before = player.color;
            player.handleMessage('!cor roxo');
            expect(player.color).toBe(before);
        });

        it('ignora "!cor" sem a cor', () => {
            const player = createPlayer(createScene());
            const before = player.color;
            player.handleMessage('!cor');
            expect(player.color).toBe(before);
        });

        it('troca a cor das mãos junto com o corpo', () => {
            const player = createPlayer(createScene());
            player.handleMessage('!cor pink');
            expect(player.handL.texture.key).toBe('pink_hand_open');
            expect(player.handR.texture.key).toBe('pink_hand_open');
        });

        it('usa o prefixo hand_yellow_ quando a cor é amarela', () => {
            const player = createPlayer(createScene());
            player.handleMessage('!cor yellow');
            expect(player.handL.texture.key).toBe('hand_yellow_open');
        });

        it('aceita todas as cores listadas', () => {
            for (const color of BODY_COLORS) {
                const player = createPlayer(createScene());
                player.handleMessage(`!cor ${color}`);
                expect(player.color).toBe(color);
            }
        });
    });

    describe('!forma', () => {
        it('troca a forma do corpo para uma forma válida', () => {
            const player = createPlayer(createScene());
            player.handleMessage('!forma square');
            expect(player.shape).toBe('square');
            expect(player.bodyImage.texture.key).toBe(`${player.color}_body_square`);
        });

        it('ignora uma forma que não existe', () => {
            const player = createPlayer(createScene());
            const before = player.shape;
            player.handleMessage('!forma hexagono');
            expect(player.shape).toBe(before);
        });

        it('aceita todas as formas listadas', () => {
            for (const shape of BODY_SHAPES) {
                const player = createPlayer(createScene());
                player.handleMessage(`!forma ${shape}`);
                expect(player.shape).toBe(shape);
            }
        });
    });

    describe('!jump', () => {
        it('dá um impulso para cima no corpo físico', () => {
            const player = createPlayer(createScene());
            player.handleMessage('!jump');
            expect((player as unknown as PhysicalObject).body.velocityY).toBe(-300);
        });

        it('só aceita "!jump" exato; texto extra não pula', () => {
            const player = createPlayer(createScene());
            player.handleMessage('!jump agora');
            expect((player as unknown as PhysicalObject).body.velocityY).toBe(0);
        });
    });

    describe('!ball', () => {
        it('cria uma bola da cena pertencente ao personagem', () => {
            const scene = createScene();
            const player = createPlayer(scene);
            player.handleMessage('!ball');
            expect(scene.balls).toHaveLength(1);
            expect(scene.balls[0].owner).toBe(player);
        });
    });

    describe('mensagem comum', () => {
        it('não muda cor, forma nem pula', () => {
            const player = createPlayer(createScene());
            const { color, shape } = player;
            player.handleMessage('olá pessoal, tudo bem?');
            expect(player.color).toBe(color);
            expect(player.shape).toBe(shape);
            expect((player as unknown as PhysicalObject).body.velocityY).toBe(0);
            expect(player.scene.balls).toHaveLength(0);
        });

        it('mostra a fala no balão e começa a falar', () => {
            const player = createPlayer(createScene());
            player.handleMessage('oi');
            expect(player.speech.visible).toBe(true);
            expect(player.speech.messageText.text).toBe('oi');
            expect(player.talking).toBe(true);
        });
    });
});
