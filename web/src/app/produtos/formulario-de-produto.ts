import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import {
  FieldTree,
  form,
  FormField,
  FormRoot,
  maxLength,
  min,
  pattern,
  readonly,
  required,
  validate,
  ValidationError,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AvisoService } from '../aviso-service';
import { ErroDaApi, lerErroDaApi } from '../erro-da-api';
import { FocoService } from '../foco-service';
import { CampoAcessivel, ErroDoCampo } from '../formulario/erro-do-campo';
import { IdiomaService, Parametros } from '../idioma/idioma-service';
import { Chave } from '../idioma/textos/pt-br';
import { Traduz } from '../idioma/traduz';
import {
  Categoria,
  CATEGORIAS,
  DadosDoProduto,
  NOME_DA_CATEGORIA,
  ProdutoDetalhe,
} from './produto';
import { ProdutoService } from './produto-service';

/**
 * O que os campos guardam ENQUANTO o usuário digita. É diferente do que vai para a API: aqui a categoria
 * pode estar vazia e o preço pode ser null. Só depois de validado vira {@link DadosDoProduto}.
 */
interface CamposDoProduto {
  sku: string;
  nome: string;
  descricao: string;
  categoria: Categoria | '';
  preco: number | null;
  estoque: number | null;
}

function camposDe(produto: ProdutoDetalhe | undefined): CamposDoProduto {
  return {
    sku: produto?.sku ?? '',
    nome: produto?.nome ?? '',
    descricao: produto?.descricao ?? '',
    categoria: produto?.categoria ?? '',
    preco: produto?.preco ?? null,
    estoque: produto?.estoque ?? null,
  };
}

/** Cadastro (/produtos/novo) e edição (/produtos/11) na mesma tela. O que muda é ter ou não um id. */
@Component({
  selector: 'app-formulario-de-produto',
  imports: [CampoAcessivel, ErroDoCampo, FormField, FormRoot, RouterLink, Traduz],
  template: `
    <h2 tabindex="-1">{{ (id() ? 'form.editar' : 'form.novo') | traduz }}</h2>

    @if (erroAoCarregar(); as erro) {
      <p role="alert" class="erro">{{ erro.mensagem | traduz }}</p>
      @if (erro.podeRepetir) {
        <button type="button" (click)="tentarDeNovo()">
          {{ 'comum.tentarDeNovo' | traduz }}
        </button>
      }
    } @else if (id() && !produto.hasValue()) {
      <p role="status">{{ 'comum.carregando' | traduz }}</p>
    } @else {
      @if (falha(); as falha) {
        <div role="alert" class="erro">
          <p>{{ falha.mensagem | traduz }}</p>
          @if (falha.conflito) {
            <button type="button" (click)="recarregar()">
              {{ 'form.descartar' | traduz }}
            </button>
          }
        </div>
      }

      <!-- [formRoot] cuida do submit: impede o recarregamento da página, valida e chama o "action". -->
      <form [formRoot]="formulario">
        <div class="campo">
          <label for="sku">{{ 'produto.sku' | traduz }}</label>
          <input id="sku" [formField]="formulario.sku" autocomplete="off" />
          <app-erro-do-campo id="erro-sku" [campo]="formulario.sku" />
        </div>

        <div class="campo">
          <label for="nome">{{ 'produto.nome' | traduz }}</label>
          <input id="nome" [formField]="formulario.nome" autocomplete="off" />
          <app-erro-do-campo id="erro-nome" [campo]="formulario.nome" />
        </div>

        <div class="campo">
          <label for="categoria">{{ 'produto.categoria' | traduz }}</label>
          <select id="categoria" [formField]="formulario.categoria">
            <option value="">{{ 'form.escolha' | traduz }}</option>
            @for (categoria of categorias; track categoria) {
              <option [value]="categoria">{{ nomeDaCategoria[categoria] | traduz }}</option>
            }
          </select>
          <app-erro-do-campo id="erro-categoria" [campo]="formulario.categoria" />
        </div>

        <div class="campo">
          <label for="preco">{{ 'produto.precoEmReais' | traduz }}</label>
          <input id="preco" type="number" step="0.01" [formField]="formulario.preco" />
          <app-erro-do-campo id="erro-preco" [campo]="formulario.preco" />
        </div>

        <div class="campo">
          <label for="estoque">{{ 'produto.estoque' | traduz }}</label>
          <input id="estoque" type="number" [formField]="formulario.estoque" />
          <app-erro-do-campo id="erro-estoque" [campo]="formulario.estoque" />
        </div>

        <div class="campo">
          <label for="descricao">{{ 'produto.descricaoOpcional' | traduz }}</label>
          <textarea id="descricao" rows="4" [formField]="formulario.descricao"></textarea>
          <app-erro-do-campo id="erro-descricao" [campo]="formulario.descricao" />
        </div>

        <div class="acoes">
          <!--
            O botão nunca fica desabilitado por haver erro: desabilitado, ele não explica o que falta.
            Clicando, as mensagens aparecem e o foco vai para o primeiro campo errado.
            Clique duplo não duplica o cadastro: o submit() ignora o segundo enquanto o primeiro não termina.
          -->
          <button type="submit">
            {{ (formulario().submitting() ? 'form.salvando' : 'form.salvar') | traduz }}
          </button>
          <!-- preserve: volta para a lista com o mesmo filtro e a mesma página de antes. -->
          <a routerLink="/produtos" queryParamsHandling="preserve">{{
            'form.cancelar' | traduz
          }}</a>
        </div>
      </form>
    }
  `,
  styles: `
    form {
      display: grid;
      gap: 1rem;
      max-width: 32rem;
    }
    .campo {
      display: grid;
      gap: 0.25rem;
    }
    .acoes {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
  `,
})
export class FormularioDeProduto {
  private readonly produtoService = inject(ProdutoService);
  private readonly avisoService = inject(AvisoService);
  private readonly focoService = inject(FocoService);
  private readonly idiomaService = inject(IdiomaService);
  private readonly router = inject(Router);

  /** Vem da rota produtos/:id. Em produtos/novo, fica undefined. */
  readonly id = input<string>();

  protected readonly categorias = CATEGORIAS;
  protected readonly nomeDaCategoria = NOME_DA_CATEGORIA;

  protected readonly produto = this.produtoService.buscar(this.id);

  /** Os valores dos campos. linkedSignal: nascem do produto carregado, e o usuário altera à vontade. */
  private readonly campos = linkedSignal(() =>
    camposDe(this.produto.hasValue() ? this.produto.value() : undefined),
  );

  /** Falha ao salvar que não pertence a um campo: conflito de versão ou servidor fora do ar. */
  protected readonly falha = signal<ErroDaApi | undefined>(undefined);

  protected readonly erroAoCarregar = computed(() => {
    const erro = this.produto.error();
    return erro ? lerErroDaApi(erro) : undefined;
  });

  /**
   * O formulário: valores + regras + o que fazer ao salvar.
   *
   * As regras repetem as da API, e as duas são necessárias. Aqui é CONFORTO: resposta na hora. Na API é
   * SEGURANÇA: qualquer um pode chamá-la sem passar por esta tela.
   *
   * A mensagem é uma FUNÇÃO (veja texto(), logo abaixo). Com um texto pronto, a troca de idioma deixaria na
   * tela o erro no idioma antigo.
   */
  protected readonly formulario = form(
    this.campos,
    (produto) => {
      // Só leitura não é validado. Prefira readonly a disabled: o leitor de tela ainda alcança o campo.
      readonly(produto.sku, () => this.id() !== undefined);
      required(produto.sku, { message: this.texto('validacao.sku') });
      pattern(produto.sku, /^\s*[A-Za-z]{3}-\d{4,7}\s*$/, {
        message: this.texto('validacao.formatoDoSku'),
      });

      // required também põe o atributo "required" no campo, e o leitor de tela diz "obrigatório".
      // Só que ele aceita "   "; esse caso fica com a regra seguinte. Sem retorno = sem erro.
      required(produto.nome, { message: this.texto('validacao.nome') });
      validate(produto.nome, ({ value }) =>
        value() === '' || value().trim()
          ? undefined
          : { kind: 'vazio', message: this.idiomaService.traduzir('validacao.nome') },
      );
      maxLength(produto.nome, 120, { message: this.texto('validacao.maximo', { maximo: 120 }) });
      maxLength(produto.descricao, 1000, {
        message: this.texto('validacao.maximo', { maximo: 1000 }),
      });

      required(produto.categoria, { message: this.texto('validacao.categoria') });

      required(produto.preco, { message: this.texto('validacao.preco') });
      min(produto.preco, 0, { message: this.texto('validacao.negativo') });
      // As casas decimais ficam por conta da API, de propósito: teste com 19,999 e veja o erro dela
      // aparecer no campo, igual aos outros.

      required(produto.estoque, { message: this.texto('validacao.estoque') });
      min(produto.estoque, 0, { message: this.texto('validacao.negativo') });
    },
    {
      submission: {
        action: () => this.salvar(),
        // Tentou salvar com erro: leva o foco ao primeiro campo com problema.
        onInvalid: () => this.focarPrimeiroErro(),
      },
    },
  );

  /** Devolve a função que traduz, para o Signal Forms chamar sempre que o idioma mudar. */
  private texto(chave: Chave, parametros?: Parametros): () => string {
    return () => this.idiomaService.traduzir(chave, parametros);
  }

  /**
   * Chama a API e interpreta o resultado. O que este método DEVOLVE são erros de campo: o Signal Forms os
   * guarda junto com os da validação local e os apaga quando o usuário mexe no campo.
   */
  private async salvar(): Promise<ValidationError.WithOptionalFieldTree[] | undefined> {
    this.falha.set(undefined);
    // O aviso do salvamento anterior ("produto salvo") não pode aparecer junto com um erro deste.
    this.avisoService.limpar();
    const { sku, ...campos } = this.campos();
    // A validação passou, então categoria, preço e estoque estão preenchidos. O TypeScript não tem como
    // saber disso, e o "as" é a nossa garantia para ele.
    const dados = campos as DadosDoProduto;
    try {
      const atual = this.produto.hasValue() ? this.produto.value() : undefined;
      const salvo = atual
        ? await this.produtoService.editar(atual.id, { ...dados, versao: atual.versao })
        : await this.produtoService.cadastrar({ ...dados, sku });
      this.avisoService.mostrar('form.salvo', { nome: salvo.nome });
      await this.router.navigate(['/produtos'], { queryParamsHandling: 'preserve' });
      return undefined;
    } catch (erro) {
      return this.tratarFalha(lerErroDaApi(erro));
    }
  }

  /** Separa: erro de campo conhecido vai para o campo; o resto vai para o alerta no topo. */
  private tratarFalha(erro: ErroDaApi): ValidationError.WithOptionalFieldTree[] | undefined {
    // Nome que a API usa -> campo da tela. É aqui que "erros": { "sku": "..." } acha o lugar dele.
    const campos: Record<string, FieldTree<unknown> | undefined> = {
      sku: this.formulario.sku,
      nome: this.formulario.nome,
      descricao: this.formulario.descricao,
      categoria: this.formulario.categoria,
      preco: this.formulario.preco,
      estoque: this.formulario.estoque,
    };
    const nosCampos = Object.entries(erro.campos).flatMap(([nome, message]) => {
      const fieldTree = campos[nome];
      return fieldTree ? [{ kind: 'api', message, fieldTree }] : [];
    });
    if (nosCampos.length === 0) {
      this.falha.set(erro);
      return undefined;
    }
    // Os erros só entram no formulário depois deste retorno; o foco espera por eles.
    setTimeout(() => this.focarPrimeiroErro());
    return nosCampos;
  }

  private focarPrimeiroErro(): void {
    this.formulario().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  /** Depois de um conflito: busca a versão atual e joga fora o que foi digitado. */
  protected recarregar(): void {
    this.falha.set(undefined);
    this.produto.reload();
    this.formulario().reset(); // limpa o "já visitado" dos campos; os valores chegam com o produto
    this.focoService.focarTitulo(); // o botão clicado some junto com o alerta
  }

  /** Falhou ao ABRIR o produto: busca outra vez. */
  protected tentarDeNovo(): void {
    this.produto.reload();
    this.focoService.focarTitulo();
  }
}
