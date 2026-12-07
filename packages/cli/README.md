# reluz-ui

CLI da [reluz](https://github.com/LeonardoGNascimento/Lume): copia componentes React com movimento para o seu projeto. Cada componente é um arquivo; depois de copiado, o código é seu.

```bash
npx reluz-ui add ink-drift          # um componente
npx reluz-ui add button input select # vários
npx reluz-ui list                   # o que existe
```

- Grava em `src/components/reluz/` (ou `components/reluz/` sem `src/`); mude com `--dir`.
- Instala as dependências que faltarem (ex.: `motion`) com o gerenciador do projeto (npm, pnpm, yarn ou bun); pule com `--no-install`.
- Os componentes do kit base trazem `styles/reluz.css` (tokens de tema) e importam esse arquivo no seu CSS global.
- Não sobrescreve arquivos existentes sem `--overwrite`.

Requer Node 18.17+, React 18+ e Tailwind CSS 4.

Também funciona com a CLI do shadcn: `npx shadcn@latest add https://raw.githubusercontent.com/LeonardoGNascimento/Lume/main/public/r/ink-drift.json`.

Licença Apache 2.0.
