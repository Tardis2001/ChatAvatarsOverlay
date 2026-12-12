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
import { SIZE_SCALES, isSizeKey } from '../sizes';
import type { SizeKey } from '../sizes';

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

// Dança: duração do comando !dance, em segundos
const DANCE_DURATION_S = 3;

// Fala: cada balão fica na tela por TALK_DURATION_MS, e no máximo MAX_BUBBLES empilhados
const TALK_DURATION_MS = 8000;
const MAX_BUBBLES = 3;
const BUBBLE_GAP = 4;
const SCREEN_MARGIN = 8;
const NAME_OFFSET_Y = 26;     // distância do centro do boneco até a base da placa do nome (tamanho padrão)
const NAME_PAD_X = 5;         // espaço interno da placa do nome
const NAME_PAD_Y = 2;
const NAME_RADIUS = 4;
const NAME_FILL = 0xffffff;   // placa branca com texto preto, para contrastar com o fundo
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
// corpo colorido, rosto e duas mãos. Anda, para, pula, dança, troca de rosto e gesticula
// conforme o sentimento da mensagem.
export default class Player extends Phaser.GameObjects.Container {
    color: string;
    shape: string;
    sizeKey: SizeKey = 'm';
    direction: number = 1;
    state: State = 'walk';
    vx: number = 0;
    time: number = 0;
    talking: boolean = false;
    talkUntil: number = 0;
    talkTimer: number = 0;
    danceUntil: number = 0;   // tempo (s) em que a dança termina
    lastActiveAt: number = 0; // tempo (s) da última mensagem
    mainGesture: Gesture = DEFAULT_GESTURE;
    leftGesture: Gesture = DEFAULT_GESTURE;
    rightGesture: Gesture = DEFAULT_GESTURE;
    restFace: string;

    bodyImage: Phaser.GameObjects.Image;
    faceImage: Phaser.GameObjects.Image;
    handL: Phaser.GameObjects.Image;
    handR: Phaser.GameObjects.Image;
    speechLayer: Phaser.GameObjects.Container; // agrupa os balões para removê-los juntos
    bubbles: Speech[] = [];
    nameTag: Phaser.GameObjects.Container; // placa com o nome; a base fica acima do boneco
    nameGraphics: Phaser.GameObjects.Graphics;
    nameText: Phaser.GameObjects.Text;
    nameHeight: number = 0;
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
            .setBounce(0.4, 0.4)
            .setCollideWorldBounds(true);
        this.setSizeLevel(saved?.size ?? 'm');
        this.groundCollider = scene.physics.add.collider(this, scene.ground);

        this.speechLayer = scene.add.container(0, 0);
        // Placa com o nome centralizada acima do boneco
        this.nameTag = scene.add.container(this.x, this.nameY());
        this.nameGraphics = scene.add.graphics();
        this.nameText = scene.add.text(0, 0, username, { fontSize: '11px', color: '#000', fontFamily: 'Georgia,serif' })
            .setOrigin(0.5, 0.5);
        this.nameTag.add([this.nameGraphics, this.nameText]);
        this.drawNameTag();
        // Personagens restaurados já estavam no overlay, então não há efeito de entrada
        if (!saved) this.playSpawnEffect();
    }

    // Desenha a placa branca do tamanho do nome; a base fica na origem do container
    private drawNameTag(): void {
        const w = this.nameText.width + NAME_PAD_X * 2;
        const h = this.nameText.height + NAME_PAD_Y * 2;
        this.nameHeight = h;

        this.nameGraphics.clear();
        this.nameGraphics.fillStyle(NAME_FILL, 0.9);
        this.nameGraphics.fillRoundedRect(-w / 2, -h, w, h, NAME_RADIUS);
        this.nameText.setPosition(0, -h / 2);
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

    // Distância do centro do boneco até a base da placa do nome (acompanha o tamanho)
    private nameY(): number {
        return this.y - NAME_OFFSET_Y * SIZE_SCALES[this.sizeKey];
    }

    // Escala o boneco inteiro e o corpo físico junto, para o chão continuar encostando nos pés
    setSizeLevel(key: SizeKey): void {
        this.sizeKey = key;
        const scale = SIZE_SCALES[key];
        this.setScale(scale);
        const size = BODY_SIZE * scale;
        this.arcade.setSize(size, size).setOffset(-size / 2, -size / 2);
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

    // Dança por alguns segundos: para de andar, balança o corpo e agita as mãos
    dance(): void {
        this.danceUntil = this.time + DANCE_DURATION_S;
    }

    isDancing(): boolean {
        return this.time < this.danceUntil;
    }

    isInactive(limitSeconds: number): boolean {
        return this.time - this.lastActiveAt >= limitSeconds;
    }

    // Some aos poucos e libera o colisor, os balões e o nome
    fadeOut(): void {
        this.scene.physics.world.removeCollider(this.groundCollider);
        this.scene.tweens.add({
            targets: [this, this.speechLayer, this.nameTag],
            alpha: 0,
            duration: FADE_OUT_MS,
            onComplete: () => {
                this.speechLayer.destroy();
                this.nameTag.destroy();
                this.destroy();
            }
        });
    }

    // Cria um balão novo no topo da fila; se já houver MAX_BUBBLES, o mais antigo sai
    private addBubble(message: string): void {
        if (this.bubbles.length >= MAX_BUBBLES) {
            this.removeBubble(this.bubbles[0]);
        }

        const bubble = new Speech(this.scene, message);
        bubble.expiresAt = this.time + TALK_DURATION_MS / 1000;
        this.speechLayer.add(bubble);
        this.bubbles.push(bubble);
    }

    private removeBubble(bubble: Speech): void {
        this.bubbles = this.bubbles.filter(b => b !== bubble);
        this.scene.tweens.add({
            targets: bubble,
            alpha: 0,
            duration: 300,
            onComplete: () => bubble.destroy()
        });
    }

    private expireBubbles(): void {
        this.bubbles
            .filter(b => this.time >= b.expiresAt)
            .forEach(b => this.removeBubble(b));
    }

    // Empilha os balões acima do nome: o mais novo fica mais perto, os antigos sobem.
    // Se não houver espaço acima, o balão encosta no topo da tela.
    private layoutBubbles(): void {
        const screenW = this.scene.scale.width;
        const nameTop = this.nameY() - this.nameHeight;
        let bottom = nameTop - 2;

        for (let i = this.bubbles.length - 1; i >= 0; i--) {
            const bubble = this.bubbles[i];
            const half = bubble.bubbleWidth / 2;

            // Centraliza no personagem, mas mantém o balão dentro da tela
            const centerX = Phaser.Math.Clamp(this.x, half + SCREEN_MARGIN, screenW - half - SCREEN_MARGIN);
            const y = Math.max(bottom, bubble.totalHeight + SCREEN_MARGIN);

            bubble.setTail(this.x - centerX);
            bubble.setPosition(centerX, y);
            bottom = y - bubble.totalHeight - BUBBLE_GAP;
        }
    }

    handleMessage(message: string): void {
        this.lastActiveAt = this.time;
        this.addBubble(message);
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
        } else if (message.startsWith('!tamanho ')) {
            const size = message.slice('!tamanho '.length).trim().toLowerCase();
            if (isSizeKey(size)) {
                this.setSizeLevel(size);
            }
        } else if (message === '!dance') {
            this.dance();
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

        this.expireBubbles();
        this.layoutBubbles();
        this.nameTag.setPosition(this.x, this.nameY());
    }

    // Decide de forma aleatória e por frame se muda de estado (dançando, fica parado)
    private updateBehavior(dt: number): void {
        if (this.isDancing()) {
            this.state = 'idle';
            return;
        }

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

    // Respiração, quique ao andar, balanço das mãos e, quando dança, pulos e inclinação
    private updatePose(): void {
        const dancing = this.isDancing();
        const moving = Math.abs(this.vx) > MOVING_THRESHOLD;
        const breath = Math.sin(this.time * 3) * 0.02;
        const bob = dancing
            ? -Math.abs(Math.sin(this.time * 10)) * 6
            : moving ? -Math.abs(Math.sin(this.time * 12)) * 2 : 0;
        const tilt = dancing ? Math.sin(this.time * 10) * 0.25 : 0;

        this.bodyImage.setScale(BODY_SCALE * (1 + breath), BODY_SCALE * (1 - breath));
        this.bodyImage.y = bob;
        this.bodyImage.rotation = tilt;
        this.faceImage.y = FACE_OFFSET_Y + bob;
        this.faceImage.rotation = tilt;

        if (dancing) {
            this.handL.rotation = Math.sin(this.time * 10) * 1.2;
            this.handR.rotation = Math.sin(this.time * 10 + Math.PI) * 1.2;
        } else if (this.talking) {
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

        const x = Phaser.Math.Between(0, 1280);
        const y = Phaser.Math.Between(0, 200);
        scene.balls.push(new Ball(scene, x, y, this));
    }
}
