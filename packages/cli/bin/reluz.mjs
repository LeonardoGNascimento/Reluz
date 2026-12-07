#!/usr/bin/env node
// reluz: copia componentes da reluz para o seu projeto. Sem dependências: só Node 18+.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const VERSION = "0.2.0";
const DEFAULT_REGISTRY = "https://raw.githubusercontent.com/LeonardoGNascimento/Lume/main/public/r";
const c = process.stdout.isTTY && !process.env.NO_COLOR
  ? { dim: (s) => `\x1b[2m${s}\x1b[22m`, bold: (s) => `\x1b[1m${s}\x1b[22m`, green: (s) => `\x1b[32m${s}\x1b[39m`, yellow: (s) => `\x1b[33m${s}\x1b[39m`, red: (s) => `\x1b[31m${s}\x1b[39m` }
  : { dim: (s) => s, bold: (s) => s, green: (s) => s, yellow: (s) => s, red: (s) => s };

const HELP = `
${c.bold("reluz-ui")} ${c.dim(`v${VERSION}`)}: componentes React com movimento, um arquivo cada.

${c.bold("Uso")}
  npx reluz-ui add <componente...>   copia os componentes para o projeto
  npx reluz-ui list                  lista os componentes disponíveis

${c.bold("Opções de add")}
  --dir <pasta>       onde gravar (padrão: src/components/reluz ou components/reluz)
  --overwrite         substitui arquivos que já existem
  --no-install        não instala as dependências npm
  --registry <url>    outro registro (ou pasta local); também via RELUZ_REGISTRY

${c.bold("Exemplos")}
  npx reluz-ui add ink-drift
  npx reluz-ui add button input select
`;

function parseArgs(argv) {
  const args = { _: [], overwrite: false, install: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--overwrite" || a === "-o") args.overwrite = true;
    else if (a === "--no-install") args.install = false;
    else if (a === "--dir") args.dir = argv[++i];
    else if (a === "--registry") args.registry = argv[++i];
    else if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--version" || a === "-v") args.version = true;
    else if (a.startsWith("-")) fail(`opção desconhecida: ${a}`);
    else args._.push(a);
  }
  return args;
}

function fail(msg) {
  console.error(`${c.red("erro")} ${msg}`);
  process.exit(1);
}

async function load(registry, name) {
  if (/^https?:\/\//.test(registry)) {
    const res = await fetch(`${registry}/${name}.json`).catch((e) => fail(`sem conexão com o registro (${e.message})`));
    if (res.status === 404) return null;
    if (!res.ok) fail(`o registro respondeu ${res.status} para ${name}`);
    return res.json();
  }
  const file = path.resolve(registry, `${name}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

async function fetchJson(url) {
  const res = await fetch(url).catch((e) => fail(`sem conexão com ${url} (${e.message})`));
  if (res.status === 404) return null;
  if (!res.ok) fail(`${url} respondeu ${res.status}`);
  return res.json().catch(() => fail(`${url} não devolveu um JSON válido`));
}

function findRoot(dir) {
  for (let d = dir; ; d = path.dirname(d)) {
    if (existsSync(path.join(d, "package.json"))) return d;
    if (path.dirname(d) === d) fail("não achei um package.json nesta pasta nem acima dela. Rode dentro do seu projeto.");
  }
}

function packageManager(root) {
  if (existsSync(path.join(root, "pnpm-lock.yaml"))) return { cmd: "pnpm", add: ["add"] };
  if (existsSync(path.join(root, "bun.lockb")) || existsSync(path.join(root, "bun.lock"))) return { cmd: "bun", add: ["add"] };
  if (existsSync(path.join(root, "yarn.lock"))) return { cmd: "yarn", add: ["add"] };
  return { cmd: "npm", add: ["install"] };
}

const GLOBAL_CSS = ["src/app/globals.css", "app/globals.css", "src/styles/globals.css", "styles/globals.css", "src/index.css", "src/globals.css"];

function wireTokens(root, tokensFile) {
  const css = GLOBAL_CSS.map((p) => path.join(root, p)).find((p) => existsSync(p));
  if (!css) return `importe ${c.bold(path.relative(root, tokensFile))} no seu CSS global, depois do Tailwind`;
  const text = readFileSync(css, "utf8");
  let rel = path.relative(path.dirname(css), tokensFile).split(path.sep).join("/");
  if (!rel.startsWith(".")) rel = `./${rel}`;
  if (text.includes("reluz.css")) return null;
  const line = `@import "${rel}";`;
  const tw = text.match(/@import\s+["']tailwindcss["'];?[^\n]*\n?/);
  const next = tw ? text.replace(tw[0], `${tw[0].replace(/\n?$/, "\n")}${line}\n`) : `${line}\n${text}`;
  writeFileSync(css, next);
  return `${c.green("✓")} ${path.relative(root, css)} ${c.dim(`(+ ${line})`)}`;
}

async function add(args) {
  if (!args._.length) fail("diga quais componentes. Ex.: npx reluz-ui add ink-drift");
  const registry = (args.registry || process.env.RELUZ_REGISTRY || DEFAULT_REGISTRY).replace(/\/$/, "");
  const root = findRoot(process.cwd());
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  const have = { ...pkg.dependencies, ...pkg.devDependencies };
  if (!have.react) console.log(`${c.yellow("aviso")} react não está no package.json; os componentes precisam de React 18+ e Tailwind 4.`);

  const base = existsSync(path.join(root, "src")) ? path.join(root, "src") : root;
  const dir = args.dir ? path.resolve(root, args.dir) : path.join(base, "components", "reluz");

  const queue = [...new Set(args._)];
  const done = new Set();
  const deps = new Set();
  const notes = [];
  let index;

  while (queue.length) {
    const ref = queue.shift();
    const name = ref.replace(/^.*\//, "").replace(/\.json$/, "");
    if (done.has(name)) continue;
    done.add(name);
    // Dependências do registro (ex.: tokens) são resolvidas pelo nome no mesmo registro em uso;
    // só um argumento passado pelo usuário como URL completa é buscado direto.
    const direct = /^https?:\/\//.test(ref) && args._.includes(ref);
    const item = direct ? await fetchJson(ref) : await load(registry, name);
    if (!item) {
      index ??= await load(registry, "index");
      const near = (index?.items ?? []).map((i) => i.name).filter((n) => n.includes(name) || name.includes(n)).slice(0, 4);
      fail(`componente "${name}" não existe.${near.length ? ` Você quis dizer: ${near.join(", ")}?` : " Veja a lista com: npx reluz-ui list"}`);
    }
    for (const d of item.dependencies ?? []) if (!have[d]) deps.add(d);
    for (const r of item.registryDependencies ?? []) queue.push(r);

    for (const f of item.files ?? []) {
      const isTokens = item.name === "tokens";
      const target = isTokens ? path.join(base, "styles", "reluz.css") : path.join(dir, path.basename(f.target ?? f.path));
      const rel = path.relative(root, target);
      if (existsSync(target) && !args.overwrite) {
        if (!isTokens) console.log(`${c.yellow("•")} ${rel} já existe ${c.dim("(use --overwrite para substituir)")}`);
      } else {
        mkdirSync(path.dirname(target), { recursive: true });
        writeFileSync(target, f.content);
        console.log(`${c.green("+")} ${rel}`);
      }
      if (isTokens) {
        const note = wireTokens(root, target);
        if (note) notes.push(note);
      }
    }
  }

  if (deps.size) {
    const list = [...deps];
    if (args.install) {
      const pm = packageManager(root);
      console.log(c.dim(`\n${pm.cmd} ${pm.add.join(" ")} ${list.join(" ")}`));
      const r = spawnSync(pm.cmd, [...pm.add, ...list], { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
      if (r.status !== 0) notes.push(`${c.yellow("aviso")} a instalação falhou; rode: ${pm.cmd} ${pm.add.join(" ")} ${list.join(" ")}`);
    } else {
      notes.push(`instale: ${list.join(" ")}`);
    }
  }
  for (const n of notes) console.log(n);
  const first = [...done].find((n) => n !== "tokens");
  const alias = path.relative(base, dir).split(path.sep).join("/");
  console.log(`\n${c.bold("pronto.")} ${c.dim(`import { … } from "@/${alias}/${first}"`)}`);
}

async function list(args) {
  const registry = (args.registry || process.env.RELUZ_REGISTRY || DEFAULT_REGISTRY).replace(/\/$/, "");
  const index = await load(registry, "index");
  if (!index) fail("não consegui ler o índice do registro.");
  const byCat = new Map();
  for (const i of index.items.filter((i) => i.name !== "tokens")) {
    const cat = i.categories?.[0] ?? "Outros";
    byCat.set(cat, [...(byCat.get(cat) ?? []), i]);
  }
  for (const [cat, items] of byCat) {
    console.log(`\n${c.bold(cat)}`);
    for (const i of items) console.log(`  ${i.name.padEnd(22)} ${c.dim(i.title)}`);
  }
  console.log(`\n${index.items.length - 1} componentes. ${c.dim("npx reluz-ui add <nome>")}`);
}

const args = parseArgs(process.argv.slice(2));
const [cmd] = args._.splice(0, 1);
if (args.version) console.log(VERSION);
else if (args.help || !cmd) console.log(HELP);
else if (cmd === "add") await add(args);
else if (cmd === "list" || cmd === "ls") await list(args);
else fail(`comando desconhecido: ${cmd}. Use add ou list.`);
