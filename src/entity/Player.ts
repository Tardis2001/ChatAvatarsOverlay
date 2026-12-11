import Phaser from 'phaser';
import type GameScene from '../scene/GameScene';
import Speech from './Speech';
import Ball from './Ball';
import { SPRITES, DEFAULT_SPRITE, runAnimKey } from '../sprites';

// Limites horizontais do passeio do personagem (coordenadas da tela)
const PATROL = { startX: 50, endX: 750 };
const SPEED = 50;
const JUMP_VELOCITY = -300;

// Um personagem do chat: sprite que anda de um lado para o outro, pula, lança bolas,
// mostra o nome e o balão de fala.
export default class Player extends Phaser.Physics.Arcade.Sprite {
    spriteKey: string = DEFAULT_SPRITE;
    direction: number = 1;
    speech: Speech;
    username: Phaser.GameObjects.Text;

    constructor(scene: GameScene, username: string) {
        const randomSprite = SPRITES[Phaser.Math.Between(0, SPRITES.length - 1)].key;
        super(scene, Phaser.Math.Between(0, 800), Phaser.Math.Between(0, 200), randomSprite);

        scene.add.existing(this);
        scene.physics.world.enable(this);
        this.setScale(2);
        this.setBounce(0.4);
        this.setCollideWorldBounds(true);
        scene.physics.add.collider(this, scene.ground);
        this.setSpriteKey(randomSprite);

        this.speech = new Speech(scene, this.x, this.y, '');
        this.username = scene.add.text(this.x, this.y - 15, username, { fontSize: '12px', color: '#FFF', fontFamily: 'Georgia,serif' });
    }

    // Troca a aparência do personagem sem recriar o objeto
    setSpriteKey(spriteKey: string): void {
        this.spriteKey = spriteKey;
        this.setTexture(spriteKey);
        this.anims.play(runAnimKey(spriteKey));
    }

    jump(): void {
        this.setVelocityY(JUMP_VELOCITY);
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
                this.setSpriteKey(key);
            }
        } else if (message === '!jump') {
            this.jump();
        } else if (message === '!ball') {
            this.throwBall();
        }
    }

    update(): void {
        this.move();
        this.speech.update(this.x, this.y);
        this.username.x = this.x - 20;
        this.username.y = this.y - 40;
    }

    // Anda entre startX e endX, invertendo a direção nas pontas
    private move(): void {
        this.setVelocityX(SPEED * this.direction);

        if (this.direction === 1 && this.x >= PATROL.endX) {
            this.direction = -1;
            this.flipX = true;
        } else if (this.direction === -1 && this.x <= PATROL.startX) {
            this.direction = 1;
            this.flipX = false;
        }
    }

    throwBall(): void {
        const x = Phaser.Math.Between(0, 800);
        const y = Phaser.Math.Between(0, 200);
        new Ball(this.scene as GameScene, x, y, this);
    }
}
