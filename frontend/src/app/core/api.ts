import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

export interface WelcomeResponse {
  message: string;
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  getWelcome() {
    return this.http.get<WelcomeResponse>('/api/');
  }
}
