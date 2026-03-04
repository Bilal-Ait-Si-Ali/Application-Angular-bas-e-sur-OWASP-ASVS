import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'asvs:selectedRequirementIds:v1';

function safeParseJson<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class SelectionService {
  private readonly _selected = signal<Set<string>>(this.loadFromStorage());
  readonly selected = this._selected.asReadonly();

  isSelected(id: string): boolean {
    return this._selected().has(id);
  }

  toggle(id: string): void {
    const next = new Set(this._selected());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this._selected.set(next);
    this.saveToStorage(next);
  }

  setSelected(ids: Iterable<string>): void {
    const next = new Set(Array.from(ids, (x) => String(x).trim()).filter(Boolean));
    this._selected.set(next);
    this.saveToStorage(next);
  }

  clear(): void {
    this._selected.set(new Set());
    this.saveToStorage(new Set());
  }

  private loadFromStorage(): Set<string> {
    const raw = safeParseJson<string[]>(localStorage.getItem(STORAGE_KEY));
    if (!raw) return new Set();
    return new Set(raw.map((x) => String(x).trim()).filter(Boolean));
  }

  private saveToStorage(set: Set<string>): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set.values()).sort()));
  }
}

