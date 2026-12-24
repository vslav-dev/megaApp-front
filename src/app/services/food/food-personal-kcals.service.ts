import { effect, inject, Service, signal, WritableSignal } from '@angular/core';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { exhaustRequest } from '@app/shared/decorators/exhaust-request.decorator';
import { PersonalKcals, ServerResponseWithData } from '@app/shared/types';
import { firstValueFrom } from 'rxjs';
import { BaseFoodService } from './food-base.service';

@Service()
export class FoodPersonalKcalsService extends BaseFoodService {
  private readonly PERSONAL_KCALS_STORAGE_KEY = 'food_personal_kcals';

  public readonly personalKcals$$: WritableSignal<PersonalKcals> = signal({});

  private readonly authService = inject(AuthService);

  private readonly resetOnAuthLossEffect$$ = effect(() => {
    if (this.authService.sessionState$$() === AuthSessionState.Guest) {
      this.reset();
    }
  });

  public constructor() {
    super();
    this.loadPersonalKcalsFromLocalStorage();
  }

  public reset(): void {
    this.personalKcals$$.set({});
  }

  @exhaustRequest()
  // Resolves with whether the server's data has landed.
  public async getPersonalKcals(): Promise<boolean> {
    try {
      const response = await firstValueFrom(
        this.http.get<ServerResponseWithData<PersonalKcals>>('/api/food/personal-kcals'),
      );

      this.personalKcals$$.set(response.data);
      this.localStorageService.setUserScoped(this.PERSONAL_KCALS_STORAGE_KEY, response.data);
      return true;
    } catch (error) {
      console.error('Failed fetching personal kcals:', error);
      return false;
    }
  }

  private loadPersonalKcalsFromLocalStorage(): void {
    const savedPersonalKcals = this.localStorageService.getUserScoped<PersonalKcals>(this.PERSONAL_KCALS_STORAGE_KEY);
    if (savedPersonalKcals) {
      this.personalKcals$$.set(savedPersonalKcals);
    }
  }
}
