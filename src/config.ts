import Phaser from 'phaser';
import GameScene from './scene/GameScene';

const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.WEBGL,
    scale: {
        mode: Phaser.Scale.FIT,
        parent: 'game',
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 1280,
        height: 720
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 200 },
            debug: false
        }
    },
    transparent: true,
    scene: [GameScene]
};

export default config;
