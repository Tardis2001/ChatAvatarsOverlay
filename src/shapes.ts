// Peças dos personagens, vindas de public/assets/Shapes.
// Cada personagem = corpo (cor + forma) + rosto + duas mãos (mesma cor, gesto variável).

export const BODY_COLORS = ['red', 'yellow', 'blue', 'green', 'pink', 'purple'] as const;
export const BODY_SHAPES = ['circle', 'rhombus', 'square', 'squircle'] as const;
export const GESTURES = ['closed', 'open', 'peace', 'point', 'rock', 'thumb'] as const;
export const FACES: string[] = Array.from({ length: 12 }, (_, i) => `face_${String.fromCharCode(97 + i)}`);

export type Gesture = (typeof GESTURES)[number];

export function bodyKey(color: string, shape: string): string {
    return `${color}_body_${shape}`;
}

// A cor amarela usa o prefixo "hand_yellow_" nos arquivos, as outras usam "<cor>_hand_"
export function handKey(color: string, gesture: Gesture): string {
    return color === 'yellow' ? `hand_yellow_${gesture}` : `${color}_hand_${gesture}`;
}

// Lista de todas as texturas que o jogo precisa carregar
export function shapeTextures(): { key: string; file: string }[] {
    const keys: string[] = [];
    for (const color of BODY_COLORS) {
        for (const shape of BODY_SHAPES) keys.push(bodyKey(color, shape));
        for (const gesture of GESTURES) keys.push(handKey(color, gesture));
    }
    keys.push(...FACES);
    return keys.map(key => ({ key, file: `assets/Shapes/${key}.png` }));
}
