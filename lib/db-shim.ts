/**
 * Implementa, sobre a API do app (MySQL), a mesma interface de banco que a tela
 * original usava (collection/doc/onSnapshot/set/delete), mantendo toda a lógica.
 * Atualização "em tempo real" por consulta periódica (polling).
 */
const TABLES: Record<string, string> = { projetos: 'projetos', config: 'config' };
const POLL_MS = 4000;

async function api(path: string, init?: RequestInit) {
  const r = await fetch('/api/data/' + path, { credentials: 'same-origin', cache: 'no-store', ...init });
  if (r.status === 401) { location.reload(); throw Object.assign(new Error('sessão expirada'), { code: 'unauthenticated' }); }
  if (!r.ok) throw Object.assign(new Error('erro ' + r.status), { code: r.status === 403 ? 'invalid_argument' : 'error' });
  return r.json();
}

function snapshotOf(rows: { id: string; data: any }[]) {
  return {
    docs: rows.map((r) => ({ id: r.id, data: () => r.data })),
    metadata: { fromCache: false },
  };
}

// Consulta agora e a cada POLL_MS; só avisa a tela quando algo mudou.
const refreshers = new Set<() => void>();
function watch<T>(load: () => Promise<T>, emit: (v: T) => void, onErr?: (e: any) => void) {
  let last = '';
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      const v = await load();
      const sig = JSON.stringify(v);
      if (sig !== last) { last = sig; emit(v); }
    } catch (e) { onErr?.(e); }
  };
  tick();
  const timer = setInterval(() => { if (!document.hidden) tick(); }, POLL_MS);
  refreshers.add(tick);
  return () => { stopped = true; clearInterval(timer); refreshers.delete(tick); };
}
const refreshAll = () => refreshers.forEach((f) => f());

export function makeDb() {
  const docRef = (table: string, id: string) => ({
    async set(data: any) {
      await api(`${table}/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
      refreshAll();
    },
    async delete() {
      await api(`${table}/${encodeURIComponent(id)}`, { method: 'DELETE' });
      refreshAll();
    },
    onSnapshot(cb: (s: any) => void, errCb?: (e: any) => void) {
      return watch(
        () => api(`${table}/${encodeURIComponent(id)}`),
        (row: any) => cb({ exists: !!row, data: () => row?.data }),
        errCb,
      );
    },
  });
  return {
    doc(path: string) {
      const [c, id] = path.split('/');
      return docRef(TABLES[c], id);
    },
    collection(c: string) {
      const table = TABLES[c];
      return {
        doc: (id: string) => docRef(table, id),
        onSnapshot(cb: (s: any) => void, errCb?: (e: any) => void) {
          return watch(() => api(table), (rows: any[]) => cb(snapshotOf(rows || [])), errCb);
        },
      };
    },
  };
}

export function installClaudeShim() {
  const db = makeDb();
  (window as any).claude = {
    async use(name: string) {
      if (name === 'db') return db;
      if (name === 'downloads') {
        return {
          async save({ filename, data }: { filename: string; data: string }) {
            const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          },
        };
      }
      return null;
    },
  };
}
