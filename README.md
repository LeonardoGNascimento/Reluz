# reluz

Componentes React com movimento. Cada componente é um arquivo que um comando copia para o seu projeto; depois disso, o código é seu.

```bash
npx reluz-ui add ink-drift
npx reluz-ui list
```

- **Site e catálogo:** prévia ao vivo, controles, código e tabela de props de cada componente.
- **Stack:** Next.js 16, React 19, Tailwind CSS 4 e Motion. Os efeitos em WebGL e canvas não usam dependências extras.
- **Acessível:** teclado, ARIA e `prefers-reduced-motion` em cada componente.

## Rodar localmente

```bash
npm install
npm run dev
```

## Registro e CLI

- `npm run registry` gera `public/r/<slug>.json` (formato de registro do shadcn) e `public/r/index.json` a partir de `src/registry`. Roda sozinho antes do build.
- A CLI fica em `packages/cli` e é publicada no npm como `reluz`. Por padrão ela lê o registro direto do GitHub (`public/r` deste repositório); `RELUZ_REGISTRY` ou `--registry` apontam para outro.
- Com a CLI do shadcn: `npx shadcn@latest add https://raw.githubusercontent.com/LeonardoGNascimento/Lume/main/public/r/ink-drift.json`.

## Estrutura

- `src/registry/<slug>/`: o componente (`<slug>.tsx`), seus metadados (`meta.ts`) e, quando precisa, a prévia (`demo.tsx`).
- `src/styles/reluz.css`: tokens do kit base (cores, raio, sombras) para tema claro e escuro.
- `src/app/(site)/`: a página inicial. `src/app/componentes/`: o catálogo.

## Deploy (Dokploy)

O `Dockerfile` gera um build standalone do Next.js. No Dokploy: Build Type **Dockerfile**, porta **3000**. Nenhuma variável de ambiente é obrigatória.

```bash
docker build -t reluz-site .
docker run -p 3000:3000 reluz-site
```

## Licença

[Apache 2.0](LICENSE)
