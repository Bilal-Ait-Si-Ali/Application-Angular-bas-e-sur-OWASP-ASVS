import { Injectable, signal } from '@angular/core';
import { AsvsChecklistFile, AsvsLevel, AsvsRequirement } from '../models/asvs';

function normalizeChecklist(file: AsvsChecklistFile): AsvsRequirement[] {
  if (Array.isArray(file)) return file;
  return file.requirements ?? [];
}

function normalizeLevels(value: unknown): AsvsLevel[] {
  const push = (acc: AsvsLevel[], n: unknown) => {
    const num = typeof n === 'string' ? Number(n) : n;
    if (num === 1 || num === 2 || num === 3) acc.push(num);
  };

  const out: AsvsLevel[] = [];
  if (Array.isArray(value)) {
    for (const v of value) push(out, v);
  } else {
    push(out, value);
  }
  return Array.from(new Set(out)).sort();
}

@Injectable({ providedIn: 'root' })
export class AsvsChecklistService {
  private readonly _requirements = signal<AsvsRequirement[] | null>(null);
  private readonly _error = signal<string | null>(null);

  readonly requirements = this._requirements.asReadonly();
  readonly error = this._error.asReadonly();

  async load(): Promise<void> {
    if (this._requirements() !== null || this._error() !== null) return;

    try {
      const res = await fetch('/asvs-checklist.json', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Impossible de charger la checklist (HTTP ${res.status}).`);

      const data = (await res.json()) as AsvsChecklistFile;
      const reqs = normalizeChecklist(data)
        .map((r: any) => {
          const levels = normalizeLevels(r.levels ?? r.level);
          return {
            ...r,
            id: String(r.id ?? '').trim(),
            section: String(r.section ?? '').trim(),
            requirement: String(r.requirement ?? '').trim(),
            levels
          } satisfies AsvsRequirement;
        })
        .filter((r) => !!r.id && !!r.section && !!r.requirement && r.levels.length > 0)
        .sort((a, b) => a.id.localeCompare(b.id));

      this._requirements.set(reqs);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur inconnue lors du chargement.';
      this._error.set(msg);
    }
  }
}

