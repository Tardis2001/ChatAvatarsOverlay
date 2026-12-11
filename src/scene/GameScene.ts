import Phaser from 'phaser';
import TwitchClient from '../twitch';
import type { MessageHandler } from '../twitch';
import Player from '../entity/Player';
import Ball from '../entity/Ball';
import { shapeTextures } from '../shapes';

export default class GameScene extends Phaser.Scene {
    players: Record<string, Player> = {};
    balls: Ball[] = [];
    client: TwitchClient;
    ground!: Phaser.GameObjects.Zone;

    constructor() {
        super({ key: 'GameScene' });
        this.client = new TwitchClient();
    }

    preload(): void {
        shapeTextures().forEach(t => this.load.image(t.key, t.file));
        this.load.image('ball', 'assets/ball.png');
    }

    create(): void {
        this.createGround();
        this.client.connect();
        this.client.onMessage(this.handleMessage.bind(this) as MessageHandler);
    }

    update(_time: number, delta: number): void {
        for (const username in this.players) {
            this.players[username].update(delta);
        }
    }

    handleMessage(channel: string, userstate: { username?: string }, message: string | undefined, _self: boolean): void {
        if (typeof message !== 'undefined' && userstate.username) {
            const username = userstate.username;

            if (!this.players[username]) {
                this.players[username] = new Player(this, username);
            }

            this.players[username].handleMessage(message);
        }
    }

    // Remove uma bola da cena e da lista de bolas
    removeBall(ball: Ball): void {
        const index = this.balls.indexOf(ball);
        if (index !== -1) this.balls.splice(index, 1);
        ball.destroy();
    }

    createGround(): void {
        // Chão invisível na parte de baixo da tela (y = 600). Zona de 20px com topo em y = 600.
        this.ground = this.add.zone(400, 610, 800, 20);
        this.physics.add.existing(this.ground, true);
    }
}
