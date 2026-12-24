import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { AvisoService } from '../aviso-service';
import { ProdutoDetalhe } from './produto';

/** Testa o cadastro e a edição pela tela. Só a rede é falsa. */
describe('FormularioDeProduto', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  const CHALEIRA: ProdutoDetalhe = {
    id: 11,
    sku: 'CAS-0099',
    nome: 'Chaleira',
    descricao: null,
    categoria: 'CASA',
    preco: 89.9,
    estoque: 5,
    criadoEm: '2026-12-01T12:00:00Z',
    versao: 3,
  };

  const tela = () => harness.routeNativeElement as HTMLElement;
  const campo = (id: string) => tela().querySelector<HTMLInputElement>('#' + id)!;
  const erroDe = (id: string) =>
    tela()
      .querySelector('#erro-' + id)!
      .textContent!.trim();
  const url = () => TestBed.inject(Router).url;

  /** Deixa promessas, navegação e renderização terminarem. */
  const assentar = async () => {
    await new Promise((r) => setTimeout(r));
    await new Promise((r) => setTimeout(r));
    harness.detectChanges();
  };

  const abrir = async (endereco: string) => {
    harness = await RouterTestingHarness.create();
    document.body.append(harness.fixture.nativeElement); // fora do documento, focus() não funciona
    await harness.navigateByUrl(endereco);
    harness.detectChanges();
  };

  const abrirEdicao = async () => {
    await abrir('/produtos/11?busca=chaleira&pagina=2');
    http.expectOne('/api/produtos/11').flush(CHALEIRA);
    await assentar();
  };

  const preencher = (valores: Record<string, string>) => {
    for (const [id, valor] of Object.entries(valores)) {
      campo(id).value = valor;
      campo(id).dispatchEvent(new Event('input', { bubbles: true }));
      campo(id).dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  const salvar = async () => {
    tela().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await assentar();
  };

  /**
   * Depois de salvar, a tela volta para a lista, que faz a busca dela. O waitFor repete até dar certo: a
   * lista é baixada sob demanda, e na primeira vez isso demora um pouco mais.
   */
  const voltouPara = async (endereco: string) => {
    await vi.waitFor(() => expect(url()).toBe(endereco));
    harness.detectChanges();
    http
      .expectOne((r) => r.url === '/api/produtos' && r.method === 'GET')
      .flush({ itens: [], pagina: 0, tamanho: 20, total: 0, totalPaginas: 0 });
  };

  const VALIDO = {
    sku: 'cas-0099',
    nome: 'Chaleira',
    categoria: 'CASA',
    preco: '89.9',
    estoque: '5',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding()), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('abre o cadastro vazio e sem mensagens de erro', async () => {
    await abrir('/produtos/novo');
    expect(campo('sku').value).toBe('');
    expect(campo('sku').readOnly).toBe(false);
    expect(tela().querySelector('[aria-invalid]')).toBeNull();
    expect(erroDe('nome')).toBe('');
  });

  it('salvar vazio não chama a API, mostra os erros e foca o primeiro', async () => {
    await abrir('/produtos/novo');
    await salvar();
    expect(erroDe('sku')).toBe('informe o SKU');
    expect(erroDe('nome')).toBe('informe o nome');
    expect(erroDe('categoria')).toBe('escolha a categoria');
    expect(erroDe('preco')).toBe('informe o preço');
    expect(erroDe('estoque')).toBe('informe o estoque');
    expect(erroDe('descricao')).toBe('');
    expect(campo('sku').getAttribute('aria-describedby')).toBe('erro-sku');
    expect(document.activeElement).toBe(campo('sku'));
  });

  it('cadastra, avisa e volta para a lista com o filtro de antes', async () => {
    await abrir('/produtos/novo?categoria=CASA');
    preencher(VALIDO);
    await salvar();
    const pedido = http.expectOne({ method: 'POST', url: '/api/produtos' });
    // Números saem como número no JSON, e não como texto.
    expect(pedido.request.body).toEqual({
      sku: 'cas-0099',
      nome: 'Chaleira',
      descricao: '',
      categoria: 'CASA',
      preco: 89.9,
      estoque: 5,
    });
    pedido.flush(CHALEIRA);
    await assentar();
    await voltouPara('/produtos?categoria=CASA');
    expect(TestBed.inject(AvisoService).atual()).toBe('Chaleira: produto salvo.');
  });

  it('clique duplo em Salvar cadastra uma vez só', async () => {
    await abrir('/produtos/novo');
    preencher(VALIDO);
    await salvar();
    await salvar();
    http.expectOne({ method: 'POST', url: '/api/produtos' }).flush(CHALEIRA); // falharia com dois
    await assentar();
    await voltouPara('/produtos');
  });

  it('põe o erro da API no campo certo, foca nele, e o erro some ao corrigir', async () => {
    await abrir('/produtos/novo');
    preencher(VALIDO);
    await salvar();
    http
      .expectOne({ method: 'POST', url: '/api/produtos' })
      .flush(
        { status: 400, erros: { sku: 'já existe um produto com este SKU' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await assentar();
    expect(erroDe('sku')).toBe('já existe um produto com este SKU');
    expect(campo('sku').getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(campo('sku'));
    expect(campo('nome').value).toBe('Chaleira'); // nada do que foi digitado se perde

    preencher({ sku: 'CAS-0100' });
    harness.detectChanges();
    expect(erroDe('sku')).toBe('');
  });

  it('na edição, preenche os campos, trava o SKU e devolve a versão', async () => {
    await abrirEdicao();
    expect(campo('nome').value).toBe('Chaleira');
    expect(campo('preco').value).toBe('89.9');
    expect(campo('sku').readOnly).toBe(true);

    preencher({ nome: 'Chaleira preta' });
    await salvar();
    const pedido = http.expectOne({ method: 'PUT', url: '/api/produtos/11' });
    expect(pedido.request.body).toEqual({
      nome: 'Chaleira preta',
      descricao: '',
      categoria: 'CASA',
      preco: 89.9,
      estoque: 5,
      versao: 3,
    });
    pedido.flush({ ...CHALEIRA, versao: 4 });
    await assentar();
    await voltouPara('/produtos?busca=chaleira&pagina=2');
  });

  it('no conflito, avisa sem perder a digitação e permite carregar a versão atual', async () => {
    await abrirEdicao();
    TestBed.inject(AvisoService).mostrar('form.salvo', { nome: 'Outro' }); // sobra do salvamento anterior
    preencher({ nome: 'Edição do Beto' });
    await salvar();
    http
      .expectOne({ method: 'PUT', url: '/api/produtos/11' })
      .flush({ status: 409 }, { status: 409, statusText: 'Conflict' });
    await assentar();
    expect(tela().querySelector('[role=alert]')!.textContent).toContain('Outra pessoa alterou');
    expect(campo('nome').value).toBe('Edição do Beto');
    expect(TestBed.inject(AvisoService).atual()).toBe('');

    tela().querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    await assentar();
    http.expectOne('/api/produtos/11').flush({ ...CHALEIRA, nome: 'Edição da Ana', versao: 4 });
    await assentar();
    expect(tela().querySelector('[role=alert]')).toBeNull();
    expect(campo('nome').value).toBe('Edição da Ana');

    // O próximo salvamento usa a versão nova.
    await salvar();
    const pedido = http.expectOne({ method: 'PUT', url: '/api/produtos/11' });
    expect(pedido.request.body.versao).toBe(4);
    pedido.flush({ ...CHALEIRA, versao: 5 });
    await assentar();
    await voltouPara('/produtos?busca=chaleira&pagina=2');
  });

  it('com a API fora do ar, mantém o que foi digitado e deixa salvar de novo', async () => {
    await abrir('/produtos/novo');
    preencher(VALIDO);
    await salvar();
    http
      .expectOne({ method: 'POST', url: '/api/produtos' })
      .flush(null, { status: 504, statusText: 'Gateway Timeout' });
    await assentar();
    expect(tela().querySelector('[role=alert]')!.textContent).toContain('Não foi possível');
    await salvar();
    http.expectOne({ method: 'POST', url: '/api/produtos' }).flush(CHALEIRA);
    await assentar();
    await voltouPara('/produtos');
  });

  it('avisa quando o produto não existe, sem mostrar o formulário', async () => {
    await abrir('/produtos/999');
    http
      .expectOne('/api/produtos/999')
      .flush({ status: 404 }, { status: 404, statusText: 'Not Found' });
    await assentar();
    expect(tela().querySelector('[role=alert]')!.textContent).toBe('Este produto não existe.');
    expect(tela().querySelector('form')).toBeNull();
  });
});
