# Treino de Ouvido · Samba

App para aprender a tirar música de ouvido pelo **campo harmônico**, em qualquer tom, pensado para roda de samba no violão e no cavaquinho.

O app toca um acorde (ou uma progressão) depois de uma cadência que mostra o tom, e você responde qual é o grau: I, IIm, IIIm, IV, V7, VIm, VIIø.

O plano completo e o porquê de cada escolha estão em [DECISOES.md](DECISOES.md).

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Depois abra o endereço que aparecer no terminal (normalmente `http://localhost:5173`).

## Publicação

A cada push na branch `main`, o GitHub Actions gera o site e publica no GitHub Pages (`.github/workflows/deploy.yml`).

## Testes

```bash
npm test
```

Os testes conferem o campo harmônico nos 12 tons (maior, menor natural e menor harmônico), incluindo a grafia das notas.
