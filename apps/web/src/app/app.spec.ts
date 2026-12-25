import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render AI-Native Hub header and 6 starter workflow cards', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('AI-Native Hub');
    expect(compiled.querySelectorAll('.workflow-card').length).toBe(6);
  });

  it('should filter workflow cards when clicking a quadrant pill', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(compiled.querySelectorAll('.quadrant-pill')) as HTMLButtonElement[];
    const angularPill = buttons.find((b) => b.textContent?.includes('Angular'));
    expect(angularPill).toBeTruthy();
    angularPill?.click();
    await fixture.whenStable();
    expect(compiled.querySelectorAll('.workflow-card').length).toBe(1);
    expect(compiled.querySelector('.card-title')?.textContent).toContain('Signal State Graph');
  });
});
