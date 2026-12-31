// Três perfis no mesmo aparelho; cada um tem seu próprio progresso.
const MAX_NAME = 20;
const defaults = () => ({ names: ['Maurício', 'Perfil 2', 'Perfil 3'], current: 0 });

// O primeiro perfil usa a chave que já existia: o progresso salvo continua lá, sem migração.
export const storageKey = (i) => (i === 0 ? 'hangul.v1' : `hangul.v1.p${i + 1}`);

export function loadProfiles(raw) {
  try {
    const p = JSON.parse(raw);
    const ok =
      Array.isArray(p.names) && p.names.length === 3 && p.names.every((n) => typeof n === 'string' && n) &&
      [0, 1, 2].includes(p.current);
    return ok ? p : defaults();
  } catch {
    return defaults();
  }
}

export const select = (profiles, current) => ({ ...profiles, current });

// Devolve null se o nome não servir (cancelado, vazio ou já usado).
export function rename(profiles, i, name) {
  const clean = (name ?? '').trim().slice(0, MAX_NAME);
  const taken = profiles.names.some((n, k) => k !== i && n.toLowerCase() === clean.toLowerCase());
  if (!clean || taken) return null;
  return { ...profiles, names: profiles.names.map((n, k) => (k === i ? clean : n)) };
}
