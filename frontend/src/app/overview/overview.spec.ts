import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Overview } from './overview';

describe('Overview', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Overview],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('shows the API response and retries after an error', () => {
    const fixture = TestBed.createComponent(Overview);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/projects/').flush([]);
    http.expectOne('/api/').flush({}, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sin conexión');
    fixture.nativeElement.querySelector('button').click();
    http.expectOne('/api/').flush({ message: 'Hola mundo desde FreeWorks' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Conectado');
    expect(fixture.nativeElement.textContent).toContain('Hola mundo desde FreeWorks');
    http.verify();
  });
});
