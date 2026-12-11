import Phaser from 'phaser';
import { DEFAULT_SPRITE, runAnimKey } from '../sprites';

export interface SpriteInfo {
    startX: number;
    endX: number;
    direction: number;
}

export default class Dino extends Phaser.Physics.Arcade.Sprite {
    spriteKey: string = DEFAULT_SPRITE;

    constructor(scene: Phaser.Scene, x: number, y: number, spriteKey: string = DEFAULT_SPRITE) {
        super(scene, x, y, spriteKey);
        scene.add.existing(this);
        scene.physics.world.enable(this);
        this.setScale(2);
        this.setBounce(0.4);
        this.setCollideWorldBounds(true);
        this.setSpriteKey(spriteKey);
    }

    // Troca a aparência do personagem sem recriar o objeto
    setSpriteKey(spriteKey: string): void {
        this.spriteKey = spriteKey;
        this.setTexture(spriteKey);
        this.anims.play(runAnimKey(spriteKey));
    }

    jump(): void {
        this.setVelocityY(-300);
    }

    update(info: SpriteInfo): void {
        this.setVelocityX(50 * info.direction);

        if (info.direction === 1 && this.x >= info.endX) {
            info.direction = -1;
            this.flipX = true;
        } else if (info.direction === -1 && this.x <= info.startX) {
            info.direction = 1;
            this.flipX = false;
        }
    }
}
