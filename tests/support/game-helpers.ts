import GameScene from '../../src/scene/GameScene';
import Player from '../../src/entity/Player';

// Cena do jogo com o Phaser simulado; útil para criar personagens e bolas nos testes.
export function createScene(): GameScene {
    return new GameScene();
}

export function createPlayer(scene: GameScene, username = 'viewer'): Player {
    return new Player(scene, username);
}

// Espera as promessas pendentes (análise de sentimento) terminarem
export function flushPromises(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 0));
}
