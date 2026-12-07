// Gera o registro da reluz em public/r/: um JSON por componente (formato registry-item do shadcn) + index.json.
// Roda no `prebuild`. Base pública dos URLs: RELUZ_REGISTRY_URL (padrão: o GitHub, que já serve public/r/ sem deploy).
import { readdir, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "src/registry");
const OUT = path.join(ROOT, "public/r");
const BASE = (process.env.RELUZ_REGISTRY_URL || "https://raw.githubusercontent.com/LeonardoGNascimento/Lume/main/public/r").replace(/\/$/, "");
const SCHEMA = "https://ui.shadcn.com/schema/registry-item.json";

const str = (src, key) => {
  const m = src.match(new RegExp(`${key}:\\s*\\n?\\s*(["'\`])((?:\\\\.|(?!\\1).)*)\\1`));
  return m ? m[2].replace(/\\(["'`])/g, "$1") : undefined;
};

/** Dependências npm a partir dos imports (react e react-dom são do projeto do usuário). */
const depsOf = (code) => {
  const deps = new Set();
  for (const [, mod] of code.matchAll(/from\s+["']([^"']+)["']/g)) {
    if (mod.startsWith(".") || mod.startsWith("@/")) throw new Error(`import interno não suportado: ${mod}`);
    const pkg = mod.startsWith("@") ? mod.split("/").slice(0, 2).join("/") : mod.split("/")[0];
    if (!["react", "react-dom"].includes(pkg)) deps.add(pkg);
  }
  return [...deps].sort();
};

const usesTokens = (code) => /\b(?:bg|text|border|ring|ring-offset|shadow|rounded)-reluz\b|-reluz-(?:bg|fg|muted|subtle|border|ring|accent|danger|success|warning|overlay)\b/.test(code);

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const index = [];

// Tokens do kit base: um item próprio, instalado uma vez.
const tokensCss = await readFile(path.join(ROOT, "src/styles/reluz.css"), "utf8");
const tokens = {
  $schema: SCHEMA,
  name: "tokens",
  type: "registry:style",
  title: "Tokens da reluz",
  description: "Cores, raio e sombras do kit base para tema claro e escuro. Importe depois do Tailwind no CSS global.",
  files: [{ path: "styles/reluz.css", type: "registry:file", target: "styles/reluz.css", content: tokensCss }],
};
await writeFile(path.join(OUT, "tokens.json"), JSON.stringify(tokens, null, 2) + "\n");
index.push({ name: "tokens", type: tokens.type, title: tokens.title, description: tokens.description });

for (const slug of (await readdir(SRC, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const file = path.join(SRC, slug, `${slug}.tsx`);
  const metaFile = path.join(SRC, slug, "meta.ts");
  let code, meta;
  try {
    code = await readFile(file, "utf8");
    meta = await readFile(metaFile, "utf8");
  } catch {
    continue;
  }
  const item = {
    $schema: SCHEMA,
    name: slug,
    type: "registry:ui",
    title: str(meta, "name") ?? slug,
    description: str(meta, "description") ?? "",
    categories: [str(meta, "category")].filter(Boolean),
    dependencies: depsOf(code),
    registryDependencies: usesTokens(code) ? [`${BASE}/tokens.json`] : [],
    files: [{ path: `registry/${slug}/${slug}.tsx`, type: "registry:ui", target: `components/reluz/${slug}.tsx`, content: code }],
  };
  await writeFile(path.join(OUT, `${slug}.json`), JSON.stringify(item, null, 2) + "\n");
  index.push({ name: slug, type: item.type, title: item.title, description: item.description, categories: item.categories, dependencies: item.dependencies, tokens: item.registryDependencies.length > 0 });
}

await writeFile(
  path.join(OUT, "index.json"),
  JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "reluz", homepage: "https://github.com/LeonardoGNascimento/Lume", items: index }, null, 2) + "\n",
);
console.log(`reluz: ${index.length - 1} componentes + tokens em public/r (base ${BASE})`);
