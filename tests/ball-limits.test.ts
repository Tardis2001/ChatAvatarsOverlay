import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createScene, createPlayer } from './support/game-helpers';
import { resetPhaserMock, removedColliders } from './support/phaser-mock';
import { MAX_BALLS_PER_PLAYER, MAX_BALLS_TOTAL } from '../src/entity/Ball';
import { analyzeSentiment } from '../src/sentiment';

vi.mock('phaser', async () => ({ default: (await import('./support/phaser-mock')).default }));
vi.mock('../src/sentiment', () => ({ analyzeSentiment: vi.fn() }));
vi.mock('../src/twitch', () => ({
    default: class {
        connect = vi.fn();
        onMessage = vi.fn();
    }
}));

describe('limite de bolas', () => {
    beforeEach(() => {
        resetPhaserMock();
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
        vi.mocked(analyzeSentiment).mockResolvedValue({ score: 0, vote: 'neutral' });
    });

    it('os valores são 5 por personagem e 20 no total', () => {
        expect(MAX_BALLS_PER_PLAYER).toBe(5);
        expect(MAX_BALLS_TOTAL).toBe(20);
    });

    it('um personagem mantém no máximo 5 bolas', () => {
        const scene = createScene();
        const player = createPlayer(scene);

        for (let i = 0; i < 8; i++) player.throwBall();

        expect(scene.balls).toHaveLength(MAX_BALLS_PER_PLAYER);
        expect(scene.balls.every(b => b.owner === player)).toBe(true);
    });

    it('ao passar de 5, remove a bola mais antiga do próprio personagem', () => {
        const scene = createScene();
        const player = createPlayer(scene);

        for (let i = 0; i < MAX_BALLS_PER_PLAYER; i++) player.throwBall();
        const oldest = scene.balls[0];
        const second = scene.balls[1];

        player.throwBall();

        expect(scene.balls).not.toContain(oldest);
        expect(scene.balls[0]).toBe(second);
        expect(oldest.destroyed).toBe(true);
    });

    it('remover uma bola também remove os colisores dela', () => {
        const scene = createScene();
        const player = createPlayer(scene);

        player.throwBall();
        const ball = scene.balls[0];
        scene.removeBall(ball);

        expect(ball.destroyed).toBe(true);
        // um colisor com o personagem e um com o chão
        expect(removedColliders).toHaveLength(2);
    });

    it('o limite total é de 20 bolas somando todos os personagens', () => {
        const scene = createScene();
        const players = ['a', 'b', 'c', 'd'].map(name => createPlayer(scene, name));

        // 4 personagens x 5 bolas = 20 (no limite exato)
        for (const player of players) {
            for (let i = 0; i < MAX_BALLS_PER_PLAYER; i++) player.throwBall();
        }
        expect(scene.balls).toHaveLength(MAX_BALLS_TOTAL);

        // Um quinto personagem joga: continua em 20, e sai a bola mais antiga do total
        const fifth = createPlayer(scene, 'e');
        const oldestOverall = scene.balls[0];
        fifth.throwBall();

        expect(scene.balls).toHaveLength(MAX_BALLS_TOTAL);
        expect(scene.balls).not.toContain(oldestOverall);
        expect(scene.balls[scene.balls.length - 1].owner).toBe(fifth);
        expect(oldestOverall.destroyed).toBe(true);
    });

    it('jogar muitas bolas em vários personagens nunca passa de 20', () => {
        const scene = createScene();
        const players = ['a', 'b', 'c', 'd', 'e', 'f'].map(name => createPlayer(scene, name));

        for (let round = 0; round < 10; round++) {
            for (const player of players) player.throwBall();
            expect(scene.balls.length).toBeLessThanOrEqual(MAX_BALLS_TOTAL);
        }
        expect(scene.balls).toHaveLength(MAX_BALLS_TOTAL);
    });

    it('o limite por personagem não afeta as bolas dos outros', () => {
        const scene = createScene();
        const a = createPlayer(scene, 'a');
        const b = createPlayer(scene, 'b');

        b.throwBall();
        for (let i = 0; i < 7; i++) a.throwBall();

        expect(scene.balls.filter(x => x.owner === b)).toHaveLength(1);
        expect(scene.balls.filter(x => x.owner === a)).toHaveLength(MAX_BALLS_PER_PLAYER);
    });
});
