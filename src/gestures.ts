import type { Gesture } from './shapes';

// Gesto de repouso das mãos (mão aberta). Também é o gesto de mensagens neutras.
export const DEFAULT_GESTURE: Gesture = 'open';

// Escolhe o gesto de acordo com a pontuação de sentimento (nlp.js)
export function gestureFromScore(score: number): Gesture {
    if (score >= 3) return 'thumb';   // muito positivo: joinha
    if (score > 0) return 'peace';    // positivo: sinal de paz
    if (score <= -3) return 'closed'; // muito negativo: punho fechado (raiva)
    if (score < 0) return 'point';    // negativo: apontando (reclamação, tristeza)
    return DEFAULT_GESTURE;           // neutro: mão aberta
}
