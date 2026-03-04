import { Component, computed, inject, signal } from '@angular/core';
import { AsvsChecklistService } from '../../services/asvs-checklist.service';
import { SelectionService } from '../../services/selection.service';
import { AsvsLevel, AsvsRequirement } from '../../models/asvs';
import { AiRecommendationService } from '../../services/ai-recommendation.service';

type SectionGroup = { section: string; items: AsvsRequirement[] };

@Component({
  selector: 'app-checklist-page',
  templateUrl: './checklist-page.html',
  styleUrl: './checklist-page.css'
})
export class ChecklistPageComponent {
  private readonly checklist = inject(AsvsChecklistService);
  private readonly selection = inject(SelectionService);
  private readonly ai = inject(AiRecommendationService);

  readonly query = signal('');
  readonly levels = signal<Set<AsvsLevel>>(new Set([1, 2, 3]));

  readonly apiUrl = signal('');
  readonly apiKey = signal('');

  readonly isSending = signal(false);
  readonly sendError = signal<string | null>(null);
  readonly recommendations = signal<string | null>(null);

  readonly requirements = this.checklist.requirements;
  readonly loadError = this.checklist.error;
  readonly selected = this.selection.selected;

  readonly filtered = computed(() => {
    const reqs = this.requirements() ?? [];
    const q = this.query().trim().toLowerCase();
    const levels = this.levels();

    return reqs.filter((r) => {
      if (!r.levels.some((l) => levels.has(l))) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.section.toLowerCase().includes(q) ||
        r.requirement.toLowerCase().includes(q)
      );
    });
  });

  readonly groups = computed<SectionGroup[]>(() => {
    const by = new Map<string, AsvsRequirement[]>();
    for (const r of this.filtered()) {
      const list = by.get(r.section) ?? [];
      list.push(r);
      by.set(r.section, list);
    }
    return Array.from(by.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([section, items]) => ({ section, items }));
  });

  readonly totals = computed(() => {
    const visible = this.filtered();
    const selected = this.selected();
    const selectedVisible = visible.reduce((acc, r) => acc + (selected.has(r.id) ? 1 : 0), 0);
    const totalVisible = visible.length;
    const missingVisible = totalVisible - selectedVisible;
    const score = totalVisible === 0 ? 0 : Math.round((selectedVisible / totalVisible) * 100);

    return { selectedVisible, totalVisible, missingVisible, score };
  });

  readonly missingMeasures = computed(() => {
    const selected = this.selected();
    return this.filtered()
      .filter((r) => !selected.has(r.id))
      .map((r) => ({ id: r.id, levels: r.levels, section: r.section, requirement: r.requirement }));
  });

  readonly missingMeasuresJson = computed(() => JSON.stringify(this.missingMeasures(), null, 2));

  constructor() {
    void this.checklist.load();
  }

  toggleLevel(level: AsvsLevel): void {
    const next = new Set(this.levels());
    if (next.has(level)) next.delete(level);
    else next.add(level);
    this.levels.set(next);
  }

  toggleRequirement(id: string): void {
    this.selection.toggle(id);
  }

  selectAllVisible(): void {
    const ids = new Set(this.selected());
    for (const r of this.filtered()) ids.add(r.id);
    this.selection.setSelected(ids);
  }

  clearAll(): void {
    this.selection.clear();
  }

  async copyMissingJson(): Promise<void> {
    await navigator.clipboard.writeText(this.missingMeasuresJson());
  }

  async sendToAi(): Promise<void> {
    this.sendError.set(null);
    this.recommendations.set(null);
    this.isSending.set(true);
    try {
      const res = await this.ai.getRecommendations({
        apiUrl: this.apiUrl(),
        apiKey: this.apiKey(),
        missingMeasures: this.missingMeasures()
      });
      this.recommendations.set(res.recommendations);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur inconnue.';
      this.sendError.set(msg);
    } finally {
      this.isSending.set(false);
    }
  }
}

