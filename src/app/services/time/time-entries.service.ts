import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Service, Signal, signal, WritableSignal } from '@angular/core';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { I18nService } from '@app/services/i18n.service';
import { IndexedDbCacheService } from '@app/services/indexed-db-cache.service';
import { SyncEngineService, SyncOperationMode, SyncOperationType } from '@app/services/sync-engine.service';
import { TelemetryService } from '@app/services/telemetry.service';
import { TimeEntry, TimeEntryCreateInput, TimeEntrySelection, TimeEntryTime } from '@app/shared/time-types';
import { firstValueFrom } from 'rxjs';

interface DataResponse<T> {
  success: boolean;
  data: T;
}

const ENTRIES_CACHE_KEY = 'time_entries';
const TAIL_REFRESH_DAYS = 14;

@Service()
export class TimeEntriesService {
  private readonly http = inject(HttpClient);
  private readonly indexedDbCache = inject(IndexedDbCacheService);
  private readonly syncEngine = inject(SyncEngineService);
  private readonly authService = inject(AuthService);
  private readonly telemetry = inject(TelemetryService);
  private readonly t$$ = inject(I18nService).t$$;

  public readonly entries$$: WritableSignal<TimeEntry[]> = signal([]);
  public readonly isLoaded$$: WritableSignal<boolean> = signal(false);

  // One computed index, recomputed only when entries$$ changes — rendering a
  // day-row looks this up in O(1) instead of filtering the whole array.
  public readonly entriesByDay$$: Signal<Map<string, TimeEntry[]>> = computed(() => this.buildDayIndex());

  // Entry id (temp ids of unconfirmed creates included) → number of its writes sitting in the sync
  // queue. Re-entering the screen refetches entries, and the server can legitimately still return
  // the pre-write state for them — mergeWithPending() keeps our own state for these ids instead.
  // A count, not a set: a drag and a selection edit of one entry can be queued at once.
  private readonly pendingWritesByEntryId = new Map<number, number>();

  private readonly resetOnAuthLossEffect$$ = effect(() => {
    if (this.authService.sessionState$$() === AuthSessionState.Guest) {
      this.reset();
    }
  });

  public reset(): void {
    this.entries$$.set([]);
    this.isLoaded$$.set(false);
    this.pendingWritesByEntryId.clear();
  }

  //                                                            ~~~ BOOTSTRAP ~~~

  // Called on every entry to the screen: shows the cached entries as soon as they are read, then
  // refreshes only the recent tail from the server (or everything, when there is no cache yet).
  // The cache is in IndexedDB: years of entries do not fit the localStorage quota.
  public async loadData(): Promise<void> {
    const cached = await this.indexedDbCache.get<TimeEntry[]>(ENTRIES_CACHE_KEY);
    if (!cached) {
      void this.fetchEntries(null);
      return;
    }

    this.telemetry.measure(
      'time.entries_apply',
      () => this.applyEntries(cached),
      () => ({ source: 'cache', entries: cached.length }),
    );
    void this.fetchEntries(this.buildTailCutoff());
  }

  private async fetchEntries(tailCutoff: string | null): Promise<void> {
    const startedAt = performance.now();
    const query = tailCutoff === null ? '' : `?start=${encodeURIComponent(tailCutoff)}`;
    try {
      const response = await firstValueFrom(this.http.get<DataResponse<TimeEntry[]>>(`/api/time/entries${query}`));
      const olderEntries = tailCutoff === null ? [] : this.entries$$().filter((entry) => entry.startAt < tailCutoff);
      const merged = this.mergeWithPending([...olderEntries, ...response.data]);
      // The usual case on entering the screen: the cache already holds what the server has. Then
      // nothing is replaced — no re-render of the board, no rewrite of years of entries in the cache.
      if (sameEntries(merged, this.entries$$())) {
        this.isLoaded$$.set(true);
      } else {
        this.applyEntries(merged);
        this.writeCache();
      }
      void this.telemetry.recordAfterPaint('time.entries_apply', startedAt, {
        source: tailCutoff === null ? 'server' : 'server_tail',
        entries: response.data.length,
      });
    } catch (error) {
      console.error('Failed loading time entries:', error);
      this.isLoaded$$.set(true);
    }
  }

  private applyEntries(entries: TimeEntry[]): void {
    this.entries$$.set(entries);
    this.isLoaded$$.set(true);
  }

  private mergeWithPending(incoming: TimeEntry[]): TimeEntry[] {
    if (this.pendingWritesByEntryId.size === 0) return incoming;

    const merged = incoming.filter((entry) => !this.pendingWritesByEntryId.has(entry.id));
    const currentById = new Map(this.entries$$().map((entry) => [entry.id, entry]));
    for (const id of this.pendingWritesByEntryId.keys()) {
      const current = currentById.get(id);
      if (current) merged.push(current);
    }
    return merged;
  }

  private buildTailCutoff(): string {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - TAIL_REFRESH_DAYS);
    const isoDate = `${cutoffDate.getFullYear()}-${String(cutoffDate.getMonth() + 1).padStart(2, '0')}-${String(cutoffDate.getDate()).padStart(2, '0')}`;
    return `${isoDate}T00:00:00`;
  }

  private buildDayIndex(): Map<string, TimeEntry[]> {
    const index = new Map<string, TimeEntry[]>();
    for (const entry of this.entries$$()) {
      const dayIso = entry.startAt.slice(0, 10);
      const dayEntries = index.get(dayIso);
      if (dayEntries) {
        dayEntries.push(entry);
      } else {
        index.set(dayIso, [entry]);
      }
    }
    return index;
  }

  private markPending(entryId: number): void {
    this.pendingWritesByEntryId.set(entryId, (this.pendingWritesByEntryId.get(entryId) ?? 0) + 1);
  }

  private clearPending(entryId: number): void {
    const remaining = (this.pendingWritesByEntryId.get(entryId) ?? 0) - 1;
    if (remaining > 0) {
      this.pendingWritesByEntryId.set(entryId, remaining);
    } else {
      this.pendingWritesByEntryId.delete(entryId);
    }
  }

  private writeCache(): void {
    void this.indexedDbCache.set(ENTRIES_CACHE_KEY, this.entries$$());
  }

  //                                                            ~~~ MUTATIONS ~~~

  // Optimistic: local state changes at once and the sync engine confirms or rolls back later,
  // so there is nothing for a caller to wait for.
  public createEntry(input: TimeEntryCreateInput): void {
    const tempId = -Date.now();
    const now = new Date().toISOString();
    this.entries$$.update((entries) => [...entries, { ...input, id: tempId, createdAt: now, updatedAt: now }]);
    this.writeCache();
    this.markPending(tempId);

    this.syncEngine.addOperation({
      mode: SyncOperationMode.Optimistic,
      type: SyncOperationType.CREATE,
      endpoint: '/api/time/entries',
      data: input,
      successCallback: (response: DataResponse<{ id: number }>) => {
        this.clearPending(tempId);
        this.entries$$.update((entries) =>
          entries.map((entry) => (entry.id === tempId ? { ...entry, id: response.data.id } : entry)),
        );
        this.writeCache();
      },
      rollbackCallback: () => {
        this.clearPending(tempId);
        this.entries$$.update((entries) => entries.filter((entry) => entry.id !== tempId));
        this.writeCache();
      },
      feedback: {
        successMessage: this.t$$().time.notify.entrySaved,
        errorMessage: this.t$$().time.notify.entrySaveFailed,
        pendingMessage: this.t$$().time.notify.entrySaving,
      },
    });
  }

  // Drag/resize/move — touches only startAt/endAt. Rollback restores
  // just those fields on this one entry by id, so a queued selection
  // update on the same entry (see updateEntrySelection) is never clobbered.
  public updateEntryTime(entryId: number, input: TimeEntryTime): void {
    const previous = this.entries$$().find((entry) => entry.id === entryId);
    if (!previous || !isConfirmedEntry(previous)) return;
    const previousTime: TimeEntryTime = {
      startAt: previous.startAt,
      endAt: previous.endAt,
    };

    this.patchEntry(entryId, input, previousTime, `/api/time/entries/${entryId}/time`);
  }

  // Picker edit — touches only the selection. Rollback restores just those
  // fields, leaving startAt/endAt (possibly since moved by a queued drag) untouched.
  public updateEntrySelection(entryId: number, input: TimeEntrySelection): void {
    const previous = this.entries$$().find((entry) => entry.id === entryId);
    if (!previous || !isConfirmedEntry(previous)) return;
    const previousSelection: TimeEntrySelection = {
      variantId: previous.variantId,
      backgroundVariantId: previous.backgroundVariantId,
    };

    this.patchEntry(entryId, input, previousSelection, `/api/time/entries/${entryId}/selection`);
  }

  public deleteEntry(entryId: number): void {
    const previous = this.entries$$().find((entry) => entry.id === entryId);
    if (!previous || !isConfirmedEntry(previous)) return;

    this.entries$$.update((entries) => entries.filter((entry) => entry.id !== entryId));
    this.writeCache();
    this.markPending(entryId);

    this.syncEngine.addOperation({
      mode: SyncOperationMode.Optimistic,
      type: SyncOperationType.DELETE,
      endpoint: `/api/time/entries/${entryId}`,
      data: {},
      successCallback: () => {
        this.clearPending(entryId);
      },
      rollbackCallback: () => {
        this.clearPending(entryId);
        this.entries$$.update((entries) =>
          entries.some((entry) => entry.id === entryId) ? entries : [...entries, previous],
        );
        this.writeCache();
      },
      feedback: {
        successMessage: this.t$$().time.notify.entryDeleted,
        errorMessage: this.t$$().time.notify.entryDeleteFailed,
        pendingMessage: this.t$$().time.notify.entryDeleting,
      },
    });
  }

  private patchEntry<T extends TimeEntryTime | TimeEntrySelection>(
    entryId: number,
    input: T,
    previousFields: T,
    endpoint: string,
  ): void {
    this.entries$$.update((entries) =>
      entries.map((entry) =>
        entry.id === entryId ? { ...entry, ...input, updatedAt: new Date().toISOString() } : entry,
      ),
    );
    this.writeCache();
    this.markPending(entryId);

    this.syncEngine.addOperation({
      mode: SyncOperationMode.Optimistic,
      type: SyncOperationType.PATCH,
      endpoint,
      data: input,
      successCallback: () => {
        this.clearPending(entryId);
      },
      rollbackCallback: () => {
        this.clearPending(entryId);
        this.entries$$.update((entries) =>
          entries.map((entry) => (entry.id === entryId ? { ...entry, ...previousFields } : entry)),
        );
        this.writeCache();
      },
      feedback: {
        successMessage: this.t$$().time.notify.changesSaved,
        errorMessage: this.t$$().time.notify.changesSaveFailed,
        pendingMessage: this.t$$().time.notify.changesSaving,
      },
    });
  }
}

// Optimistic creates get a negative temp id until the server answers with the real one; such an
// entry has no server address yet, so it can't be patched or deleted.
export function isConfirmedEntry(entry: TimeEntry): boolean {
  return entry.id > 0;
}

// Same entries in the same order, field by field.
function sameEntries(a: TimeEntry[], b: TimeEntry[]): boolean {
  return (
    a.length === b.length &&
    a.every((entry, i) => {
      const other = b[i];
      return (
        other !== undefined &&
        entry.id === other.id &&
        entry.variantId === other.variantId &&
        entry.backgroundVariantId === other.backgroundVariantId &&
        entry.startAt === other.startAt &&
        entry.endAt === other.endAt &&
        entry.updatedAt === other.updatedAt
      );
    })
  );
}
