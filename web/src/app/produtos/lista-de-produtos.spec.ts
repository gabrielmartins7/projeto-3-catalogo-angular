import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { ESPERA_DA_BUSCA_MS } from './filtros';
import { Pagina, ProdutoResumo } from './produto';

/**
 * Testa a tela inteira com o roteador de verdade; só a rede é falsa. Os testes agem como o usuário
 * (clicam, digitam) e conferem o que ele percebe: a tela, a URL e o pedido à API.
 */
describe('ListaDeProdutos', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  const tela = () => harness.routeNativeElement as HTMLElement;
  const url = () => TestBed.inject(Router).url;

  /** Renderiza e dispara o pedido pendente, sem esperar a resposta. */
  const pedido = (): TestRequest => {
    harness.detectChanges();
    return http.expectOne((r) => r.url === '/api/produtos');
  };

  const responder = async (corpo: Partial<Pagina<ProdutoResumo>> = {}) => {
    const requisicao = pedido();
    requisicao.flush({
      itens: [CAFE],
      pagina: 0,
      tamanho: 20,
      total: 1,
      totalPaginas: 1,
      ...corpo,
    });
    await harness.fixture.whenStable();
    return requisicao.request.params;
  };

  const abrir = async (endereco: string) => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(endereco);
  };

  const mudar = async (seletor: string, valor: string, evento = 'change') => {
    const campo = tela().querySelector<HTMLInputElement | HTMLSelectElement>(seletor)!;
    campo.value = valor;
    campo.dispatchEvent(new Event(evento));
    await new Promise((r) => setTimeout(r)); // deixa a navegação terminar
  };

  const clicar = async (texto: string) => {
    const alvo = [...tela().querySelectorAll<HTMLElement>('button, a')].find((e) =>
      e.textContent?.includes(texto),
    );
    alvo!.click();
    await new Promise((r) => setTimeout(r));
  };

  const CAFE: ProdutoResumo = {
    id: 11,
    sku: 'CAS-0002',
    nome: 'Café em grãos',
    categoria: 'CASA',
    preco: 74.5,
    estoque: 80,
    criadoEm: '2026-11-01T12:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding()), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('manda para a API os filtros da URL, e só os preenchidos', async () => {
    await abrir('/produtos?busca=cafe&categoria=CASA&ordem=preco,desc&pagina=2');
    const params = await responder();
    expect(params.keys().sort()).toEqual(['busca', 'categoria', 'ordem', 'pagina']);
    expect(params.get('busca')).toBe('cafe');
    expect(params.get('pagina')).toBe('2');
  });

  it('preenche os campos com o que está na URL (F5 ou link recebido)', async () => {
    await abrir('/produtos?busca=cafe&categoria=CASA&precoMin=10');
    await responder();
    expect(tela().querySelector<HTMLInputElement>('#busca')!.value).toBe('cafe');
    expect(tela().querySelector<HTMLSelectElement>('#categoria')!.value).toBe('CASA');
    expect(tela().querySelector<HTMLInputElement>('#precoMin')!.value).toBe('10');
  });

  it('mostra os produtos com o nome da categoria e o total', async () => {
    await abrir('/produtos');
    await responder();
    expect(tela().querySelector('tbody')!.textContent).toContain('Café em grãos');
    expect(tela().querySelector('tbody')!.textContent).toContain('Casa');
    expect(tela().querySelector('[role=status]')!.textContent).toContain('1 produto encontrado.');
  });

  it('volta para a primeira página ao trocar o filtro, e mantém os outros', async () => {
    await abrir('/produtos?ordem=preco,desc&pagina=7');
    await responder({ pagina: 7, total: 200, totalPaginas: 10 });
    await mudar('#categoria', 'LIVROS');
    expect(url()).toBe('/produtos?ordem=preco,desc&categoria=LIVROS');
    await responder();
  });

  it('ordena pela coluna clicada e inverte no segundo clique', async () => {
    await abrir('/produtos');
    await responder();
    await clicar('Preço');
    expect((await responder()).get('ordem')).toBe('preco,asc');
    await clicar('Preço');
    expect((await responder()).get('ordem')).toBe('preco,desc');
    const colunas = [...tela().querySelectorAll('thead th')].map((th) => th.ariaSort);
    expect(colunas).toEqual([null, null, null, 'descending', null, null]);
  });

  it('avança de página mantendo o filtro', async () => {
    await abrir('/produtos?busca=cafe');
    await responder({ total: 45, totalPaginas: 3 });
    expect(tela().textContent).toContain('Página 1 de 3');
    expect(tela().textContent).not.toContain('Anterior');
    await clicar('Próxima');
    expect(url()).toBe('/produtos?busca=cafe&pagina=1');
    await responder({ pagina: 1, total: 45, totalPaginas: 3 });
  });

  it('mantém a lista anterior na tela enquanto a nova carrega', async () => {
    await abrir('/produtos');
    await responder();
    await clicar('Preço');
    const requisicao = pedido();
    expect(tela().querySelector('tbody')!.textContent).toContain('Café em grãos');
    expect(tela().querySelector('app-tabela-de-produtos')!.ariaBusy).toBe('true');
    requisicao.flush({ itens: [], pagina: 0, tamanho: 20, total: 0, totalPaginas: 0 });
    await harness.fixture.whenStable();
    expect(tela().textContent).toContain('Nenhum produto encontrado.');
  });

  it('mostra o erro da API embaixo do campo certo', async () => {
    await abrir('/produtos?precoMin=100&precoMax=50');
    pedido().flush(
      { status: 400, erros: { precoMax: 'deve ser maior ou igual ao preço mínimo' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await harness.fixture.whenStable();
    const campo = tela().querySelector('#precoMax')!;
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    // Segue o aria-describedby, como faz o leitor de tela.
    const aviso = tela().querySelector('#' + campo.getAttribute('aria-describedby'))!;
    expect(aviso.textContent).toBe('deve ser maior ou igual ao preço mínimo');
    expect(tela().querySelector('#precoMin')!.hasAttribute('aria-invalid')).toBe(false);
    // Repetir o mesmo filtro inválido não adianta.
    expect(tela().textContent).not.toContain('Tentar de novo');
  });

  it('com a API fora do ar, avisa e permite tentar de novo', async () => {
    await abrir('/produtos');
    pedido().flush(null, { status: 504, statusText: 'Gateway Timeout' });
    await harness.fixture.whenStable();
    expect(tela().querySelector('[role=alert]')!.textContent).toContain('Não foi possível');
    await clicar('Tentar de novo');
    await responder();
    expect(tela().querySelector('[role=alert]')).toBeNull();
    expect(tela().textContent).toContain('Café em grãos');
  });

  it('oferece a primeira página quando o link aponta para uma que não existe mais', async () => {
    await abrir('/produtos?busca=cafe&pagina=40');
    await responder({ itens: [], pagina: 40, total: 45, totalPaginas: 3 });
    await clicar('Ir para a primeira');
    expect(url()).toBe('/produtos?busca=cafe');
    await responder();
  });

  describe('digitação', () => {
    const digitar = (texto: string) => mudar('#busca', texto, 'input');
    const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const campo = () => tela().querySelector<HTMLInputElement>('#busca')!.value;

    it('faz uma busca só, depois da última tecla, e não enche o histórico', async () => {
      await abrir('/produtos');
      await responder();
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate');
      for (const texto of ['c', 'ca', 'caf', 'cafe']) await digitar(texto);
      http.expectNone((r) => r.url === '/api/produtos');
      await esperar(ESPERA_DA_BUSCA_MS + 50);
      expect((await responder()).get('busca')).toBe('cafe');
      expect(navegar).toHaveBeenCalledTimes(1);
      expect(navegar.mock.calls[0][1]?.replaceUrl).toBe(true);
    });

    it('não apaga o espaço de quem vai digitar outra palavra', async () => {
      await abrir('/produtos');
      await responder();
      await digitar('mesa ');
      await esperar(ESPERA_DA_BUSCA_MS + 50);
      expect((await responder()).get('busca')).toBe('mesa');
      expect(campo()).toBe('mesa ');
    });

    it('acompanha o botão Voltar do navegador', async () => {
      // Na aplicação real, quem liga esta escuta é a inicialização. No teste, ligamos à mão.
      TestBed.inject(Router).setUpLocationChangeListener();
      await abrir('/produtos?busca=cafe');
      await responder();
      await clicar('Limpar filtros');
      await responder();
      expect(campo()).toBe('');
      TestBed.inject(Location).back();
      await esperar(0);
      await responder();
      expect(campo()).toBe('cafe');
    });
  });
});
