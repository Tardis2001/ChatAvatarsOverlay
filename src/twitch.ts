import { Client } from 'tmi.js';
import type { ChatUserstate } from 'tmi.js';

export type MessageHandler = (
    channel: string,
    userstate: ChatUserstate,
    message: string,
    self: boolean
) => void;

// O canal é informado pela URL: ?canal=nome_do_canal
const params = new URLSearchParams(location.search);

export default class TwitchClient {
    private client: Client;

    constructor() {
        this.client = new Client({
            connection: {
                secure: true,
                reconnect: true
            },
            channels: [params.get('canal') ?? '']
        });
    }

    connect(): void {
        this.client.connect().catch(err => console.error('Twitch:', err));
    }

    onMessage(callback: MessageHandler): void {
        this.client.on('message', callback);
    }
}
