# Decisões do projeto

Registro do que foi decidido e **por quê**, para não precisar rediscutir depois.

## Objetivo

App para treinar o ouvido e tirar músicas de roda de samba no violão e no cavaquinho, reconhecendo a **função de cada acorde no campo harmônico** (I, IIm, V7, VIm…), em qualquer tom.

**Escopo da primeira versão: opção A.** O app toca um acorde ou uma progressão e você responde qual é o grau.
Ficam para depois: **B** (o app ouve você tocar pelo microfone) e **C** (analisar uma música gravada).

## Premissas

- Só uma pessoa usa, como ferramenta pessoal de estudo.
- Uso principal no celular, com o instrumento na mão.
- Sem prazo; o app vai sendo construído aos poucos, aprendendo junto.

## Decisões

| Decisão | Escolha | Por quê | Reversível? |
|---|---|---|---|
| Tipo de app | Site instalável (PWA) | Abre por link no celular, pode ir para a tela inicial e funcionar sem internet; não precisa de loja | Médio |
| Código | TypeScript + React + Vite | Muito material de estudo; os tipos acusam erros na teoria musical antes de rodar | Médio |
| Som | Amostras gravadas de violão (ex.: `smplr`), com som sintetizado de reserva | Treinar com timbre real de instrumento | Fácil |
| Teoria musical | Tonal.js para notas e intervalos; campo harmônico, graus e progressões escritos no projeto | Grafia certa (Si♭, não Lá♯) e o coração do app fica sob nosso controle | Médio |
| Progresso | Salvo no próprio navegador (`localStorage`) | Sem servidor, sem login, sem custo | Fácil |
| Hospedagem | Netlify (GitHub Pages continua configurado) | Gratuito, publica a cada push. Entrou porque as publicações pelo GitHub Actions ficaram presas na fila sem máquina para rodar | Fácil |

### Teoria: como o campo harmônico é calculado (Etapa 1)

- Os acordes **não são decorados numa tabela**: o código empilha terças sobre a escala do tom e descobre a qualidade de cada acorde (maior, menor, 7, 7M, m7(b5)...) pelos intervalos. Assim todo tom sai correto pelo mesmo cálculo.
- **Três escalas:** maior, menor natural e menor harmônico. O menor harmônico entra porque é dele que vem o **V7** do tom menor (E7 em Lá menor), o acorde que mais aparece no samba em tom menor.
- **Cifra brasileira:** `7M`, `m7(b5)`, `°`. Graus em romano com a qualidade junto, como se fala na roda: `IIm7`, `V7`, `♭VII7`.
- **Tons escolhidos** (grafia com menos acidentes): maiores C, D♭, D, E♭, E, F, F♯, G, A♭, A, B♭, B; menores C, C♯, D, E♭, E, F, F♯, G, G♯, A, B♭, B.
- **Testes automáticos** conferem os 12 tons nas três escalas, incluindo a grafia (Si♭ em Fá maior, Mi♯ em Fá♯ maior). Eles rodam antes de cada publicação; se falharem, o site não é atualizado.

### Som (Etapa 2)

- **Violão de náilon** do banco de sons FluidR3 (licença MIT), carregado pela biblioteca `smplr` na primeira vez que algo toca. Se não carregar em 10 segundos (sem internet, por exemplo), entra um **som sintetizado** de corda dedilhada, e a tela avisa qual está em uso.
- **Disposição dos acordes como no violão:** fundamental no baixo (entre Mi2 e Ré♯3) e as outras notas por cima, com um pequeno atraso entre elas, como numa batida.
- **Cadência de referência:** I – IV – V7 – I. No tom menor o V7 vem do menor harmônico (Am – Dm – E7 – Am).
- **Celular:** o áudio só é liberado depois de um toque na tela; no iPhone pedimos ao Safari para tratar o som como mídia, para tocar mesmo no modo silencioso (iOS 16.4 ou mais novo).

### Treino (Etapa 3)

- **Rodada:** o app toca a cadência do tom, uma pausa e o acorde-alvo; você escolhe o grau. Ao errar, dá para ouvir lado a lado a sua resposta e a certa.
- **Níveis:** 1 = I, IV, V7 · 2 = + IIm e VIm (a "volta" I–VIm–IIm–V7) · 3 = todos. No tom menor: 1 = Im, IVm, V7 · 2 = + ♭VI e ♭VII · 3 = todos.
- **O V sempre toca como V7**, porque é assim que aparece no samba. No tom menor a base é a escala natural e o V7 vem do menor harmônico.
- **Tom sorteado a cada rodada** (padrão) ou fixo. Com tom fixo, a cadência só toca na primeira rodada; os botões "Acorde" e "Tom + acorde" repetem quando quiser.
- O mesmo grau não sai duas vezes seguidas no mesmo tom, para não dar para "adivinhar".
- Mudar um ajuste recomeça o treino e zera o placar.

### Progressões (Etapa 4)

- **Exercício:** cadência do tom, pausa, uma progressão de 3 ou 4 acordes; você escolhe qual progressão ouviu. Depois mostra os acordes no tom, uma dica do que ouvir e deixa comparar com a sua resposta.
- **6 progressões em tom maior:** a volta (I–VIm–IIm–V7), sobe pro IV (I–I7–IV–I), ida ao relativo menor (I–III7–VIm), II7–V7 (I–II7–V7–I), VI7 pro IIm (I–VI7–IIm–V7) e IV menor (I–IV–IVm–I).
- Cada acorde é descrito pela distância até a tônica e pela qualidade, então a mesma progressão vale para os 12 tons.
- **Níveis:** 1 = as 3 mais diferentes entre si (volta, sobe pro IV, relativo) · 2 = + II7–V7 e VI7 pro IIm · 3 = todas.
- **Fica para depois:** progressões em tom menor.

### Cavaquinho

- **Escolha Violão / Cavaquinho** logo abaixo das abas, valendo para o app inteiro; o app lembra a escolha no próprio celular.
- **O banco de sons (FluidR3/General MIDI) não tem cavaquinho gravado.** Aproximamos com **violão de corda de aço** (o cavaco também é de aço) tocado só na região do cavaco. A tela avisa que é aproximado. Se aparecerem gravações de cavaquinho com licença livre, basta trocar a amostra.
- **Acordes no jeito do cavaco:** 4 notas juntas no agudo a partir do Ré4 (afinação Ré-Sol-Si-Ré), sem baixo, com batida mais rápida e som mais curto que o violão. Ex.: G → Ré4, Sol4, Si4, Ré5; G7 → Ré4, Fá4, Sol4, Si4.

### Cante e descubra: notas e tom (Etapa 7)

- **Detecção da nota cantada:** biblioteca `pitchy` (algoritmo McLeod), ~50 medições por segundo, só aceitando medições claras e com volume. A voz é analisada no próprio celular; o áudio não é guardado nem enviado.
- **Medições → notas:** desconta a afinação geral de quem canta (todo mundo um pouco acima ou abaixo do lá 440), suaviza com a mediana dos vizinhos (tira pulos de oitava) e descarta trechos curtos (escorregadas entre notas). Silêncios separam notas repetidas.
- **Tom provável:** compara o tempo em cada nota com os perfis de Krumhansl-Kessler dos 24 tons, com **peso extra para a última nota** (a melodia quase sempre termina na tônica). Mostra os 3 mais prováveis e **a pessoa escolhe**, porque tom maior e relativo menor costumam empatar.
- **Transposição:** cada nota vira "distância da tônica"; no tom escolhido a grafia sai certa. Graus contados a partir da escala maior (no menor aparecem ♭3, ♭6, ♭7).
- **iPhone:** enquanto grava, o áudio passa para o modo "tocar e gravar" (o modo de reprodução usado no silencioso bloqueia o microfone) e volta ao terminar.
- **Pode cantar com a letra:** o app acompanha a altura da voz nas vogais; consoantes são ruídos curtos ignorados. O "lá-lá-lá" só ajuda em sílabas rápidas na mesma nota.
- **Microfone bloqueado:** a mensagem de erro mostra os passos para o aparelho de quem usa (iPhone/Safari: "aA" → Ajustes do Site → Microfone; Android/Chrome: cadeado → Permissões), reconhece quando o app foi aberto dentro de outro aplicativo (Instagram, WhatsApp, app do Google…) e manda abrir no Safari ou Chrome, e avisa quando o microfone está ocupado por outro app.
- **Testado** com uma gravação sintética do "Parabéns pra você" (com vibrato e cantada 20 cents acima) entrando como microfone: as 12 notas e o tom (Dó maior) saíram certos. Ainda falta testar com voz de verdade.

### Cante e descubra: acordes (Etapa 8)

- **Trechos:** andamento estimado pelo começo das notas (ajustável com − / +), compasso 2/4 por padrão (3/4 e 4/4 disponíveis) e um acorde por compasso (ou meio, ou dois). Se a melodia começa antes do tempo forte (anacruse), testa cada começo possível e fica com o que encaixa melhor.
- **Escolha dos acordes:** em cada trecho, cada acorde possível do tom ganha pontos pelas notas da melodia que fazem parte dele (as longas e as do começo do trecho valem mais; notas de fora tiram um pouco). A sequência inteira é escolhida de uma vez (algoritmo de Viterbi), com bônus para caminhos comuns do samba (V7→I, IIm→V7, VI7→IIm, III7→VIm…) e para começar e terminar no I.
- **Acordes possíveis:** no maior, I, IIm, IIIm, IV, V7, VIm + dominantes secundárias (I7, II7, III7, VI7) e IVm, que só ganham quando a melodia canta a nota delas. No menor, Im, IIm7(b5), ♭III, IVm, V7, ♭VI, ♭VII7 e I7.
- **É um rascunho:** cada trecho mostra 2 alternativas para trocar com um toque, e o botão "melodia + acordes" toca tudo junto para conferir de ouvido.
- **Desenhos dos acordes (violão e cavaquinho):** calculados, não decorados. O app procura no braço a forma mais fácil: mais perto da cabeça, menos dedos (pestana conta como um, mas não pode passar por cima de corda solta), abertura de até 3 casas, cordas soltas só ajudando até a 3ª casa. No violão o baixo é sempre a fundamental e só as cordas graves podem ficar sem tocar; no cavaquinho as 4 cordas tocam. Os testes conferem as formas de sempre (C = x32010, Bm = x24432, cavaco C = 2012, F = 3213…).
- **Testado** com melodias simuladas no microfone: a volta saiu C | Am | Dm | G7 | C com os desenhos certos no cavaco, e o Parabéns em 3/4 saiu G7 | C | G7 | G7 | C.

### Progresso e uso sem internet (Etapa 6)

- **Progresso no celular** (`localStorage`): acertos por grau (separando tom maior e menor) e por progressão, contados pelo acorde que **tocou**. O cartão "Seu progresso" mostra uma barra por item e destaca onde você mais erra (só depois de o item aparecer 5 vezes). Dados corrompidos não travam o app: o progresso recomeça do zero. Botão para zerar.
- **App instalável e offline** com `vite-plugin-pwa`: guarda os arquivos do app na primeira visita e os sons de violão/cavaquinho na primeira vez que tocam (cache de até 1 ano); atualiza sozinho quando há versão nova. A aba Cantar não precisa de internet.
- **Ícone próprio** (instrumento + nota musical nas cores do app) no lugar do logotipo do Vite.
- **Testado** num celular simulado: com a internet desligada, o app abriu, o progresso continuou lá e violão e cavaquinho tocaram com os sons guardados.
- **Aviso do `npm audit`:** 4 avisos de gravidade moderada no `minimatch`, usado pelo gerador do modo offline só na hora de montar o site (não vai para o celular). A correção sugerida rebaixaria o plugin para uma versão antiga; fica como está até sair uma versão corrigida.

### Notas da melodia no braço (Etapa 9)

- Cada nota da melodia cantada mostra **corda e casa** no instrumento escolhido (padrão brasileiro: 1ª corda = a mais aguda). Tocando na nota (ou em ◀ ▶) ela soa e aparece no **braço desenhado**, com as próximas notas numeradas mais claras; o braço rola sozinho até a nota.
- **Posições escolhidas pela mão, não nota a nota:** o cálculo acompanha onde está o dedo indicador (alcança 3 casas à frente) e minimiza quanto a mão se desloca ao longo da melodia; prefere cordas soltas, as primeiras casas e dedos mais perto do indicador. Uma escala de Dó fica numa região só do braço em vez de "subir" pela 1ª corda.
- **Oitava:** se a voz for mais grave que o instrumento (comum no cavaquinho, que começa no Ré4), a melodia sobe uma oitava para caber no braço, e a tela avisa.
- **Testado** com o "Parabéns" cantado (microfone simulado): no violão Sol solto na 3ª corda, Lá na 3ª casa 2, Dó na 2ª casa 1, Si na 2ª solta; no cavaquinho, uma oitava acima, com o Ré na 1ª corda solta.

### Cifra com a letra (início da Etapa 10)

- **Letra colada:** reconhecer a letra cantada automaticamente erra muito com canto; a primeira versão usa a letra colada pela pessoa (fica guardada no celular). A letra automática vem depois, como rascunho para corrigir.
- **Sílabas:** separação silábica do português por regras (dígrafos nh/lh/ch/qu/gu juntos; rr/ss/sc separados; encontros como br/pl/tr juntos; ditongos juntos e hiatos separados).
- **Encaixe sílabas × notas** por programação dinâmica: uma sílaba por nota, mas aceitando melisma (sílaba esticada em várias notas) e elisão ("que_eu" numa nota só, mais barata quando uma palavra termina e a outra começa com vogal); pausas na voz ajudam a achar o começo de cada linha da letra.
- **Cifra:** "Tom: X" no topo e cada acorde em cima da sílaba onde ele **muda** (não repete o mesmo acorde); acordes colados não se sobrepõem. Tocando num acorde dá para movê-lo uma sílaba para cada lado. Botão para copiar a cifra em texto.

### Dicionário de acordes (Etapa 13) e desenhos na aba Campo (Etapa 5)

- **Aba Acordes:** escolhe-se a nota (12, com a grafia mais comum nas cifras: C, C#, D, Eb, E, F, F#, G, G#, A, Bb, B) e aparecem 18 tipos de acorde, do mais fácil ao mais difícil: fáceis (maior, menor, 7), médios (m7, 7M, 6, m6, sus4) e difíceis (°, m7(b5), 7(9), m7(9), 7M(9), 7(13), 7(b9), (#5), 7(#5), 6(9)).
- **Cada acorde:** nome por extenso, notas, desenho no violão ou no cavaquinho, outras posições em regiões diferentes do braço (◀ ▶), som da posição exata desenhada e o **braço inteiro com todas as notas do acorde** marcadas pela função (1, 3, 5, 7…), com a posição escolhida destacada.
- **Notas essenciais por tipo:** cada tipo diz quais notas não podem faltar; a quinta (e, no cavaquinho, às vezes a fundamental) pode sair nos acordes de 5 notas, como se faz na prática. No violão, a 1ª corda pode ficar sem tocar (como em x6466x) se pelo menos 4 cordas soarem; acima da 4ª casa, corda solta só vale como baixo.
- **Testado:** os 216 acordes (12 × 18) têm desenho tocável nos dois instrumentos, com as notas essenciais e sem notas erradas; formas conhecidas conferidas (C7M = x32000, Am7 = x02010, Bm7 = x20202, A7M = x02120…).
- **Sequência do tom no dicionário:** ao escolher a nota, o primeiro bloco mostra os 7 acordes do campo harmônico daquele tom, na ordem (I, IIm, IIIm…), com o desenho de cada um; dá para trocar para tom menor e para com sétima. Em tom maior, Dó♯ e Sol♯ viram Ré♭ e Lá♭ (mesmo som, grafia mais usada), com aviso na tela.
- **Ajustes nos desenhos:** corda solta (que não seja o baixo) só junto com casas até a 3ª (se não houver nenhuma forma assim, aceita até a 4ª); a 1ª corda do violão só fica sem tocar em acordes de 4 notas ou mais. Assim C♯m = x46654, G♯m = 466444, B = x24442.
- **Aba Campo:** ganhou "Como tocar", com o desenho de cada acorde do campo harmônico no instrumento escolhido.
- **Abas:** com 5 abas, elas quebram em duas linhas no celular, para nenhuma ficar escondida.

### Minhas músicas (Etapa 10)

- **Onde fica:** no próprio celular, em IndexedDB (feito para guardar arquivos maiores, como a gravação da voz). Nada vai para servidor. Os dados da música e a gravação ficam separados, para a lista abrir rápido.
- **O que guarda:** nome, notas cantadas, tons prováveis, tom escolhido para tocar, andamento, compasso, acordes trocados à mão, letra, ajustes da cifra e, se a pessoa quiser, a gravação da voz (MP4 no iPhone, WebM no Android/computador).
- **Abrir de novo** traz tudo exatamente como estava. Qualquer mudança depois de salvar volta a mostrar "Salvar alterações". Uma gravação nova vira uma música nova (a letra continua, para regravar a mesma música).
- **Voz com os acordes:** toca a gravação com o acorde da hora grande e o próximo ao lado (karaokê de cifra); o instrumento pode tocar os acordes junto.
- **iPhone:** o app pede ao navegador armazenamento permanente. O Safari pode apagar dados de sites que ficam dias sem uso; por isso a tela avisa para adicionar o app à tela de início.
- **Testado** num celular simulado: salvar, recarregar a página, abrir (tudo igual), ouvir a voz com os acordes na hora certa e apagar.

### Harmonia mais rica (Etapa 11)

- **Escolha "Harmonia: Samba | Simples"** nos ajustes dos acordes da aba Cantar (padrão: Samba; músicas salvas antes valem como Simples). Fica salva com a música.
- **Samba enriquece a harmonia básica olhando a melodia de cada trecho:** I e IV viram 7M (se a melodia canta a 7ª maior) ou 6 (se insiste na fundamental, que esbarraria no 7M); menores viram m7 ou m7(9); dominantes (V7 e secundárias) ganham (9), (13) ou (b9) quando a melodia canta essas notas; no tom menor, Im7/Im6, IVm6/IVm7, ♭VI7M.
- **Diminuto de passagem:** quando a harmonia anda um tom inteiro (C → Dm, Em → Dm, F → G) e o trecho é longo, a segunda metade vira o diminuto do meio do caminho (C♯°, E♭°, F♯°), se a melodia daquele pedaço não brigar com ele. Aparece no cartão como "depois, passagem".
- **Desenhos:** cada qualidade diz suas notas essenciais (a nona do G7(9), a sexta do C6...), para o desenho não virar o acorde simples. Tocar um cartão toca exatamente a posição desenhada.
- Cifra, karaokê, som e sequência de acordes usam a harmonia escolhida.

### Melodias mais difíceis (Etapa 12)

- **Passagens rápidas:** notas a partir de 0,09 s (antes 0,12 s) e mediana de 3 medições (antes 5), para não "engolir" notas curtas.
- **Escorregadas da voz:** uma nota curta (< 0,16 s), colada entre duas notas, no meio do caminho entre elas e com a altura deslizando (≥ 6 semitons/s) é tratada como escorregada e descartada.
- **Certeza de cada nota:** pela estabilidade da voz e pela duração; abaixo de 0,6 a nota aparece com "?" e borda tracejada, para conferir de ouvido.
- **Notas fora da escala** destacadas em laranja, com legenda (no tom menor, ♭3, ♭6, ♭7 e a sensível 7 contam como da escala).
- **Grafia pela direção:** nota de fora que sobe meio tom se escreve com sustenido (Sol♯ → Lá, ♯5, a nota do E7 → Am); descendo, com bemol.
- **Testado** com uma melodia sintética difícil (passagem rápida, Sol♯ cromático, escorregada, vibrato): todas as notas certas, e as melodias antigas continuam iguais.

### Letra automática (fim da Etapa 10)

- **Botão "✨ Escrever a letra para mim (rascunho)"** na cifra, quando há gravação da voz. Preenche a caixa da letra, quebrando as linhas nas pausas da voz (e em no máximo 9 palavras); a pessoa corrige.
- **Reconhecedor Whisper (base, quantizado, ~77 MB)** rodando no próprio celular com `@huggingface/transformers`, num Web Worker (a tela não trava). O áudio não sai do aparelho. O modelo é baixado do Hugging Face na primeira vez e fica guardado no navegador.
- **O motor (onnxruntime, 15 MB) vai junto com o app**, em vez de vir do jsDelivr. Ele e o reconhecedor ficam fora da instalação do app (que continua leve) e são guardados quando usados pela primeira vez.
- **Qualidade:** canto confunde reconhecedores pequenos; é um rascunho. Modelos maiores (small, ~250 MB) seriam melhores, mas pesados demais para o celular.
- **Testado** no navegador com voz sintética: baixou, escreveu a letra e montou a cifra em ~10 s, sem erros. A qualidade real só dá para avaliar com voz humana.
- O build também gera uma variante alternativa do motor (~29 MB) que o app nunca baixa; ocupa espaço só no servidor.

### Pronto para qualquer hospedagem (inclusive página de artefato do Claude)

- **Sons dentro do app:** os arquivos de violão de náilon e de aço (FluidR3, licença MIT, créditos em `public/sons/CREDITOS.txt`) vão junto com o app, em vez de virem do gleitz.github.io. Também funcionam offline.
- **Confirmações na própria tela** (primeiro toque pede, segundo executa) no lugar das janelas do navegador, que algumas telas bloqueiam. Copiar a cifra, se falhar, mostra o texto para copiar à mão.
- **"Usar uma gravação do celular":** analisa um arquivo de áudio (app Gravador, WhatsApp...) do mesmo jeito que o microfone, para quando o microfone não estiver disponível.
- **Página de artefato do Claude:** funciona no Safari (claude.ai no navegador) com a capacidade de microfone; dentro do app do Claude o microfone não funciona (use o arquivo). Lá não funcionam a letra automática (bloqueia o download do modelo) nem o modo offline.

### Sequência e pegadas no padrão das tabelas de samba

- **O que estava errado:** a "sequência do tom" mostrava o campo harmônico (7 acordes), e os desenhos do cavaquinho preferiam cordas soltas (D 0234, G 0000, Em 2002), que soam certo mas não são o jeito de tocar cavaco no samba.
- **Sequência de cada tom (aba Acordes):** 3 linhas de 4 acordes, como nas tabelas de cavaco: 1ª I – VI7 – IIm – V7 (a volta); 2ª Vm – I7 – IV – IVm (caída para o IV); 3ª IIIm – VI7 – IIm – V7 (caída pelo III).
- **Pegadas do cavaquinho** tiradas da tabela de Ré maior que a pessoa mostrou (D 4234, G 5435, Em 5455, Am 7557, B7 4244, A7 5657) e arrastadas pelo braço para os outros tons. Na sequência, a mão anda pouco, fica na região do samba (até a 7ª casa) e acorde repetido usa a mesma posição. Quando nenhuma pegada do padrão fica fechada e baixa no braço, entram pegadas do mesmo estilo (fechadas, 4ª e 1ª corda na mesma casa, ex.: Bm 4434). **Testado:** a sequência de Ré sai idêntica à tabela (12 de 12, com os dedos); a de Dó sai com as formas clássicas (C 2012, A7 2022, Dm 3233, G7 3435...).
- **Número do dedo** em cada bolinha (1 = indicador … 4 = mindinho), como nas tabelas; a barra de pestana só aparece quando não dá para numerar com 4 dedos.
- **Sétima sem fundamental:** no cavaco de samba, B7 = 4244 e D7 = 7577 não têm a fundamental; a sétima passa a exigir só terça e sétima.
- **Violão:** corda solta só nos acordes que se tocam abertos (C, A, G, E, D, Am, Em, Dm, A7, E7, D7, G7, C7, B7, Am7, Em7, Dm7, C7M, A7M, D7M, G7M); os outros com pestana (Gm 355333, B♭ x13331, Cm x35543).

### Tabelas de Ré, Mi e Si; notas no braço

- **Tabelas de referência:** nos tons de Ré, Mi e Si, a sequência usa exatamente as tabelas que a pessoa mandou (lidas casa a casa, com os dedos). As de Fá, Sol e Lá vieram pequenas demais para ler tudo; o que deu para ler confere com o calculado (B♭ 3333, C 5555, A 2222, F#7 2324, Bm 4434).
- **Outros tons:** as pegadas das tabelas (agora também A 2222 de pestana, Am 2212, E7 2132, C#7 3423) arrastadas pelo braço, com pesos calibrados para reproduzir as tabelas de Ré, Mi e Si. Corda solta só nas formas abertas que as tabelas usam (C 2012, A7 2022, E 2102, Em 2002); nada de formas como G#m 1101.
- **Grafia pelo tom:** em Si e Mi, G#7, C#m, D#m (e não A♭7, D♭m, E♭m); em Fá, B♭.
- **Pestana inteira** (todas as cordas na mesma casa, ex.: A 2222) aparece como barra, sem números de dedo.
- **Aba Campo:** em tom maior, mostra também a sequência de 3 linhas com os desenhos.
- **Notas no braço** (aba Acordes): mapa de todas as notas da corda solta até a 12ª casa, no cavaquinho e no violão, como nas tabelas "Notas no braço": naturais em destaque, sustenidos/bemóis com os dois nomes, marcas na 5ª, 7ª, 9ª e 12ª casa; tocando na nota, ela soa.

### Tocar no acorde troca de posição

- Nos cartões de acorde (sequência e tipos de acorde na aba Acordes, e na aba Campo), o primeiro toque toca a posição padrão; cada toque seguinte mostra e toca o mesmo acorde em outro lugar do braço, até voltar à padrão. Um contador mostra "padrão 1/3", "posição 2/3"...
- Cada acorde guarda até 6 posições, a pelo menos 2 casas de distância uma da outra: primeiro as pegadas das tabelas, depois outras encontradas pela busca (no cavaquinho, só fechadas). Ex.: C no cavaco 2012 → 5555 → 10-9-8-10; no violão x32010 → x35553 → 875558 → 8-10-10-9-8-8.
- Pestana só quando todas as cordas estão na mesma casa (A 2222). Com corda solta no meio (A7 2022), dedos separados.

**Não precisa de:** servidor, banco de dados, login, LGPD (nenhum dado pessoal sai do aparelho).

## Plano por etapas

- [x] **Etapa 0 — Esqueleto no ar.** Projeto criado e publicado no GitHub Pages.
- [x] **Etapa 1 — Motor do campo harmônico.** Tom → 7 acordes com graus, maior e menor, 12 tons, com testes de grafia.
- [x] **Etapa 2 — Som.** Tocar acorde com timbre de violão e a cadência de referência I–IV–V–I.
- [x] **Etapa 3 — Primeiro treino.** Tom aleatório → cadência → acorde → você escolhe o grau. Nível 1: só I, IV, V.
- [x] **Etapa 4 — Progressões do samba.** I–VIm–IIm–V7, V7 do IV, II7–V7, ida ao relativo menor.
- [x] **Etapa 5 — Desenho dos acordes.** *(Feita junto com a Etapa 13: desenhos na aba Campo e no Dicionário.)* Violão e cavaquinho (afinação Ré-Sol-Si-Ré).
- [x] **Etapa 6 — Progresso e offline.** Acertos por grau salvos; app instalável e funcionando no modo avião.
- [x] **Etapa 7 — Cante e descubra: notas e tom.** Você canta, o app acha as notas da melodia, sugere 2–3 tons prováveis, você escolhe o tom e vê as notas transpostas.
- [x] **Etapa 8 — Cante e descubra: acordes.** Sugestão de um acorde por compasso (rascunho para conferir de ouvido), mostrado no cavaquinho e no violão.
- [x] **Etapa 9 — Notas da melodia no braço.** Cada nota cantada mostrada também no braço do violão e do cavaquinho (corda e casa), escolhendo posições perto uma da outra para a mão andar pouco. No cavaquinho, a melodia sobe uma oitava quando a voz for mais grave que o instrumento.
- [x] **Etapa 10 — Minhas músicas.** *(Feito: cifra com a letra colada, salvar músicas, gravação da voz e letra automática como rascunho.)* Salvar a música cantada com nome, tom, notas e acordes de cada trecho (incluindo as trocas); guardar a gravação da voz para tocar de volta com os acordes aparecendo na hora certa; digitar a letra de cada trecho e montar a cifra (letra com acordes) para copiar e compartilhar. Tudo no celular.
- [x] **Etapa 11 — Harmonia mais rica.** Versão "samba" dos acordes sugeridos: 7M, 6, m7, m7(9), 7(9), 7(13), 7(b9), Im6/IVm6 e diminuto de passagem, com desenho no cavaco e no violão (nos acordes de 5 notas, sai a nota que menos faz falta). *Não feitos (ideias para depois): SubV7 (D♭7 → C) e baixo invertido (C/E).*
- [x] **Etapa 12 — Melodias mais difíceis.** Notas fora do tom, passagens rápidas e ornamentos: detecção mais fina para notas curtas e aviso das notas em que o app tem menos certeza.
- [x] **Etapa 13 — Dicionário de acordes.** Nova aba com os acordes de cada nota, dos mais fáceis aos mais difíceis (maior, menor, 7, m7, 7M, 6, diminuto, meio-diminuto, 9…), desenhados no violão e no cavaquinho, com as notas de cada acorde no braço. Inclui os desenhos dos acordes na aba Campo (a antiga Etapa 5).
