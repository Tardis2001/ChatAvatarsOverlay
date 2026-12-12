# ChatAvatarsOverlay

Overlay gratuito para streamers:Uma alternativa gratuita ao StreamAvatars.

---

## Como usar no OBS

1. No OBS, adicione uma fonte **Navegador** (Browser Source).
2. Cole a URL do overlay com o nome do seu canal:

```
https://tardis2001.github.io/ChatAvatarsOverlay/?canal=NOME_DO_CANAL
```

   Use o nome do canal sem aspas e sem `@`. Exemplo: `?canal=tardis_01`.

> **Sobre a URL:** `localhost:5173` só funciona enquanto `npm run dev` estiver rodando na sua máquina. Para usar sem deixar o servidor aberto, gere a versão de produção com `npm run build` e publique a pasta `dist/` em qualquer hospedagem estática (GitHub Pages, Netlify etc.). O `vite.config.ts` já usa `base: '/ChatAvatarsOverlay/'` no build, para o GitHub Pages em `usuario.github.io/ChatAvatarsOverlay/`. Se mudar o nome do repositório, ajuste esse `base`. O `index.html` da raiz não funciona na hospedagem, porque aponta para `/src/main.ts`, que só existe no dev server. Publique o conteúdo de `dist/`.


---

## Comandos do chat

Qualquer mensagem do chat faz o personagem de quem escreveu falar. Algumas mensagens são comandos.

| Mensagem | O que faz |
|---|---|
| `!cor <cor>` | Troca a cor do corpo e das mãos. Cores aceitas: `red`, `yellow`, `blue`, `green`, `pink`, `purple`. Exemplo: `!cor blue`. Outras cores são ignoradas. |
| `!forma <forma>` | Troca a forma do corpo. Formas aceitas: `circle`, `rhombus`, `square`, `squircle`. Exemplo: `!forma square`. Outras formas são ignoradas. |
| `!tamanho <p|m|g>` | Muda o tamanho do personagem: `p` (pequeno), `m` (padrão) ou `g` (grande). Exemplo: `!tamanho g`. O tamanho é salvo junto com a aparência. |
| `!dance` | O personagem dança por 3 segundos: pula, balança o corpo e agita as mãos. Enquanto dança, não anda. |
| `!sair` | O próprio usuário tira o personagem da tela, com fade-out, junto com as bolas dele. Se falar de novo, volta com um personagem novo. |
| `!jump` | O personagem pula. |
| `!remover <usuario>` | Só moderadores e o dono do canal. Tira da tela o personagem do usuário informado, com fade-out, junto com as bolas dele. Exemplo: `!remover tardis_01`. Se essa pessoa falar de novo, volta com um personagem novo. |
| `!ball` | Cria uma bola em uma posição aleatória do alto da tela. Ela cai, quica no chão e é rebatida quando bate no personagem. Cada jogador tem no máximo 5 bolas e o total do overlay é 20; ao passar do limite, a bola mais antiga é removida. |
| Qualquer outra mensagem | Abre um balão de fala com o texto, que fica 8 segundos na tela. Cada mensagem vira um balão novo, empilhado acima do nome do personagem. No máximo 3 balões por usuário: ao chegar um quarto, o mais antigo some. O balão tem largura máxima e corta mensagens longas em 3 linhas, com reticências. O gesto das mãos e o rosto mudam conforme o sentimento da mensagem (veja abaixo). |

O comando é lido exatamente como escrito: `!cor`, `!forma`, `!tamanho`, `!dance`, `!sair`, `!jump`, `!ball` e `!remover` precisam estar em minúsculas e sem texto extra. O nome da cor não diferencia maiúsculas.

Um personagem sai do overlay com um fade-out depois de 20 minutos sem mensagens do usuário, junto com as bolas que ele criou. Se o usuário voltar a falar, um novo personagem aparece em posição aleatória.

A cor, a forma e o rosto de cada personagem são salvos no navegador (`localStorage`). Ao recarregar a página, os personagens que falaram nos últimos 20 minutos voltam com a mesma aparência, em posição aleatória. As bolas não são salvas.

### Como o sentimento muda o personagem

A cada mensagem, a análise de sentimento (nlp.js, em português) dá uma pontuação. Ela escolhe o gesto e o rosto.

**Gestos das mãos**

| Pontuação | Gesto |
|---|---|
| 3 ou mais | Joinha (`thumb`) |
| 1 a 2 | Sinal de paz (`peace`) |
| 0 (neutro) | Mão aberta (`open`), que é o padrão |
| -1 a -2 | Apontando (`point`) |
| -3 ou menos | Punho fechado (`closed`) |

**Rostos**

| Pontuação | Humor | Rostos usados |
|---|---|---|
| Acima de 0 | Feliz | `face_a`, `face_c`, `face_k` |
| -1 a -2 | Triste | `face_i`, `face_j`, `face_b` |
| -3 ou menos | Bravo | `face_e`, `face_f` |
| 0 | Nenhum (mantém o rosto atual) | |

Enquanto o personagem fala, a mão direita alterna entre o gesto do sentimento e a mão aberta. Depois dos 8 segundos, as mãos voltam à mão aberta e o rosto volta ao de repouso.

A análise entende negação: "não gostei" dá pontuação negativa.

---

## Comportamento dos personagens

- **Entrada:** o personagem aparece no lugar aleatório da parte de cima da tela e cai no chão.
- **Andar e parar:** cada personagem alterna entre andar e ficar parado. As trocas são sorteadas a cada instante, com chances por segundo, então não há tempo fixo.
- **Virar:** às vezes vira no lugar enquanto está parado.
- **Velocidade:** acelera e freia aos poucos, em vez de mudar de velocidade de repente.
- **Rosto:** de vez em quando, em silêncio, troca para outro rosto de repouso.
- **Respiração:** o corpo tem um leve efeito de respiração.

Cada personagem nasce com uma cor e uma forma sorteadas: círculo, losango, quadrado ou squircle.

---

## Tecnologias

- **[Phaser 3.90](https://phaser.io/):** motor do jogo, que desenha a cena, as animações, a física e o canvas.
- **[TypeScript](https://www.typescriptlang.org/):** linguagem do código, com checagem de tipos.
- **[Vite 8](https://vitejs.dev/):** servidor de desenvolvimento com hot reload e build de produção.
- **[tmi.js](https://github.com/tmijs/tmi.js):** conexão com o chat da Twitch (IRC) e leitura das mensagens.
- **[nlp.js 4.x](https://github.com/axa-group/nlp.js):** análise de sentimento em português, offline. Usa os pacotes `@nlpjs/sentiment` e `@nlpjs/lang-pt`.

---

## Estrutura do projeto

```
index.html              página do overlay (carrega src/main.ts)
src/
  main.ts               cria o jogo do Phaser
  config.ts             configuração do Phaser (tamanho 800x600, escala FIT, física)
  twitch.ts             conexão com o chat e leitura do parâmetro ?canal=
  shapes.ts             cores, formas, gestos, rostos e lista de texturas
  gestures.ts           pontuação de sentimento -> gesto das mãos
  moods.ts              pontuação de sentimento -> humor -> rostos
  sentiment.ts          análise de sentimento com nlp.js
  scene/GameScene.ts    cena principal: chão, mensagens do chat e personagens
  entity/Player.ts      personagem: movimento, comandos, mãos, rosto e balão
  entity/Speech.ts      balão de fala desenhado com Graphics
  entity/Ball.ts        bola criada pelo comando !ball
public/assets/          imagens do jogo (bola, balão antigo e pasta Shapes)
```

---

## Scripts

Requer [Node.js](https://nodejs.org/) instalado.

```bash
npm install          # instala as dependências
npm run dev          # servidor de desenvolvimento com hot reload (http://localhost:5173)
npm run build        # checagem de tipos e build de produção em dist/
npm run preview      # serve a pasta dist/ para testar a versão de produção
npm run typecheck    # só a checagem de tipos
```

---

## Personalizando

- **Cores e formas:** `BODY_COLORS` e `BODY_SHAPES` em [src/shapes.ts](src/shapes.ts). As peças precisam existir em `public/assets/Shapes/` com os nomes `<cor>_body_<forma>.png` e `<cor>_hand_<gesto>.png`. A cor amarela usa `hand_yellow_<gesto>.png`.
- **Gestos:** a relação pontuação -> gesto fica em [src/gestures.ts](src/gestures.ts).
- **Rostos e humores:** em [src/moods.ts](src/moods.ts). `MOOD_FACES` lista os rostos de cada humor.
- **Palavras da análise:** `EXTRA_WORDS` em [src/sentiment.ts](src/sentiment.ts) acrescenta palavras ao léxico do nlp.js, com pesos na escala AFINN (de -5 a 5).
- **Chão:** a zona invisível que sustenta os personagens está em `createGround()` em [src/scene/GameScene.ts](src/scene/GameScene.ts).
- **Limites do balão (máximo de balões, largura e linhas):** as constantes no topo de [src/entity/Speech.ts](src/entity/Speech.ts) e em [src/entity/Player.ts](src/entity/Player.ts).
- **Velocidade, chances e tempo do balão:** as constantes no topo de [src/entity/Player.ts](src/entity/Player.ts).

## Testes e lint

```bash
npm test         # roda os testes (Vitest), sem navegador
npm run lint     # ESLint com suporte a TypeScript
npm run build    # typecheck + build de produção
```
