import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App routing & smoke tests', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('should render AccueilPublic on /', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ensemble pour une maternité en bonne santé');
  });

  it('should render Connexion on /connexion', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/connexion');
    fixture.detectChanges();
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Connexion');
    expect(text).toContain('Se connecter');
  });

  it('should render Admin dashboard when authenticated as ADMIN', async () => {
    const fakePayload = btoa(JSON.stringify({ sub: '1', exp: Math.floor(Date.now() / 1000) + 3600 }));
    localStorage.setItem('safemama_access_token', `header.${fakePayload}.sig`);
    localStorage.setItem(
      'safemama_current_user',
      JSON.stringify({
        id: 1,
        nom: 'Admin',
        prenom: 'SafeMama',
        numeroTelephone: '+22670000001',
        email: null,
        role: 'ADMIN',
        fonction: null,
        village: null,
        cspsId: null,
        cspsNom: null,
        actif: true,
        doitChangerMotDePasse: false,
        derniereConnexion: null,
      })
    );

    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl('/admin');
    fixture.detectChanges();
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Tableau de bord administrateur');
    httpMock.match(() => true).forEach((req) => req.flush({}));
  });
});
