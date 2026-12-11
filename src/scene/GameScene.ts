import Phaser from 'phaser';
import TwitchClient from '../twitch';
import type { MessageHandler } from '../twitch';
import Player from '../entity/Player';
import { SPRITES, FRAME_SIZE, runAnimKey } from '../sprites';

export default class GameScene extends Phaser.Scene {
    players: Record<string, Player> = {};
    client: TwitchClient;
    ground!: Phaser.GameObjects.Zone;

    constructor() {
        super({ key: 'GameScene' });
        this.client = new TwitchClient();
    }

    preload(): void {
        SPRITES.forEach(s => this.load.spritesheet(s.key, s.file, FRAME_SIZE));
        this.load.image('ball', 'assets/ball.png');
    }

    create(): void {
        this.createAnimations();
        this.createGround();
        this.client.connect();
        this.client.onMessage(this.handleMessage.bind(this) as MessageHandler);
    }

    update(_time: number, delta: number): void {
        for (const username in this.players) {
            this.players[username].update(delta);
        }
    }

    handleMessage(channel: string, userstate: { username?: string }, message: string | undefined, self: boolean): void {
        if (typeof message !== 'undefined' && userstate.username) {
            const username = userstate.username;

            if (!this.players[username]) {
                this.players[username] = new Player(this, username);
            }

            this.players[username].handleMessage(message);
        }
    }

    createAnimations(): void {
        SPRITES.forEach(s => {
            this.anims.create({
                key: runAnimKey(s.key),
                frames: this.anims.generateFrameNumbers(s.key, { start: 1, end: 4 }),
                frameRate: 10,
                repeat: -1
            });
        });
    }

    createGround(): void {
        // Chão invisível na parte de baixo da tela (y = 600). Zona de 20px com topo em y = 600.
        this.ground = this.add.zone(400, 610, 800, 20);
        this.physics.add.existing(this.ground, true);
    }
}
