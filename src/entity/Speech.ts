import Phaser from 'phaser';

// Limites do balão (unidades do jogo: a tela tem 1280 de largura e o canvas escala com a janela)
export const BUBBLE_MAX_WIDTH = 220;  // largura máxima do balão
export const BUBBLE_MAX_LINES = 3;    // linhas de texto antes de cortar com reticências
export const BUBBLE_MAX_CHARS = 120;  // mensagens mais longas são cortadas antes de medir

const FONT_SIZE = 14;
const PADDING = 8;           // espaço interno entre o texto e a borda
const RADIUS = 10;           // arredondamento dos cantos
const TAIL_HEIGHT = 10;      // altura da cauda triangular
const TAIL_HALF_WIDTH = 7;   // metade da largura da base da cauda
const MIN_WIDTH = 40;        // largura mínima do balão
const BORDER_WIDTH = 2;
const BORDER_COLOR = 0x000000;
const FILL_COLOR = 0xffffff;

// Um balão de fala. A origem é a ponta da cauda; o balão fica acima dela.
export default class Speech extends Phaser.GameObjects.Container {
    expiresAt: number = 0; // tempo (s) em que o balão some

    private graphics: Phaser.GameObjects.Graphics;
    private messageText: Phaser.GameObjects.Text;
    private maxTextHeight: number;
    private tailX: number = 0; // posição da cauda em relação ao centro do balão
    bubbleWidth: number = MIN_WIDTH;
    bubbleHeight: number = 0;

    constructor(scene: Phaser.Scene, message: string) {
        super(scene, 0, 0);

        this.graphics = scene.add.graphics();
        this.messageText = scene.add.text(0, 0, '', {
            fontSize: `${FONT_SIZE}px`,
            color: '#000',
            fontFamily: 'Georgia,serif',
            align: 'center',
            wordWrap: { width: BUBBLE_MAX_WIDTH - PADDING * 2, useAdvancedWrap: true }
        }).setOrigin(0.5, 0.5);
        this.add([this.graphics, this.messageText]);

        // Altura de referência de BUBBLE_MAX_LINES linhas, para cortar o texto
        this.messageText.setText(Array(BUBBLE_MAX_LINES).fill('A').join('\n'));
        this.maxTextHeight = this.messageText.height;

        this.setMessage(message);
    }

    // Altura total ocupada na tela (balão + cauda)
    get totalHeight(): number {
        return this.bubbleHeight + TAIL_HEIGHT;
    }

    setMessage(message: string): void {
        this.messageText.setText(this.fitText(message.slice(0, BUBBLE_MAX_CHARS)));
        this.redraw();
    }

    // Move a cauda horizontalmente (usado para apontar para o personagem quando o balão é empurrado para a borda)
    setTail(offsetX: number): void {
        this.tailX = offsetX;
        this.redraw();
    }

    // Corta o texto com reticências até caber no número de linhas permitido
    private fitText(message: string): string {
        this.messageText.setText(message);
        if (this.messageText.height <= this.maxTextHeight) return message;

        let lo = 0;
        let hi = message.length;
        while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2);
            this.messageText.setText(message.slice(0, mid) + '…');
            if (this.messageText.height <= this.maxTextHeight) {
                lo = mid;
            } else {
                hi = mid - 1;
            }
        }
        return message.slice(0, lo) + '…';
    }

    // Recalcula o tamanho do balão a partir do texto e o desenha de novo
    private redraw(): void {
        const width = Math.max(this.messageText.width + PADDING * 2, MIN_WIDTH);
        const height = this.messageText.height + PADDING * 2;
        this.bubbleWidth = width;
        this.bubbleHeight = height;

        const bodyTop = -TAIL_HEIGHT - height;
        const tailX = Phaser.Math.Clamp(this.tailX, -width / 2 + RADIUS, width / 2 - RADIUS);

        const g = this.graphics;
        g.clear();
        g.lineStyle(BORDER_WIDTH, BORDER_COLOR, 1);

        // Cauda (desenhada antes para o corpo cobrir a emenda)
        g.fillStyle(FILL_COLOR, 1);
        g.fillTriangle(tailX - TAIL_HALF_WIDTH, -TAIL_HEIGHT, tailX + TAIL_HALF_WIDTH, -TAIL_HEIGHT, tailX, 0);
        g.strokeTriangle(tailX - TAIL_HALF_WIDTH, -TAIL_HEIGHT, tailX + TAIL_HALF_WIDTH, -TAIL_HEIGHT, tailX, 0);

        // Corpo: retângulo arredondado
        g.fillRoundedRect(-width / 2, bodyTop, width, height, RADIUS);
        g.strokeRoundedRect(-width / 2, bodyTop, width, height, RADIUS);

        this.messageText.setPosition(0, bodyTop + height / 2);
    }
}
