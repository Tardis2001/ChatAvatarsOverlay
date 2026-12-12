import Phaser from 'phaser';
import type { ChatUserstate } from 'tmi.js';
import TwitchClient from '../twitch';
import type { MessageHandler } from '../twitch';
import Player, { INACTIVITY_LIMIT_S } from '../entity/Player';
import Ball from '../entity/Ball';
import { shapeTextures } from '../shapes';
import { loadPlayers, savePlayer, forgetPlayer } from '../persistence';

// Moderadores e o dono do canal (badge de broadcaster) podem usar comandos de moderação
function isModerator(userstate: ChatUserstate): boolean {
    return Boolean(userstate.mod || userstate.badges?.moderator || userstate.badges?.broadcaster);
}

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
        this.restorePlayers();
        this.client.connect();
        this.client.onMessage(this.handleMessage.bind(this) as MessageHandler);
    }

    update(_time: number, delta: number): void {
        for (const username in this.players) {
            const player = this.players[username];
            if (player.isInactive(INACTIVITY_LIMIT_S)) {
                this.removePlayer(username);
            } else {
                player.update(delta);
            }
        }
    }

    // Tira o personagem e as bolas dele; se o usuário voltar a falar, um novo personagem é criado
    removePlayer(username: string): void {
        const player = this.players[username];
        delete this.players[username];
        forgetPlayer(username);

        this.balls.filter(b => b.owner === player).forEach(b => this.removeBall(b));
        player.fadeOut();
    }

    handleMessage(channel: string, userstate: ChatUserstate, message: string | undefined, _self: boolean): void {
        if (typeof message !== 'undefined' && userstate.username) {
            const username = userstate.username;

            // !sair: o próprio usuário tira o personagem da tela
            if (message.trim() === '!sair') {
                if (this.players[username]) this.removePlayer(username);
                return;
            }

            if (!this.players[username]) {
                this.players[username] = new Player(this, username);
            }

            const player = this.players[username];
            player.handleMessage(message);

            savePlayer(username, {
                color: player.color,
                shape: player.shape,
                face: player.restFace,
                size: player.sizeKey,
                lastActive: Date.now()
            });

            // Comando de moderação, só para moderadores e o dono do canal
            if (message.startsWith('!remover ') && isModerator(userstate)) {
                const target = message.slice('!remover '.length).trim().replace(/^@/, '').toLowerCase();
                if (this.players[target]) {
                    this.removePlayer(target);
                }
            }
        }
    }

    // Recria os personagens salvos no navegador, se ainda estiverem dentro do limite de inatividade
    restorePlayers(): void {
        const now = Date.now();
        const saved = loadPlayers();

        for (const username in saved) {
            const data = saved[username];
            const elapsedS = (now - data.lastActive) / 1000;

            if (elapsedS >= INACTIVITY_LIMIT_S) {
                forgetPlayer(username);
                continue;
            }

            const player = new Player(this, username, data);
            // Continua a contagem de inatividade de onde parou antes do recarregamento
            player.lastActiveAt = player.time - elapsedS;
            this.players[username] = player;
        }
    }

    // Remove uma bola da cena e da lista de bolas
    removeBall(ball: Ball): void {
        const index = this.balls.indexOf(ball);
        if (index !== -1) this.balls.splice(index, 1);
        ball.destroy();
    }

    createGround(): void {
        // Chão invisível na parte de baixo da tela (y = 720). Zona de 20px com topo em y = 720.
        this.ground = this.add.zone(640, 730, 1280, 20);
        this.physics.add.existing(this.ground, true);
    }
}
