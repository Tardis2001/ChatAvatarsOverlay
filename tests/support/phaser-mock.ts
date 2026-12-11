// Versão mínima do Phaser para testes em Node. Não desenha nada: só guarda o estado
// que a lógica do jogo lê (posição, textura, velocidade, tweens etc.).
// Assim os testes exercitam Player, Ball, Speech e GameScene sem abrir o navegador.

export const tweens: any[] = [];
export const removedColliders: unknown[] = [];

export function resetPhaserMock(): void {
    tweens.length = 0;
    removedColliders.length = 0;
}

class Body {
    velocityX = 0;
    velocityY = 0;
    setSize(): this { return this; }
    setOffset(): this { return this; }
    setBounce(): this { return this; }
    setCollideWorldBounds(): this { return this; }
    setVelocityX(v: number): this { this.velocityX = v; return this; }
    setVelocityY(v: number): this { this.velocityY = v; return this; }
}

class Collider {
    constructor(public a: unknown, public b: unknown, public callback?: () => void) {}
}

class Container {
    scene: any;
    x: number;
    y: number;
    visible = true;
    scale = 1;
    rotation = 0;
    destroyed = false;
    children: unknown[] = [];
    constructor(scene: any, x = 0, y = 0) {
        this.scene = scene;
        this.x = x;
        this.y = y;
    }
    add(items: unknown | unknown[]): this {
        this.children.push(...(Array.isArray(items) ? items : [items]));
        return this;
    }
    setVisible(v: boolean): this { this.visible = v; return this; }
    setScale(x: number): this { this.scale = x; return this; }
    setPosition(x: number, y: number): this { this.x = x; this.y = y; return this; }
    setOrigin(): this { return this; }
    destroy(): void { this.destroyed = true; }
}

class Image extends Container {
    texture: { key: string };
    constructor(scene: any, x: number, y: number, key: string) {
        super(scene, x, y);
        this.texture = { key };
    }
    setTexture(key: string): this { this.texture = { key }; return this; }
}

class Text extends Container {
    text: string;
    width: number;
    height = 16;
    constructor(scene: any, x: number, y: number, text: string) {
        super(scene, x, y);
        this.text = text;
        this.width = text.length * 8;
    }
    setText(text: string): this {
        this.text = text;
        this.width = text.length * 8;
        return this;
    }
}

class Graphics extends Container {
    clear(): this { return this; }
    lineStyle(): this { return this; }
    fillStyle(): this { return this; }
    fillTriangle(): this { return this; }
    strokeTriangle(): this { return this; }
    fillRoundedRect(): this { return this; }
    strokeRoundedRect(): this { return this; }
}

class Sprite extends Container {
    body: Body | null = null;
    setCollideWorldBounds(): this { return this; }
    setBounce(): this { return this; }
    setVelocityX(v: number): this {
        if (this.body) this.body.setVelocityX(v);
        return this;
    }
}

class Zone extends Container {}

class Scene {
    config: unknown;
    scale = { width: 800, height: 600 };
    add = {
        existing: (obj: unknown) => obj,
        image: (x: number, y: number, key: string) => new Image(this, x, y, key),
        text: (x: number, y: number, text: string) => new Text(this, x, y, text),
        graphics: () => new Graphics(this),
        zone: (x: number, y: number) => new Zone(this, x, y)
    };
    physics = {
        add: {
            existing: (obj: any, isStatic?: boolean) => {
                obj.body = new Body();
                obj.isStatic = !!isStatic;
                return obj;
            },
            collider: (a: unknown, b: unknown, cb?: () => void) => new Collider(a, b, cb)
        },
        world: {
            enable: (obj: any) => { obj.body = new Body(); },
            removeCollider: (c: unknown) => { removedColliders.push(c); }
        }
    };
    tweens = {
        // Guarda os tweens para o teste disparar onComplete quando quiser
        add: (config: any) => { tweens.push(config); return config; },
        killTweensOf: () => {}
    };
    constructor(config?: unknown) {
        this.config = config;
    }
}

const Phaser = {
    GameObjects: { Container, Image, Text, Graphics, Zone },
    Physics: { Arcade: { Sprite, Body } },
    Scene,
    Math: {
        Between: (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min,
        Clamp: (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)
    },
    WEBGL: 2,
    Scale: { FIT: 0, CENTER_BOTH: 0 }
};

export default Phaser;
