import Phaser from 'phaser';
import type GameScene from '../scene/GameScene';
import Speech from './Speech';
import Ball from './Ball';
import { SPRITES, DEFAULT_SPRITE, runAnimKey } from '../sprites';

// Limites horizontais do passeio do personagem (coordenadas da tela)
const PATROL = { startX: 50, endX: 750 };
const SPEED = 50;
const JUMP_VELOCITY = -300;

// Comportamento: as transições são sorteadas a cada frame com uma taxa por segundo,
// então não existe duração fixa. Anda e para de forma irregular.
const WALK_STOP_RATE = 0.6;   // chance por segundo de parar enquanto anda (~1,7 s em média)
const IDLE_START_RATE = 0.5;  // chance por segundo de voltar a andar enquanto parado (~2 s em média)
const IDLE_TURN_RATE = 0.2;   // chance por segundo de virar no lugar enquanto parado
const ACCEL = 4;              // quão rápido a velocidade converge para o alvo (por segundo)
const MOVING_THRESHOLD = 5;   // velocidade abaixo da qual o personagem é considerado parado

type State = 'idle' | 'walk';

// Um personagem do chat: sprite com comportamento próprio (anda, para, vira, pula),
// além de lançar bolas, mostrar o nome e o balão de fala.
export default class Player extends Phaser.Physics.Arcade.Sprite {
    spriteKey: string = DEFAULT_SPRITE;
    direction: number = 1;
    state: State = 'walk';
    vx: number = 0;          // velocidade horizontal atual (suavizada)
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

    // delta: tempo desde o último frame, em milissegundos
    update(delta: number): void {
        const dt = delta / 1000;
        this.updateBehavior(dt);
        this.updateMovement(dt);
        this.updateAnimation();

        this.speech.update(this.x, this.y);
        this.username.x = this.x - 20;
        this.username.y = this.y - 40;
    }

    // Decide, de forma aleatória e por frame, se muda de estado
    private updateBehavior(dt: number): void {
        if (this.state === 'walk') {
            if (Math.random() < WALK_STOP_RATE * dt) {
                this.state = 'idle';
            }
        } else {
            if (Math.random() < IDLE_TURN_RATE * dt) {
                this.setDirection(-this.direction);
            }
            if (Math.random() < IDLE_START_RATE * dt) {
                this.state = 'walk';
            }
        }
    }

    // Converge a velocidade para o alvo (andando ou zero), então acelera e freia aos poucos
    private updateMovement(dt: number): void {
        const target = this.state === 'walk' ? SPEED * this.direction : 0;
        this.vx += (target - this.vx) * Math.min(1, ACCEL * dt);
        this.setVelocityX(this.vx);

        // Bate nas pontas do passeio e volta
        if (this.direction === 1 && this.x >= PATROL.endX) {
            this.setDirection(-1);
        } else if (this.direction === -1 && this.x <= PATROL.startX) {
            this.setDirection(1);
        }
    }

    // Animação de corrida só quando se move; parado fica no frame 0
    private updateAnimation(): void {
        const moving = Math.abs(this.vx) > MOVING_THRESHOLD;
        if (moving && !this.anims.isPlaying) {
            this.anims.play(runAnimKey(this.spriteKey));
        } else if (!moving && this.anims.isPlaying) {
            this.anims.stop();
            this.setFrame(0);
        }
    }

    private setDirection(direction: number): void {
        this.direction = direction;
        this.flipX = direction < 0;
    }

    throwBall(): void {
        const x = Phaser.Math.Between(0, 800);
        const y = Phaser.Math.Between(0, 200);
        new Ball(this.scene as GameScene, x, y, this);
    }
}
