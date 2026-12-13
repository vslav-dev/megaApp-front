import { Component, computed, inject, signal } from '@angular/core';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCard } from '@ui-kit/components/v-card/v-card';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { I18nService } from '@app/services/i18n.service';
import { MoneyService } from '@app/services/money.service';
import { DefaultModal } from '@app/shared/components/default-modal/default-modal';
import { FormModal } from '@app/shared/components/form-modal/form-modal';
import { Organization } from '@app/shared/types';
import { injectIconButtonSize } from '@app/components/money/money-sizes';
import { OrganizationForm } from './organization-form/organization-form';

@Component({
  selector: 'organizations-list',
  templateUrl: './organizations-list.html',
  imports: [OrganizationForm, DefaultModal, FormModal, VButton, VCard, VIcon],
})
export class OrganizationsList {
  protected readonly t$$ = inject(I18nService).t$$;

  protected readonly Icon = IconName;
  protected readonly iconButton$$ = injectIconButtonSize();

  private readonly moneyService = inject(MoneyService);

  protected readonly organizations$$ = computed(() => this.moneyService.organizations$$());
  private readonly accounts$$ = computed(() => this.moneyService.accounts$$());

  protected readonly showForm$$ = signal(false);
  protected readonly editingOrganization$$ = signal<Organization | null>(null);
  protected readonly isDeleteConfirmOpen$$ = signal(false);

  private readonly pendingDeleteId$$ = signal<number | null>(null);

  protected showCreateForm(): void {
    this.editingOrganization$$.set(null);
    this.showForm$$.set(true);
  }

  protected editOrganization(organization: Organization): void {
    this.editingOrganization$$.set(organization);
    this.showForm$$.set(true);
  }

  protected onSaved(): void {
    this.showForm$$.set(false);
    this.editingOrganization$$.set(null);
  }

  protected onCancelled(): void {
    this.showForm$$.set(false);
    this.editingOrganization$$.set(null);
  }

  protected deleteOrganization(id: number): void {
    if (!this.canDeleteOrganization(id)) return;
    this.openConfirmationModal(id);
  }

  private openConfirmationModal(id: number): void {
    this.pendingDeleteId$$.set(id);
    this.isDeleteConfirmOpen$$.set(true);
  }

  protected closeConfirmationModal(): void {
    this.isDeleteConfirmOpen$$.set(false);
    this.pendingDeleteId$$.set(null);
  }

  protected onDeleteConfirmed(): void {
    const id = this.pendingDeleteId$$();
    this.isDeleteConfirmOpen$$.set(false);
    this.pendingDeleteId$$.set(null);
    if (!id) return;
    if (!this.canDeleteOrganization(id)) return;
    void this.moneyService.deleteOrganization(id);
  }

  protected canDeleteOrganization(organizationId: number): boolean {
    return !this.accounts$$().some((account) => account.organizationId === organizationId);
  }

  protected getLogoSrc(logoBase64: string | null | undefined): string | null {
    if (!logoBase64) return null;
    return `data:image/png;base64,${logoBase64}`;
  }
}
