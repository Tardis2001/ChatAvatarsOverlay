// Humor escolhido pela polaridade da mensagem (nlp.js) e os rostos da pasta Shapes que combinam com ele.
// Os rostos foram escolhidos olhando a aparência de cada arquivo; ajuste aqui se algum não combinar.

export type Mood = 'happy' | 'sad' | 'angry';

export const MOOD_FACES: Record<Mood, string[]> = {
    happy: ['face_a', 'face_c', 'face_k'],
    sad: ['face_i', 'face_j', 'face_b'],
    angry: ['face_e', 'face_f']
};

// Converte a pontuação de sentimento em humor. Neutro (0) não troca o rosto.
export function moodFromScore(score: number): Mood | null {
    if (score > 0) return 'happy';
    if (score <= -3) return 'angry';
    if (score < 0) return 'sad';
    return null;
}
