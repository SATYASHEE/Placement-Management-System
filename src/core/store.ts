import { useSyncExternalStore } from 'react';

/**
 * Lightweight localStorage-backed data layer.
 *
 * Each Repository mimics a REST resource (students, companies, ...). When the
 * Spring Boot backend is ready, only the internals of these classes need to be
 * swapped for HttpClient calls – components keep using the same service API.
 */

type Listener = () => void;

const listeners = new Set<Listener>();
const subscribe = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const notify = () => listeners.forEach((listener) => listener());

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error('Local storage is full. Remove some uploaded files and try again.');
  }
}

/** Collection resource (e.g. /students). */
export class Repository<T extends { id: string }> {
  private cache: T[] | null = null;

  constructor(private readonly key: string) {}

  subscribe = subscribe;

  getAll = (): T[] => {
    if (this.cache === null) this.cache = read<T[]>(this.key, []);
    return this.cache;
  };

  getById = (id: string): T | undefined => this.getAll().find((item) => item.id === id);

  saveAll = (items: T[]): void => {
    write(this.key, items);
    this.cache = items;
    notify();
  };

  upsert = (item: T): T => {
    const all = this.getAll();
    const exists = all.some((i) => i.id === item.id);
    this.saveAll(exists ? all.map((i) => (i.id === item.id ? item : i)) : [...all, item]);
    return item;
  };

  remove = (id: string): void => this.saveAll(this.getAll().filter((i) => i.id !== id));
}

/** Singleton resource (e.g. session, admin profile). */
export class ValueStore<T> {
  private cache: T | null | undefined = undefined;

  constructor(
    private readonly key: string,
    private readonly fallback: T | null,
  ) {}

  subscribe = subscribe;

  get = (): T | null => {
    if (this.cache === undefined) this.cache = read<T | null>(this.key, this.fallback);
    return this.cache;
  };

  set = (value: T | null): void => {
    if (value === null) localStorage.removeItem(this.key);
    else write(this.key, value);
    this.cache = value;
    notify();
  };
}

/** Re-renders the component whenever the repository changes. */
export function useRepo<T extends { id: string }>(repo: Repository<T>): T[] {
  return useSyncExternalStore(repo.subscribe, repo.getAll);
}

/** Re-renders the component whenever the value store changes. */
export function useValue<T>(store: ValueStore<T>): T | null {
  return useSyncExternalStore(store.subscribe, store.get);
}
