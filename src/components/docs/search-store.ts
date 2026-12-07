import { useSyncExternalStore } from "react";

/** Texto da busca compartilhado entre o menu lateral, o catálogo e o cabeçalho. */
let query = "";
let wantFocus = false;
const subs = new Set<() => void>();

const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => subs.delete(cb);
};

export function useQuery() {
  return useSyncExternalStore(subscribe, () => query, () => "");
}

export function setQuery(v: string) {
  query = v;
  subs.forEach((f) => f());
}

/** Pede que o próximo campo de busca montado receba o foco (usado ao vir de outra página). */
export function requestFocus() {
  wantFocus = true;
}
export function consumeFocus() {
  const w = wantFocus;
  wantFocus = false;
  return w;
}

export const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function matches(m: { name: string; slug: string }, q: string) {
  const n = norm(q.trim());
  if (!n) return true;
  return norm(m.name).includes(n) || m.slug.includes(n);
}
