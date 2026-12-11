import Phaser from 'phaser';
import type GameScene from '../scene/GameScene';
import type Player from './Player';

export default class Ball extends Phaser.Physics.Arcade.Sprite {
    constructor(scene: GameScene, x: number, y: number, player: Player) {
        super(scene, x, y, 'ball');
        scene.add.existing(this);
        scene.physics.world.enable(this);

        this.setCollideWorldBounds(true);
        this.setScale(0.04);
        this.setBounce(1);
        scene.physics.add.collider(player, this, () => {
            const playerDirection = player.flipX ? 1 : -1;
            this.setVelocityX(-200 * playerDirection);
        });
        scene.physics.add.collider(this, scene.ground);
    }
}
