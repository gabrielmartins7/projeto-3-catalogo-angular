import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SaudeApi } from './saude-api';

/**
 * Testes sem rede: o HttpTestingController captura a requisição, e cada teste decide a resposta.
 */
describe('SaudeApi', () => {
  let fixture: ComponentFixture<SaudeApi>;
  let http: HttpTestingController;

  const texto = () =>
    (fixture.nativeElement as HTMLElement).querySelector('[role=status]')?.textContent?.trim();

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SaudeApi);
    // Primeira renderização: é ela que dispara o GET do httpResource.
    fixture.detectChanges();
  });

  // Falha se sobrou alguma requisição que o teste não esperava.
  afterEach(() => http.verify());

  it('avisa que está verificando enquanto a resposta não chega', async () => {
    expect(texto()).toBe('Verificando a API...');
    http.expectOne('/actuator/health').flush({ status: 'UP' });
    await fixture.whenStable();
  });

  it('mostra "API no ar" quando o status é UP', async () => {
    http.expectOne('/actuator/health').flush({ status: 'UP' });
    await fixture.whenStable();
    expect(texto()).toBe('API no ar');
  });

  it('mostra "API fora do ar" no erro e se recupera ao clicar no botão', async () => {
    http
      .expectOne('/actuator/health')
      .flush('sem conexão', { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    expect(texto()).toBe('API fora do ar');

    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    fixture.detectChanges();
    http.expectOne('/actuator/health').flush({ status: 'UP' });
    await fixture.whenStable();
    expect(texto()).toBe('API no ar');
  });
});
