import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from '../app';
import { routes } from '../app.routes';
import { idiomaInterceptor } from './idioma-interceptor';
import { CHAVE_NO_NAVEGADOR, IdiomaService } from './idioma-service';
import { EN } from './textos/en';
import { ES } from './textos/es';
import { PT_BR, Textos } from './textos/pt-br';
import { TituloTraduzido } from './titulo-traduzido';

/** Que as chaves existem nos três idiomas, o compilador já garante. Aqui fica o que ele não vê. */
describe('textos', () => {
  /** 'Página {atual} de {total}' -> ['{atual}', '{total}'] */
  const marcadores = (texto: string) => (texto.match(/\{\w+\}/g) ?? []).sort();
  const outraForma = (texto: Textos[keyof Textos]) =>
    typeof texto === 'string' ? texto : texto.other;

  it.each([
    ['en', EN],
    ['es', ES],
  ])('%s: nenhum texto vazio, e os mesmos marcadores do português', (_, textos: Textos) => {
    for (const chave of Object.keys(PT_BR) as (keyof Textos)[]) {
      const texto = outraForma(textos[chave]);
      expect(texto.trim(), chave).not.toBe('');
      expect(marcadores(texto), chave).toEqual(marcadores(outraForma(PT_BR[chave])));
    }
  });
});

describe('IdiomaService', () => {
  const servico = () => TestBed.inject(IdiomaService);
  const total = (n: number) => servico().traduzir('lista.total', { n });

  it('usa o plural e o formato de número de cada idioma', () => {
    expect([0, 1, 2, 1500, 1000000].map(total)).toEqual([
      'Nenhum produto encontrado.',
      '1 produto encontrado.',
      '2 produtos encontrados.',
      '1.500 produtos encontrados.',
      '1.000.000 de produtos encontrados.',
    ]);
    servico().mudar('en');
    expect([0, 1, 1000000].map(total)).toEqual([
      'No products found.',
      '1 product found.',
      '1,000,000 products found.',
    ]);
    servico().mudar('es');
    expect([1, 1500, 1000000].map(total)).toEqual([
      '1 producto encontrado.',
      '1.500 productos encontrados.',
      '1.000.000 de productos encontrados.',
    ]);
  });

  it('põe o valor como veio, mesmo com caracteres especiais', () => {
    const nome = '$& {nome} <b>';
    expect(servico().traduzir('form.salvo', { nome })).toBe(`${nome}: produto salvo.`);
  });

  describe('idioma inicial', () => {
    afterEach(() => vi.restoreAllMocks());

    it.each([
      { guardado: 'es', navegador: ['en-US'], esperado: 'es' },
      { guardado: null, navegador: ['en-US', 'pt-BR'], esperado: 'en' },
      { guardado: null, navegador: ['fr-FR', 'es-AR', 'en'], esperado: 'es' },
      { guardado: null, navegador: ['fr-FR'], esperado: 'pt-BR' },
      { guardado: 'xx', navegador: ['en'], esperado: 'en' },
    ])('guardado $guardado, navegador $navegador -> $esperado', (caso) => {
      localStorage.clear();
      if (caso.guardado) localStorage.setItem(CHAVE_NO_NAVEGADOR, caso.guardado);
      vi.spyOn(navigator, 'languages', 'get').mockReturnValue(caso.navegador);
      expect(servico().idioma()).toBe(caso.esperado);
    });
  });
});

/** A troca de idioma pela tela, com rotas e interceptor de verdade. Só a rede é falsa. */
describe('trocar o idioma', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  const tela = () => harness.routeNativeElement as HTMLElement;
  const assentar = async () => {
    await new Promise((r) => setTimeout(r));
    harness.detectChanges();
  };
  const pedidoDaLista = () => {
    harness.detectChanges();
    return http.expectOne((r) => r.url === '/api/produtos');
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: TitleStrategy, useExisting: TituloTraduzido },
        provideHttpClient(withInterceptors([idiomaInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pelo seletor: muda os textos e o lang da página, e guarda a escolha', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    http.expectOne('/actuator/health').flush({ status: 'UP' });
    await fixture.whenStable();
    const app = fixture.nativeElement as HTMLElement;
    const seletor = app.querySelector<HTMLSelectElement>('#idioma')!;
    expect(seletor.value).toBe('pt-BR');

    seletor.value = 'en';
    seletor.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(app.querySelector('h1')!.textContent).toBe('Product catalog');
    expect(app.querySelector('footer')!.textContent).toContain('API is up');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(CHAVE_NO_NAVEGADOR)).toBe('en');
  });

  it('na lista: textos, categoria, preço, título da aba e o erro que vem da API', async () => {
    harness = await RouterTestingHarness.create('/produtos');
    const cafe = {
      id: 11,
      sku: 'CAS-0002',
      nome: 'Café',
      categoria: 'CASA',
      preco: 1499.9,
      estoque: 1500,
      criadoEm: '2026-11-01T12:00:00Z',
    };
    const pagina = { itens: [cafe], pagina: 0, tamanho: 20, total: 1, totalPaginas: 1 };
    const primeiro = pedidoDaLista();
    expect(primeiro.request.headers.get('Accept-Language')).toBe('pt-BR');
    primeiro.flush(pagina);
    await assentar();
    // O CLDR separa "R$" do número com um espaço que não quebra a linha; \s casa com ele.
    expect(tela().querySelector('tbody')!.textContent).toMatch(/Casa.*R\$\s1\.499,90.*1\.500/s);
    expect(TestBed.inject(Title).getTitle()).toBe('Produtos | Catálogo');

    TestBed.inject(IdiomaService).mudar('en');
    const segundo = pedidoDaLista();
    expect(segundo.request.headers.get('Accept-Language')).toBe('en');
    segundo.flush(pagina);
    await assentar();
    // Muda o formato, nunca a moeda.
    expect(tela().querySelector('tbody')!.textContent).toMatch(/Home.*R\$1,499\.90.*1,500/s);
    expect(tela().querySelector('thead')!.textContent).toContain('Price');
    expect(TestBed.inject(Title).getTitle()).toBe('Products | Catalog');

    TestBed.inject(IdiomaService).mudar('es');
    pedidoDaLista().flush(pagina);
    await assentar();
    expect(tela().querySelector('tbody')!.textContent).toMatch(/Hogar.*1\.499,90\sR\$/s);
  });

  it('no formulário: traduz os erros já na tela sem perder o que foi digitado', async () => {
    harness = await RouterTestingHarness.create('/produtos/novo');
    const nome = tela().querySelector<HTMLInputElement>('#nome')!;
    nome.value = 'Chaleira';
    nome.dispatchEvent(new Event('input', { bubbles: true }));
    tela().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await assentar();
    const erro = () => tela().querySelector('#erro-sku')!.textContent!.trim();
    expect(erro()).toBe('informe o SKU');

    TestBed.inject(IdiomaService).mudar('es');
    await assentar();
    expect(erro()).toBe('indique el SKU');
    expect(tela().querySelector('h2')!.textContent).toBe('Nuevo producto');
    expect(nome.value).toBe('Chaleira');
  });

  it('gravações também levam o idioma escolhido', () => {
    TestBed.inject(IdiomaService).mudar('es');
    TestBed.inject(HttpClient).post('/api/produtos', {}).subscribe();
    const pedido = http.expectOne('/api/produtos');
    expect(pedido.request.headers.get('Accept-Language')).toBe('es');
    pedido.flush({});
  });
});
