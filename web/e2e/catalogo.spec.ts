import { expect, test } from '@playwright/test';
import { cadastrarPelaApi, preencher, produtoUnico } from './apoio';

/**
 * As jornadas principais, do clique até o MySQL. São poucas de propósito: cada uma custa segundos, e os
 * detalhes já estão nos testes rápidos da tela e da API. Aqui se prova que as partes combinam. Exemplo: se a
 * API renomear "preco" para "valor", os testes de cada lado seguem verdes, e só estes falham.
 *
 * Não há nenhum "espere 2 segundos": o expect(...) do Playwright repete a conferência até passar, por até 5 s.
 */

test('cadastra um produto, encontra na busca e edita', async ({ page }) => {
  const produto = produtoUnico();
  await page.goto('/produtos');
  await page.getByRole('link', { name: 'Novo produto' }).click();
  await preencher(page, produto);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText(`${produto.nome}: produto salvo.`)).toBeVisible();

  await page.getByLabel('Buscar').fill(produto.sku);
  await expect(page.getByText('1 produto encontrado.')).toBeVisible();
  const linha = page.getByRole('row', { name: produto.nome });
  await expect(linha).toContainText('Casa');
  await expect(linha).toContainText(/R\$\s19,99/);

  await linha.getByRole('link').click();
  await expect(page.getByLabel('SKU')).toHaveJSProperty('readOnly', true);
  await page.getByLabel('Preço').fill('1500');
  await page.getByRole('button', { name: 'Salvar' }).click();
  // Voltou para a lista com a busca de antes, já com o preço novo.
  await expect(page).toHaveURL(`/produtos?busca=${produto.sku}`);
  await expect(linha).toContainText(/R\$\s1\.500,00/);
});

test('o filtro fica na URL e sobrevive ao F5', async ({ page }) => {
  await page.goto('/produtos');
  await page.getByLabel('Buscar').fill('cafe');
  await expect(page).toHaveURL('/produtos?busca=cafe');
  await page.getByLabel('Categoria').selectOption('Casa');
  await page.getByRole('button', { name: 'Preço' }).click();
  await expect(page).toHaveURL('/produtos?busca=cafe&categoria=CASA&ordem=preco,asc');

  // Do mais barato para o mais caro. "cafe" achou "Café": quem ignora o acento é o MySQL.
  const nomes = page.getByRole('rowheader');
  await expect(nomes).toHaveText(['Café em grãos 1 kg', 'Cafeteira italiana']);

  await page.reload();
  await expect(nomes).toHaveText(['Café em grãos 1 kg', 'Cafeteira italiana']);
  await expect(page.getByLabel('Buscar')).toHaveValue('cafe');
  await expect(page.getByLabel('Categoria')).toHaveValue('CASA');
});

test('mostra no campo certo os erros que só a API conhece', async ({ page }) => {
  const existente = produtoUnico();
  await cadastrarPelaApi(page, existente);
  await page.goto('/produtos/novo');

  // A tela não confere casas decimais; quem recusa é a API.
  await preencher(page, { ...produtoUnico(), preco: '19.999' });
  await page.getByRole('button', { name: 'Salvar' }).click();
  // Descrição acessível = o texto que o leitor de tela lê junto com o campo.
  const preco = page.getByLabel('Preço');
  await expect(preco).toHaveAccessibleDescription('use até 8 dígitos e 2 casas decimais');
  await expect(preco).toBeFocused();

  // Só o índice único do banco sabe que o SKU já existe.
  await preencher(page, existente);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByLabel('SKU')).toHaveAccessibleDescription(
    'já existe um produto com este SKU',
  );
});

test('duas pessoas editam o mesmo produto, e ninguém perde trabalho', async ({ page, browser }) => {
  const produto = produtoUnico();
  const id = await cadastrarPelaApi(page, produto);
  // Dois contextos = dois navegadores separados, como dois computadores.
  const ana = page;
  const outroNavegador = await browser.newContext();
  const beto = await outroNavegador.newPage();
  for (const pessoa of [ana, beto]) {
    await pessoa.goto(`/produtos/${id}`);
    await expect(pessoa.getByLabel('Nome')).toHaveValue(produto.nome);
  }

  await ana.getByLabel('Nome').fill('Nome da Ana');
  await ana.getByRole('button', { name: 'Salvar' }).click();
  await expect(ana.getByText('Nome da Ana: produto salvo.')).toBeVisible();

  await beto.getByLabel('Nome').fill('Nome do Beto');
  await beto.getByRole('button', { name: 'Salvar' }).click();
  await expect(beto.getByRole('alert')).toContainText('Outra pessoa alterou este produto');
  await expect(beto.getByLabel('Nome')).toHaveValue('Nome do Beto'); // o texto dele continua lá

  await beto.getByRole('button', { name: 'Descartar a minha edição' }).click();
  await expect(beto.getByLabel('Nome')).toHaveValue('Nome da Ana');
  await outroNavegador.close();
});

test.describe('navegador em espanhol', () => {
  test.use({ locale: 'es-AR' });

  test('abre em espanhol, troca para inglês e lembra da escolha', async ({ page }) => {
    await page.goto('/produtos?precoMin=100&precoMax=50');
    await expect(page.getByRole('heading', { name: 'Productos', exact: true })).toBeVisible();
    // Esta mensagem vem da API: prova que o idioma chegou até o Spring.
    await expect(page.getByLabel('Precio máximo')).toHaveAccessibleDescription(
      'debe ser mayor o igual que el precio mínimo',
    );

    await page.getByLabel('Idioma').selectOption('English');
    await expect(page.getByLabel('Maximum price')).toHaveAccessibleDescription(
      'must be greater than or equal to the minimum price',
    );
    await page.reload();
    await expect(page).toHaveTitle('Products | Catalog');
  });
});
