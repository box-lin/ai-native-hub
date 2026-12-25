import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ArsenalModalComponent } from './components/arsenal-modal.component';
import { KataWorkbenchComponent } from './components/kata-workbench.component';
import { SettingsModalComponent } from './components/settings-modal.component';
import {
  CardStatus,
  Kata,
  QUADRANT_LIST,
  QUADRANT_MAP,
  Quadrant,
  StackKey,
  WorkflowCard,
} from './models/hub.models';
import { HubDataService } from './services/hub-data.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule, SettingsModalComponent, ArsenalModalComponent, KataWorkbenchComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly hubData = inject(HubDataService);

  protected readonly quadrants = QUADRANT_LIST;
  protected readonly quadrantMap = QUADRANT_MAP;
  protected readonly stacks: Array<{ key: StackKey; label: string }> = [
    { key: 'angular', label: 'Angular' },
    { key: 'go', label: 'Go' },
    { key: 'kotlin', label: 'Kotlin' },
    { key: 'python', label: 'Python' },
  ];
  protected readonly statuses: Array<{ key: CardStatus | 'all'; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'practiced', label: 'Practiced' },
    { key: 'adopted', label: 'Adopted' },
  ];

  protected readonly cardStackTab = signal<Record<string, StackKey>>({});
  protected readonly showSettings = signal<boolean>(false);
  protected readonly activeKataCard = signal<WorkflowCard | null>(null);
  protected readonly activeAdoptCard = signal<WorkflowCard | null>(null);

  protected readonly activeKata = computed<Kata | null>(() => {
    const card = this.activeKataCard();
    if (!card) {
      return null;
    }
    return this.hubData.katasByCardId()[card.id] ?? null;
  });

  protected readonly enterpriseBars = [1, 2, 3, 4, 5];

  getStackForCard(cardId: string): StackKey {
    return this.cardStackTab()[cardId] ?? 'angular';
  }

  setStackForCard(cardId: string, stack: StackKey): void {
    this.cardStackTab.update((map) => ({ ...map, [cardId]: stack }));
  }

  selectQuadrant(quadrant: Quadrant | 'all'): void {
    this.hubData.selectedQuadrant.set(quadrant);
  }

  selectStatus(status: CardStatus | 'all'): void {
    this.hubData.statusFilter.set(status);
  }

  onSearchChange(query: string): void {
    this.hubData.searchQuery.set(query);
  }

  openKata(card: WorkflowCard): void {
    if (this.hubData.katasByCardId()[card.id]) {
      this.activeKataCard.set(card);
    }
  }

  openAdoptFromKata(card: WorkflowCard): void {
    this.activeKataCard.set(null);
    this.activeAdoptCard.set(card);
  }

  openSettingsFromAdopt(): void {
    this.activeAdoptCard.set(null);
    this.showSettings.set(true);
  }

  countFor(key: string): number {
    return this.hubData.quadrantCounts()[key] ?? 0;
  }

  hasKata(cardId: string): boolean {
    return Boolean(this.hubData.katasByCardId()[cardId]);
  }
}
