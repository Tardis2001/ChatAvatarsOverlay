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
        // A bola é empurrada na direção em que o personagem está virado
        scene.physics.add.collider(player, this, () => {
            this.setVelocityX(200 * player.direction);
        });
        scene.physics.add.collider(this, scene.ground);
    }
}
