import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { cadastrarPelaApi, preencher, produtoUnico } from './apoio';

/**
 * O axe na página desenhada de verdade. É o que faltava nos testes rápidos: aqui há cores, e o contraste pode
 * ser medido. Por isso tudo roda duas vezes, no tema claro e no escuro.
 */
async function conferir(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target} -> ${n.failureSummary}`)),
  ).toEqual([]);
}

for (const tema of ['light', 'dark'] as const) {
  test.describe(`acessibilidade, tema ${tema}`, () => {
    test.use({ colorScheme: tema });

    test('lista, com produtos e com erro no filtro', async ({ page }) => {
      await page.goto('/produtos');
      // Espera o conteúdo antes de medir; senão, o axe aprovaria uma página ainda vazia.
      await expect(page.getByRole('rowheader').first()).toBeVisible();
      await conferir(page);

      await page.goto('/produtos?precoMin=100&precoMax=50');
      await expect(page.getByRole('alert')).toBeVisible();
      await conferir(page);
    });

    test('formulário, com erros e com o alerta de conflito', async ({ page }) => {
      await page.goto('/produtos/novo');
      await page.getByRole('button', { name: 'Salvar' }).click();
      await expect(page.getByText('informe o SKU')).toBeVisible();
      await conferir(page);

      const produto = produtoUnico();
      const id = await cadastrarPelaApi(page, produto);
      await page.goto(`/produtos/${id}`);
      await expect(page.getByLabel('Nome')).toHaveValue(produto.nome);
      // Alguém salva por fora, e a versão aberta na tela fica velha.
      const resposta = await page.request.put(`/api/produtos/${id}`, {
        data: { nome: 'Outro', categoria: 'CASA', preco: 1, estoque: 1, versao: 0 },
      });
      expect(resposta.ok()).toBe(true);
      await page.getByRole('button', { name: 'Salvar' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await conferir(page);
    });
  });
}

test('cadastra usando só o teclado', async ({ page }) => {
  const produto = produtoUnico();
  await page.goto('/produtos');
  await page.getByRole('link', { name: 'Novo produto' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Novo produto' })).toBeFocused();

  // "Casa" digitado num <select> escolhe a opção, como faria um usuário.
  for (const valor of [produto.sku, produto.nome, 'Casa', '10', '3']) {
    await page.keyboard.press('Tab');
    await page.keyboard.type(valor);
  }
  await page.keyboard.press('Enter');
  await expect(page.getByText(`${produto.nome}: produto salvo.`)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Produtos', exact: true })).toBeFocused();
});
