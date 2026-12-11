import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createScene, createPlayer } from './support/game-helpers';
import { resetPhaserMock } from './support/phaser-mock';
import Player from '../src/entity/Player';
import Speech from '../src/entity/Speech';
import { analyzeSentiment } from '../src/sentiment';

vi.mock('phaser', async () => ({ default: (await import('./support/phaser-mock')).default }));
vi.mock('../src/sentiment', () => ({ analyzeSentiment: vi.fn() }));
vi.mock('../src/twitch', () => ({
    default: class {
        connect = vi.fn();
        onMessage = vi.fn();
    }
}));

describe('roteamento de mensagens da cena', () => {
    beforeEach(() => {
        resetPhaserMock();
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
        vi.mocked(analyzeSentiment).mockResolvedValue({ score: 0, vote: 'neutral' });
    });

    it('cria um personagem para cada usuário novo', () => {
        const scene = createScene();
        scene.handleMessage('canal', { username: 'ana' }, 'oi', false);

        expect(scene.players.ana).toBeInstanceOf(Player);
    });

    it('reaproveita o mesmo personagem nas mensagens seguintes', () => {
        const scene = createScene();
        scene.handleMessage('canal', { username: 'ana' }, 'oi', false);
        const first = scene.players.ana;
        scene.handleMessage('canal', { username: 'ana' }, 'tudo bem', false);

        expect(scene.players.ana).toBe(first);
        expect(Object.keys(scene.players)).toHaveLength(1);
    });

    it('entrega o comando ao personagem certo', () => {
        const scene = createScene();
        scene.handleMessage('canal', { username: 'ana' }, '!cor red', false);
        scene.handleMessage('canal', { username: 'bia' }, '!cor blue', false);

        expect(scene.players.ana.color).toBe('red');
        expect(scene.players.bia.color).toBe('blue');
    });

    it('ignora mensagem sem texto', () => {
        const scene = createScene();
        scene.handleMessage('canal', { username: 'ana' }, undefined, false);

        expect(scene.players).toEqual({});
    });

    it('ignora mensagem sem nome de usuário', () => {
        const scene = createScene();
        scene.handleMessage('canal', {}, 'oi', false);

        expect(scene.players).toEqual({});
    });

    it('removeBall tira a bola da lista e a destrói', () => {
        const scene = createScene();
        const player = createPlayer(scene);
        player.throwBall();
        const ball = scene.balls[0];

        scene.removeBall(ball);

        expect(scene.balls).toHaveLength(0);
        expect(ball.destroyed).toBe(true);
    });
});

describe('Speech (balão de fala)', () => {
    it('o balão cresce com o texto, com largura mínima', () => {
        const scene = createScene();
        const speech = new Speech(scene, 0, 0, '');

        speech.setMessage('oi');
        expect(speech.bubbleWidth).toBe(40);

        speech.setMessage('uma mensagem bem maior para o balão');
        expect(speech.bubbleWidth).toBeGreaterThan(40);
    });

    it('mantém o balão dentro da tela na lateral direita', () => {
        const scene = createScene();
        const speech = new Speech(scene, 0, 0, 'uma mensagem qualquer');

        speech.update(10_000, 300);

        expect(speech.x).toBe(800 - speech.bubbleWidth / 2 - 8);
    });

    it('mantém o balão dentro da tela na parte de cima', () => {
        const scene = createScene();
        const speech = new Speech(scene, 0, 0, 'oi');

        speech.update(400, -500);

        expect(speech.y).toBe(speech.bubbleHeight + 14 + 8);
    });
});
