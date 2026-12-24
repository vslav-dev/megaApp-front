import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '@app/services/i18n.service';

interface PhotoAnalysisResult {
  result: boolean;
  data?: {
    id: number;
    name: string;
    kcals: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
    description: string;
  } | null;
  error?: string;
}

@Service()
export class PhotoCaptureService {
  private readonly t$$ = inject(I18nService).t$$;

  private readonly http: HttpClient = inject(HttpClient);

  public async analyzeImage(file: File): Promise<PhotoAnalysisResult> {
    try {
      const formData = new FormData();
      formData.append('image', file);

      return await firstValueFrom(this.http.post<PhotoAnalysisResult>('/api/food/analyze-image', formData));
    } catch (error) {
      console.error('Error analyzing image:', error);
      return {
        result: false,
        error: this.t$$().app.photoAnalysisFailed,
      };
    }
  }

  public async selectFromGallery(): Promise<File | null> {
    return new Promise((resolve) => {
      const input = this.createFileInput();

      input.onchange = (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        resolve(file || null);
      };

      input.oncancel = () => {
        resolve(null);
      };

      input.click();
    });
  }

  private createFileInput(): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    return input;
  }
}
