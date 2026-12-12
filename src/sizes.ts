// Tamanhos do personagem, escolhidos pelo comando !tamanho <p|m|g>
// (escala relativa ao tamanho padrão, que é 1)
export const SIZE_SCALES = { p: 0.7, m: 1, g: 1.5 } as const;

export type SizeKey = keyof typeof SIZE_SCALES;

export function isSizeKey(value: unknown): value is SizeKey {
    return typeof value === 'string' && Object.keys(SIZE_SCALES).includes(value);
}
