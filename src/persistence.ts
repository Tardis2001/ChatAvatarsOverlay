import { BODY_COLORS, BODY_SHAPES, FACES } from './shapes';
import { isSizeKey } from './sizes';
import type { SizeKey } from './sizes';

// Aparência de um usuário do chat: cor do corpo, forma, rosto de repouso e tamanho
export interface Appearance {
    color: string;
    shape: string;
    face: string;
    size?: SizeKey; // ausente em dados antigos: usa o tamanho padrão
}

// Além da aparência, guarda quando o usuário falou pela última vez (epoch em ms)
export interface SavedPlayer extends Appearance {
    lastActive: number;
}

const KEY = 'chatAvatars.players';

function readAll(): Record<string, SavedPlayer> {
    try {
        const raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function isValid(p: Partial<SavedPlayer>): p is SavedPlayer {
    return (BODY_COLORS as readonly string[]).includes(p.color ?? '')
        && (BODY_SHAPES as readonly string[]).includes(p.shape ?? '')
        && (FACES as readonly string[]).includes(p.face ?? '')
        && (p.size === undefined || isSizeKey(p.size))
        && typeof p.lastActive === 'number';
}

// Só devolve entradas válidas, para um dado corrompido não quebrar o overlay
export function loadPlayers(): Record<string, SavedPlayer> {
    const all = readAll();
    const valid: Record<string, SavedPlayer> = {};
    for (const username in all) {
        if (isValid(all[username])) valid[username] = all[username];
    }
    return valid;
}

export function savePlayer(username: string, data: SavedPlayer): void {
    try {
        const all = readAll();
        all[username] = data;
        localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
        // Armazenamento indisponível: o overlay segue funcionando sem persistir
    }
}

export function forgetPlayer(username: string): void {
    try {
        const all = readAll();
        delete all[username];
        localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
        // Sem armazenamento, não há nada a apagar
    }
}
