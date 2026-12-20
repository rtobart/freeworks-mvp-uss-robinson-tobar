import { Component, inject, OnInit, signal } from '@angular/core';
import { Api } from '../core/api';

@Component({
  selector: 'app-overview',
  templateUrl: './overview.html',
  styleUrl: './overview.css',
})
export class Overview implements OnInit {
  private readonly api = inject(Api);
  protected readonly connection = signal<'loading' | 'connected' | 'error'>('loading');
  protected readonly message = signal('');

  ngOnInit() {
    this.refreshConnection();
  }

  protected refreshConnection() {
    this.connection.set('loading');
    this.api.getWelcome().subscribe({
      next: (response) => {
        this.message.set(response.message);
        this.connection.set('connected');
      },
      error: () => {
        this.message.set('');
        this.connection.set('error');
      },
    });
  }
}
