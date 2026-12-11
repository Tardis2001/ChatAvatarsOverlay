import Phaser from 'phaser';
import type GameScene from '../scene/GameScene';
import Dino from './Dino';
import type { SpriteInfo } from './Dino';
import Speech from './Speech';
import Ball from './Ball';
import { SPRITES } from '../sprites';

export default class Player {
    scene: GameScene;
    dino: Dino;
    speech: Speech;
    username: Phaser.GameObjects.Text;
    spriteInfo: SpriteInfo;

    constructor(scene: GameScene, username: string) {
        this.scene = scene;
        const randomSprite = SPRITES[Phaser.Math.Between(0, SPRITES.length - 1)].key;
        this.dino = new Dino(scene, Phaser.Math.Between(0, 800), Phaser.Math.Between(0, 200), randomSprite);
        this.speech = new Speech(scene, this.dino.x, this.dino.y, '');
        this.scene.physics.add.collider(this.dino, this.scene.ground);
        this.spriteInfo = {
            startX: 50,
            endX: 750,
            direction: 1
        };

        this.username = this.scene.add.text(this.dino.x, this.dino.y - 15, username, { fontSize: '12px', color: '#FFF', fontFamily: 'Georgia,serif' });
    }

    handleMessage(message: string): void {
        this.speech.setMessage(message);
        this.speech.show();
        this.scene.time.delayedCall(8000, () => {
            this.speech.hide();
        });

        if (message.startsWith('!sprite ')) {
            const key = message.slice('!sprite '.length).trim().toLowerCase();
            if (SPRITES.some(s => s.key === key)) {
                this.dino.setSpriteKey(key);
            }
        } else if (message === '!jump') {
            this.dino.jump();
        } else if (message === '!ball') {
            this.throwBall();
        }
    }

    update(): void {
        this.dino.update(this.spriteInfo);
        this.speech.update(this.dino.x, this.dino.y);
        this.username.x = this.dino.x - 20;
        this.username.y = this.dino.y - 40;
    }

    throwBall(): void {
        const x = Phaser.Math.Between(0, 800);
        const y = Phaser.Math.Between(0, 200);
        new Ball(this.scene, x, y, this.dino);
    }
}
