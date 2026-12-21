import { TestBed } from '@angular/core/testing';
import { ProjectStatus } from './project-status';

describe('ProjectStatus', () => {
  it('renders the label and highlights delayed projects', () => {
    const fixture = TestBed.createComponent(ProjectStatus);
    fixture.componentRef.setInput('status', 'delayed');
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector('span') as HTMLElement;
    expect(label.textContent?.trim()).toBe('Atrasado');
    expect(label.classList.contains('delayed')).toBe(true);
    fixture.componentRef.setInput('status', 'completed');
    fixture.detectChanges();
    expect(label.textContent?.trim()).toBe('Finalizado');
    expect(label.classList.contains('delayed')).toBe(false);
  });
});
