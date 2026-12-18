import { supabase } from './supabase';

/**
 * Implementa, sobre o Supabase, a mesma interface de banco que o app original
 * usava (collection/doc/onSnapshot/set/delete), para manter toda a lógica da tela.
 */
const TABLES: Record<string, string> = { projetos: 'projetos', config: 'config' };

function snapshotOf(rows: { id: string; data: any }[]) {
  return {
    docs: rows.map((r) => ({ id: r.id, data: () => r.data })),
    metadata: { fromCache: false },
  };
}

function wrapErr(error: any) {
  const code = error?.code === '42501' ? 'invalid_argument' : 'error';
  return Object.assign(new Error(error?.message || 'erro'), { code });
}

function watch(table: string, fetcher: () => Promise<void>) {
  fetcher();
  const ch = supabase
    .channel(`rt-${table}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, () => fetcher())
    .subscribe();
  return () => { supabase.removeChannel(ch); };
}

export function makeDb() {
  const docRef = (table: string, id: string) => ({
    async set(data: any) {
      const { error } = await supabase.from(table).upsert({ id, data, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      if (error) throw wrapErr(error);
    },
    async delete() {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw wrapErr(error);
    },
    onSnapshot(cb: (s: any) => void, errCb?: (e: any) => void) {
      return watch(table, async () => {
        const { data, error } = await supabase.from(table).select('id,data').eq('id', id).maybeSingle();
        if (error) { errCb?.(error); return; }
        cb({ exists: !!data, data: () => data?.data });
      });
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
          return watch(table, async () => {
            const { data, error } = await supabase.from(table).select('id,data');
            if (error) { errCb?.(error); return; }
            cb(snapshotOf(data || []));
          });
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
