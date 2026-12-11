import Phaser from 'phaser';
import type GameScene from '../scene/GameScene';
import type Player from './Player';

export const BALL_SCALE = 0.025;         // antes 0.04
export const MAX_BALLS_PER_PLAYER = 5;   // limite de bolas de cada jogador
export const MAX_BALLS_TOTAL = 20;       // limite de bolas somando todos os jogadores

export default class Ball extends Phaser.Physics.Arcade.Sprite {
    owner: Player;
    private playerCollider: Phaser.Physics.Arcade.Collider;
    private groundCollider: Phaser.Physics.Arcade.Collider;

    constructor(scene: GameScene, x: number, y: number, player: Player) {
        super(scene, x, y, 'ball');
        this.owner = player;
        scene.add.existing(this);
        scene.physics.world.enable(this);

        this.setCollideWorldBounds(true);
        this.setScale(BALL_SCALE);
        this.setBounce(1);
        // A bola é empurrada na direção em que o personagem está virado
        this.playerCollider = scene.physics.add.collider(player, this, () => {
            this.setVelocityX(200 * player.direction);
        });
        this.groundCollider = scene.physics.add.collider(this, scene.ground);
    }

    // Remove também os colisores, para a bola não continuar existindo na física
    destroy(fromScene?: boolean): void {
        this.scene.physics.world.removeCollider(this.playerCollider);
        this.scene.physics.world.removeCollider(this.groundCollider);
        super.destroy(fromScene);
    }
}
