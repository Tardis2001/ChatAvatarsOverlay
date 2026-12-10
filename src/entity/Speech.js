import Phaser from 'phaser'

const PADDING = 10;          // espaço interno entre o texto e a borda do balão
const RADIUS = 12;           // arredondamento dos cantos
const TAIL_HEIGHT = 14;      // altura da cauda triangular
const TAIL_HALF_WIDTH = 8;   // metade da largura da base da cauda
const MIN_WIDTH = 40;        // largura mínima do balão
const MAX_TEXT_WIDTH = 160;  // largura máxima do texto antes de quebrar a linha
const SCREEN_MARGIN = 8;     // distância mínima das bordas da tela
const BORDER_WIDTH = 2;
const BORDER_COLOR = 0x000000;
const FILL_COLOR = 0xffffff;

export default class Speech extends Phaser.GameObjects.Container {
    constructor(scene, x, y, message) {
        super(scene, x, y);
        scene.add.existing(this);

        // A origem do container é a ponta da cauda; o balão fica acima dela.
        this.graphics = scene.add.graphics();
        this.add(this.graphics);

        this.messageText = scene.add.text(0, 0, '', {
            fontSize: '14px',
            fill: '#000',
            fontFamily: 'Georgia,serif',
            align: 'center',
            wordWrap: { width: MAX_TEXT_WIDTH, useAdvancedWrap: true }
        }).setOrigin(0.5, 0.5);
        this.add(this.messageText);

        this.bubbleWidth = MIN_WIDTH;
        this.bubbleHeight = 0;

        this.setMessage(message);
        this.setVisible(false);
    }

    setMessage(message) {
        this.messageText.setText(message);
        this.redraw();
    }

    // Recalcula o tamanho do balão a partir do texto e o desenha de novo.
    redraw() {
        const width = Math.max(this.messageText.width + PADDING * 2, MIN_WIDTH);
        const height = this.messageText.height + PADDING * 2;
        this.bubbleWidth = width;
        this.bubbleHeight = height;

        const bodyTop = -TAIL_HEIGHT - height;
        const g = this.graphics;
        g.clear();
        g.lineStyle(BORDER_WIDTH, BORDER_COLOR, 1);

        // Cauda (desenhada antes para o corpo cobrir a emenda)
        g.fillStyle(FILL_COLOR, 1);
        g.fillTriangle(-TAIL_HALF_WIDTH, -TAIL_HEIGHT, TAIL_HALF_WIDTH, -TAIL_HEIGHT, 0, 0);
        g.strokeTriangle(-TAIL_HALF_WIDTH, -TAIL_HEIGHT, TAIL_HALF_WIDTH, -TAIL_HEIGHT, 0, 0);

        // Corpo: retângulo arredondado
        g.fillRoundedRect(-width / 2, bodyTop, width, height, RADIUS);
        g.strokeRoundedRect(-width / 2, bodyTop, width, height, RADIUS);

        this.messageText.setPosition(0, bodyTop + height / 2);
    }

    show() {
        this.setVisible(true);
    }

    hide() {
        this.setVisible(false);
    }

    // Segue o dino, mas mantém o balão dentro da tela (800x600 lógicos).
    update(x, y) {
        const half = this.bubbleWidth / 2;
        const screenW = this.scene.scale.width;
        const screenH = this.scene.scale.height;

        // Ponta da cauda logo acima da cabeça do dino (sprite com escala 2 = 48px, origem no centro)
        const targetX = x + 12;
        const targetY = y - 32;

        const minX = half + SCREEN_MARGIN;
        const maxX = screenW - half - SCREEN_MARGIN;
        const minY = this.bubbleHeight + TAIL_HEIGHT + SCREEN_MARGIN;
        const maxY = screenH - SCREEN_MARGIN;

        this.x = Phaser.Math.Clamp(targetX, minX, Math.max(minX, maxX));
        this.y = Phaser.Math.Clamp(targetY, minY, Math.max(minY, maxY));
    }
}
