import { del, get, set } from 'idb-keyval';

/** Stockage des sauvegardes. IndexedDB dans l'app, mémoire dans les tests. */
export interface SaveRepo {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  del(key: string): Promise<void>;
}

/** IndexedDB (via idb-keyval) : survit à la fermeture de l'onglet, fonctionne hors ligne et dans Capacitor. */
export const idbRepo: SaveRepo = {
  get: (k) => get<string>(k),
  set: (k, v) => set(k, v),
  del: (k) => del(k),
};

export function memoryRepo(): SaveRepo & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: async (k) => data.get(k),
    set: async (k, v) => void data.set(k, v),
    del: async (k) => void data.delete(k),
  };
}
