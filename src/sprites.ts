// Lista de sprites disponíveis no overlay.
// Para adicionar um novo: coloque o PNG em public/assets/ (folha 24x24, frame 0 parado e frames 1-4 de corrida)
// e adicione uma entrada abaixo. A chave é usada no comando do chat: !sprite <chave>
export interface SpriteDef {
    key: string;
    file: string;
}

export const SPRITES: SpriteDef[] = [
    { key: 'dino', file: 'assets/DinoSprite.png' },
    { key: 'cat', file: 'assets/CatSprite.png' },
    { key: 'slime', file: 'assets/SlimeSprite.png' }
];

export const FRAME_SIZE = { frameWidth: 24, frameHeight: 24 };

export const DEFAULT_SPRITE = 'dino';

export function runAnimKey(spriteKey: string): string {
    return `run-${spriteKey}`;
}
