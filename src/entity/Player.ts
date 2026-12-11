import Phaser from 'phaser';
import type GameScene from '../scene/GameScene';
import Speech from './Speech';
import Ball, { MAX_BALLS_PER_PLAYER, MAX_BALLS_TOTAL } from './Ball';
import { BODY_COLORS, BODY_SHAPES, FACES, bodyKey, handKey } from '../shapes';
import type { Gesture } from '../shapes';
import { gestureFromScore, DEFAULT_GESTURE } from '../gestures';
import { moodFromScore, MOOD_FACES } from '../moods';
import { analyzeSentiment } from '../sentiment';
import type { Appearance } from '../persistence';

// Limites horizontais do passeio do personagem (coordenadas da tela)
const PATROL = { startX: 50, endX: 750 };
const SPEED = 50;
const JUMP_VELOCITY = -300;

// Comportamento: transições sorteadas a cada frame com uma taxa por segundo (sem duração fixa)
const WALK_STOP_RATE = 0.6;    // chance por segundo de parar enquanto anda
const IDLE_START_RATE = 0.5;   // chance por segundo de voltar a andar enquanto parado
const IDLE_TURN_RATE = 0.2;    // chance por segundo de virar no lugar enquanto parado
const FACE_CHANGE_RATE = 0.05; // chance por segundo de trocar de rosto em silêncio (~20 s em média)
const ACCEL = 4;               // quão rápido a velocidade converge para o alvo (por segundo)
const MOVING_THRESHOLD = 5;

// Visual
const BODY_SCALE = 0.6;       // corpo 80px -> 48px
const BODY_SIZE = 48;         // tamanho do corpo para a colisão
const FACE_SCALE = 0.6;
const HAND_SCALE = 0.5;
const HAND_OFFSET_X = 32;
const HAND_OFFSET_Y = 6;
const FACE_OFFSET_Y = -2;

// Sem mensagens por esse tempo (segundos), o personagem sai do overlay
export const INACTIVITY_LIMIT_S = 20 * 60;
const FADE_OUT_MS = 1000;

// Fala
const TALK_DURATION_MS = 8000;
const GESTURE_MIN_MS = 400;   // intervalo mínimo entre trocas da mão direita
const GESTURE_RANGE_MS = 500;

type State = 'idle' | 'walk';

function pick<T>(items: readonly T[]): T {
    return items[Phaser.Math.Between(0, items.length - 1)];
}

// Bolinha branca gerada em código, usada pelas partículas de entrada
function ensureSparkTexture(scene: Phaser.Scene): void {
    if (scene.textures.exists('spark')) return;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1).fillCircle(4, 4, 4);
    g.generateTexture('spark', 8, 8);
    g.destroy();
}

// Personagem do chat, montado com as peças da pasta Shapes:
// corpo colorido, rosto e duas mãos. Anda, para, pula, troca de rosto e gesticula
// conforme o sentimento da mensagem.
export default class Player extends Phaser.GameObjects.Container {
    color: string;
    shape: string;
    direction: number = 1;
    state: State = 'walk';
    vx: number = 0;
    time: number = 0;
    talking: boolean = false;
    talkUntil: number = 0;
    talkTimer: number = 0;
    lastActiveAt: number = 0; // tempo (s) da última mensagem
    mainGesture: Gesture = DEFAULT_GESTURE;
    leftGesture: Gesture = DEFAULT_GESTURE;
    rightGesture: Gesture = DEFAULT_GESTURE;
    restFace: string;

    bodyImage: Phaser.GameObjects.Image;
    faceImage: Phaser.GameObjects.Image;
    handL: Phaser.GameObjects.Image;
    handR: Phaser.GameObjects.Image;
    speech: Speech;
    username: Phaser.GameObjects.Text;
    groundCollider: Phaser.Physics.Arcade.Collider;

    // saved: aparência restaurada de uma sessão anterior; sem ela, o personagem é sorteado
    constructor(scene: GameScene, username: string, saved?: Appearance) {
        super(scene, Phaser.Math.Between(50, 750), Phaser.Math.Between(0, 200));
        scene.add.existing(this);

        this.color = saved?.color ?? pick(BODY_COLORS);
        this.shape = saved?.shape ?? pick(BODY_SHAPES);

        // Ordem: mãos atrás do corpo, rosto por cima
        this.handL = scene.add.image(-HAND_OFFSET_X, HAND_OFFSET_Y, handKey(this.color, DEFAULT_GESTURE)).setScale(HAND_SCALE);
        this.handR = scene.add.image(HAND_OFFSET_X, HAND_OFFSET_Y, handKey(this.color, DEFAULT_GESTURE)).setScale(HAND_SCALE);
        this.bodyImage = scene.add.image(0, 0, bodyKey(this.color, this.shape)).setScale(BODY_SCALE);
        this.restFace = saved?.face ?? pick(FACES);
        this.faceImage = scene.add.image(0, FACE_OFFSET_Y, this.restFace).setScale(FACE_SCALE);
        this.add([this.handL, this.handR, this.bodyImage, this.faceImage]);

        scene.physics.add.existing(this);
        this.arcade
            .setSize(BODY_SIZE, BODY_SIZE)
            .setOffset(-BODY_SIZE / 2, -BODY_SIZE / 2)
            .setBounce(0.4, 0.4)
            .setCollideWorldBounds(true);
        this.groundCollider = scene.physics.add.collider(this, scene.ground);

        this.speech = new Speech(scene, this.x, this.y, '');
        this.username = scene.add.text(this.x, this.y - 15, username, { fontSize: '12px', color: '#FFF', fontFamily: 'Georgia,serif' });
        // Personagens restaurados já estavam no overlay, então não há efeito de entrada
        if (!saved) this.playSpawnEffect();
    }

    // Explosão de faíscas quando o personagem aparece, para não surgir do nada
    private playSpawnEffect(): void {
        ensureSparkTexture(this.scene);
        const emitter = this.scene.add.particles(this.x, this.y, 'spark', {
            speed: { min: 60, max: 140 },
            angle: { min: 0, max: 360 },
            scale: { start: 1, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 500,
            blendMode: 'ADD',
            emitting: false
        });
        emitter.explode(16);
        this.scene.time.delayedCall(600, () => emitter.destroy());
    }

    // Corpo físico do container (o tipo do Phaser não expõe body aqui)
    private get arcade(): Phaser.Physics.Arcade.Body {
        return (this as unknown as { body: Phaser.Physics.Arcade.Body }).body;
    }

    setColor(color: string): void {
        this.color = color;
        this.bodyImage.setTexture(bodyKey(this.color, this.shape));
        this.refreshHands();
    }

    setShape(shape: string): void {
        this.shape = shape;
        this.bodyImage.setTexture(bodyKey(this.color, this.shape));
    }

    jump(): void {
        this.arcade.setVelocityY(JUMP_VELOCITY);
    }

    isInactive(limitSeconds: number): boolean {
        return this.time - this.lastActiveAt >= limitSeconds;
    }

    // Some aos poucos e libera o colisor, a fala e o nome
    fadeOut(): void {
        this.scene.physics.world.removeCollider(this.groundCollider);
        this.scene.tweens.add({
            targets: [this, this.speech, this.username],
            alpha: 0,
            duration: FADE_OUT_MS,
            onComplete: () => {
                this.speech.destroy();
                this.username.destroy();
                this.destroy();
            }
        });
    }

    handleMessage(message: string): void {
        this.lastActiveAt = this.time;
        this.speech.setMessage(message);
        this.speech.show();
        this.talkUntil = this.time + TALK_DURATION_MS / 1000;

        if (message.startsWith('!cor ')) {
            const color = message.slice('!cor '.length).trim().toLowerCase();
            if ((BODY_COLORS as readonly string[]).includes(color)) {
                this.setColor(color);
            }
        } else if (message.startsWith('!forma ')) {
            const shape = message.slice('!forma '.length).trim().toLowerCase();
            if ((BODY_SHAPES as readonly string[]).includes(shape)) {
                this.setShape(shape);
            }
        } else if (message === '!jump') {
            this.jump();
        } else if (message === '!ball') {
            this.throwBall();
        }

        // Enquanto a análise não termina, as mãos ficam no padrão
        this.startTalking(DEFAULT_GESTURE);

        // A análise é assíncrona; gesto e rosto só mudam se ainda estiver falando
        analyzeSentiment(message)
            .then(({ score }) => {
                if (!this.talking) return;

                this.setMainGesture(gestureFromScore(score));

                const mood = moodFromScore(score);
                if (mood) {
                    this.setFace(pick(MOOD_FACES[mood]));
                }
            })
            .catch(err => console.warn('Análise de sentimento falhou:', err));
    }

    // delta: tempo desde o último frame, em milissegundos
    update(delta: number): void {
        const dt = delta / 1000;
        this.time += dt;

        if (this.talking && this.time >= this.talkUntil) {
            this.stopTalking();
            this.speech.hide();
            this.setFace(this.restFace);
        } else if (!this.talking && Math.random() < FACE_CHANGE_RATE * dt) {
            // Às vezes, em silêncio, troca para outro rosto de repouso
            this.restFace = pick(FACES.filter(f => f !== this.restFace));
            this.setFace(this.restFace);
        }

        this.updateBehavior(dt);
        this.updateMovement(dt);
        this.updateGesticulation(delta);
        this.updatePose();

        this.speech.update(this.x, this.y);
        this.username.x = this.x - 20;
        this.username.y = this.y - 40;
    }

    // Decide de forma aleatória e por frame se muda de estado
    private updateBehavior(dt: number): void {
        if (this.state === 'walk') {
            if (Math.random() < WALK_STOP_RATE * dt) {
                this.state = 'idle';
            }
        } else {
            if (Math.random() < IDLE_TURN_RATE * dt) {
                this.direction = -this.direction;
            }
            if (Math.random() < IDLE_START_RATE * dt) {
                this.state = 'walk';
            }
        }
    }

    // Velocidade converge para o alvo (andando ou zero): acelera e freia aos poucos
    private updateMovement(dt: number): void {
        const target = this.state === 'walk' ? SPEED * this.direction : 0;
        this.vx += (target - this.vx) * Math.min(1, ACCEL * dt);
        this.arcade.setVelocityX(this.vx);

        // Bate nas pontas do passeio e volta
        if (this.direction === 1 && this.x >= PATROL.endX) {
            this.direction = -1;
        } else if (this.direction === -1 && this.x <= PATROL.startX) {
            this.direction = 1;
        }
    }

    // Troca o rosto com um pequeno "encolher e crescer", para parecer natural
    private setFace(key: string): void {
        if (this.faceImage.texture.key === key) return;

        this.scene.tweens.killTweensOf(this.faceImage);
        this.scene.tweens.add({
            targets: this.faceImage,
            scaleX: 0,
            scaleY: 0,
            duration: 90,
            ease: 'Quad.easeIn',
            onComplete: () => {
                this.faceImage.setTexture(key);
                this.scene.tweens.add({
                    targets: this.faceImage,
                    scaleX: FACE_SCALE,
                    scaleY: FACE_SCALE,
                    duration: 160,
                    ease: 'Back.easeOut'
                });
            }
        });
    }

    // Respiração, quique ao andar e balanço das mãos
    private updatePose(): void {
        const moving = Math.abs(this.vx) > MOVING_THRESHOLD;
        const breath = Math.sin(this.time * 3) * 0.02;
        const bob = moving ? -Math.abs(Math.sin(this.time * 12)) * 2 : 0;

        this.bodyImage.setScale(BODY_SCALE * (1 + breath), BODY_SCALE * (1 - breath));
        this.bodyImage.y = bob;
        this.faceImage.y = FACE_OFFSET_Y + bob;

        if (this.talking) {
            this.handL.rotation = Math.sin(this.time * 9) * 0.35;
            this.handR.rotation = Math.sin(this.time * 9 + Math.PI) * 0.35;
        } else {
            const sway = Math.sin(this.time * 2) * 0.05;
            this.handL.rotation = sway;
            this.handR.rotation = -sway;
        }
    }

    // Enquanto fala, a mão direita alterna entre o gesto do sentimento e a mão aberta padrão
    private updateGesticulation(delta: number): void {
        if (!this.talking) return;

        this.talkTimer -= delta;
        if (this.talkTimer <= 0) {
            this.talkTimer = GESTURE_MIN_MS + Math.random() * GESTURE_RANGE_MS;
            this.rightGesture = Math.random() < 0.5 ? this.mainGesture : DEFAULT_GESTURE;
            this.refreshHands();
        }
    }

    private startTalking(gesture: Gesture): void {
        this.talking = true;
        this.talkTimer = 0;
        this.setMainGesture(gesture);
    }

    private stopTalking(): void {
        this.talking = false;
        this.setMainGesture(DEFAULT_GESTURE);
    }

    // Define o gesto do sentimento para as duas mãos
    private setMainGesture(gesture: Gesture): void {
        this.mainGesture = gesture;
        this.leftGesture = gesture;
        this.rightGesture = gesture;
        this.refreshHands();
    }

    private refreshHands(): void {
        this.handL.setTexture(handKey(this.color, this.leftGesture));
        this.handR.setTexture(handKey(this.color, this.rightGesture));
    }

    // Ao passar do limite, a bola mais antiga é removida (do jogador, depois do total)
    throwBall(): void {
        const scene = this.scene as GameScene;

        const own = scene.balls.filter(b => b.owner === this);
        if (own.length >= MAX_BALLS_PER_PLAYER) {
            scene.removeBall(own[0]);
        }
        if (scene.balls.length >= MAX_BALLS_TOTAL) {
            scene.removeBall(scene.balls[0]);
        }

        const x = Phaser.Math.Between(0, 800);
        const y = Phaser.Math.Between(0, 200);
        scene.balls.push(new Ball(scene, x, y, this));
    }
}
