import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, TitleStrategy, withComponentInputBinding } from '@angular/router';
import axe from 'axe-core';
import { App } from './app';
import { routes } from './app.routes';
import { idiomaInterceptor } from './idioma/idioma-interceptor';
import { TituloTraduzido } from './idioma/titulo-traduzido';

/**
 * Acessibilidade da página INTEIRA (cabeçalho, tela e rodapé), em cada situação que o usuário encontra.
 *
 * O axe acha o que dá para achar olhando o HTML: campo sem rótulo, aria-* errado, título fora de ordem. Ele
 * não sabe se a tela funciona com o teclado; por isso a segunda metade dos testes segue o foco.
 *
 * O contraste das cores fica de fora: o jsdom não desenha a página. Ele é medido no navegador de verdade, nos
 * testes de ponta a ponta (e2e/acessibilidade.spec.ts).
 */
describe('acessibilidade', () => {
  let fixture: ComponentFixture<App>;
  let http: HttpTestingController;

  const CAFE = {
    id: 11,
    sku: 'CAS-0002',
    nome: 'Café',
    descricao: null,
    categoria: 'CASA',
    preco: 74.5,
    estoque: 80,
    criadoEm: '2026-11-01T12:00:00Z',
    versao: 0,
  };
  const PAGINA = { itens: [CAFE], pagina: 0, tamanho: 20, total: 21, totalPaginas: 2 };

  const um = <T extends HTMLElement>(seletor: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(seletor)!;
  const clicarNoTexto = async (texto: string) => {
    const alvo = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
        'main a, main button',
      ),
    ].find((e) => e.textContent!.includes(texto))!;
    alvo.focus();
    alvo.click();
    await assentar();
  };

  const assentar = async () => {
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
  };

  /** Responde ao pedido pendente. Com status de erro, o corpo segue o formato da nossa API. */
  const responder = async (url: string, corpo: object | null, status = 200) => {
    fixture.detectChanges();
    http.expectOne((r) => r.url === url).flush(corpo, { status, statusText: 'x' });
    await assentar();
  };

  const abrir = async (endereco: string) => {
    await TestBed.inject(Router).navigateByUrl(endereco);
    await assentar();
  };

  /** Falha com uma mensagem legível: a regra, o elemento e o que fazer. */
  const conferir = async () => {
    const { violations } = await axe.run(document, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(
      violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html} -> ${n.failureSummary}`)),
    ).toEqual([]);
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: TitleStrategy, useExisting: TituloTraduzido },
        provideHttpClient(withInterceptors([idiomaInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    document.body.append(fixture.nativeElement); // fora do documento, focus() não funciona
    await responder('/actuator/health', { status: 'UP' });
  });

  afterEach(() => http.verify());

  describe('axe sem violações', () => {
    it('lista com produtos', async () => {
      await abrir('/produtos');
      await responder('/api/produtos', PAGINA);
      await conferir();
    });

    it('lista vazia', async () => {
      await abrir('/produtos?busca=zzz');
      await responder('/api/produtos', { ...PAGINA, itens: [], total: 0, totalPaginas: 0 });
      await conferir();
    });

    it('lista com erro num filtro', async () => {
      await abrir('/produtos?precoMin=9&precoMax=1');
      await responder('/api/produtos', { erros: { precoMax: 'deve ser maior' } }, 400);
      expect(um('#precoMax').ariaInvalid).toBe('true'); // garante que o cenário aconteceu
      await conferir();
    });

    it('cadastro vazio, e depois com erros em todos os campos', async () => {
      await abrir('/produtos/novo');
      await conferir();
      um('button[type=submit]').click();
      await assentar();
      expect(um('#sku').ariaInvalid).toBe('true');
      await conferir();
    });

    it('edição, e depois com o alerta de conflito', async () => {
      await abrir('/produtos/11');
      await responder('/api/produtos/11', CAFE);
      await conferir();
      um('button[type=submit]').click();
      await assentar();
      await responder('/api/produtos/11', null, 409);
      expect(um('[role=alert] button')).not.toBeNull();
      await conferir();
    });

    it('produto que não existe', async () => {
      await abrir('/produtos/999');
      await responder('/api/produtos/999', null, 404);
      await conferir();
    });
  });

  it('todo campo obrigatório se anuncia como obrigatório', async () => {
    await abrir('/produtos/novo');
    const obrigatorios = [
      ...um('form').querySelectorAll<HTMLInputElement>('input, select, textarea'),
    ].filter((campo) => campo.required);
    expect(obrigatorios.map((campo) => campo.id)).toEqual([
      'sku',
      'nome',
      'categoria',
      'preco',
      'estoque',
    ]);
  });

  describe('foco', () => {
    const titulo = () => um('main h2');

    it('não é mexido ao abrir a página', async () => {
      await abrir('/produtos');
      await responder('/api/produtos', PAGINA);
      expect(document.activeElement).toBe(document.body);
    });

    it('vai para o título ao mudar de tela', async () => {
      await abrir('/produtos');
      await responder('/api/produtos', PAGINA);
      await clicarNoTexto('Novo produto');
      await vi.waitFor(() => expect(titulo().textContent).toBe('Novo produto'));
      await assentar();
      expect(document.activeElement).toBe(titulo());
    });

    it('vai para o título ao mudar de página da lista', async () => {
      await abrir('/produtos');
      await responder('/api/produtos', PAGINA);
      await clicarNoTexto('Próxima');
      await responder('/api/produtos', { ...PAGINA, pagina: 1 });
      expect(um('nav').textContent).not.toContain('Próxima'); // o link clicado sumiu
      expect(document.activeElement).toBe(titulo());
    });

    it('fica no campo quando um filtro muda a URL', async () => {
      await abrir('/produtos');
      await responder('/api/produtos', PAGINA);
      const categoria = um<HTMLSelectElement>('#categoria');
      categoria.focus();
      categoria.value = 'CASA';
      categoria.dispatchEvent(new Event('change'));
      await assentar();
      await responder('/api/produtos', PAGINA);
      expect(TestBed.inject(Router).url).toBe('/produtos?categoria=CASA');
      expect(document.activeElement).toBe(categoria);
    });

    it('não se perde quando o botão "Tentar de novo" some', async () => {
      await abrir('/produtos');
      await responder('/api/produtos', null, 504);
      await clicarNoTexto('Tentar de novo');
      await responder('/api/produtos', PAGINA);
      expect(document.activeElement).toBe(titulo());
    });
  });
});
