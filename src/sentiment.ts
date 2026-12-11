import { containerBootstrap } from '@nlpjs/core';
import { LangPt } from '@nlpjs/lang-pt';
import { SentimentAnalyzer } from '@nlpjs/sentiment';

export interface SentimentResult {
    score: number;
    vote: 'positive' | 'negative' | 'neutral';
}

// Palavras que o léxico do nlp.js não traz. Os valores seguem a escala AFINN (-5 a 5).
const EXTRA_WORDS: Record<string, number> = {
    triste: -2,
    tristeza: -2,
    raiva: -3,
    odeio: -3,
    medo: -2,
    chato: -2,
    chata: -2,
    bom: 2,
    boa: 2,
    amo: 3,
    adoro: 3,
    feliz: 3,
    haha: 1,
    hahaha: 1
};

// Forma mínima do analisador do nlp.js que usamos
interface Analyzer {
    process(input: { locale: string; utterance: string }): Promise<{ sentiment: SentimentResult }>;
}

let analyzerPromise: Promise<Analyzer> | null = null;

// Cria o analisador uma única vez (carregar o léxico tem um custo)
function getAnalyzer(): Promise<Analyzer> {
    if (!analyzerPromise) {
        analyzerPromise = (async () => {
            const container = await containerBootstrap();
            container.use(LangPt);

            const dictionary = container.get('sentiment-pt');
            // Os tokens chegam sem acento, então a negação "não" precisa entrar como "nao"
            dictionary.negations.words.push('nao');

            // Acrescenta as palavras extras já na forma radical que o analisador usa
            const stemmer = container.get('stemmer-pt');
            for (const [word, value] of Object.entries(EXTRA_WORDS)) {
                dictionary.afinn[stemmer.stem(word)] = value;
            }

            return new SentimentAnalyzer({ container });
        })();
    }
    return analyzerPromise;
}

// Analisa a polaridade de uma mensagem em português, offline
export async function analyzeSentiment(text: string): Promise<SentimentResult> {
    const analyzer = await getAnalyzer();
    const output = await analyzer.process({ locale: 'pt', utterance: text });
    return { score: output.sentiment.score, vote: output.sentiment.vote };
}
