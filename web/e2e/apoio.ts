import { expect, Page } from '@playwright/test';
import { randomInt } from 'node:crypto';

export interface Produto {
  sku: string;
  nome: string;
  preco: string;
}

/**
 * Dados que nenhum outro teste usa. Exemplo: { sku: 'TST-4839201', nome: 'Produto 4839201', ... }
 *
 * Se dois testes mexessem no mesmo produto, um quebraria o outro, dependendo de quem chegasse antes. É a
 * causa mais comum de teste que "às vezes falha".
 */
export function produtoUnico(): Produto {
  const numero = randomInt(1_000_000, 10_000_000);
  return { sku: `TST-${numero}`, nome: `Produto ${numero}`, preco: '19.99' };
}

/** Cadastra direto na API. É para PREPARAR o cenário; o cadastro pela tela tem o teste dele. */
export async function cadastrarPelaApi(page: Page, produto: Produto): Promise<number> {
  const resposta = await page.request.post('/api/produtos', {
    data: { ...produto, preco: Number(produto.preco), categoria: 'CASA', estoque: 5 },
  });
  expect(resposta.status()).toBe(201);
  return (await resposta.json()).id;
}

/**
 * Preenche como o usuário: acha cada campo pelo RÓTULO, e não por id ou classe. Se o rótulo sumir, ou se
 * desligar do campo, o teste falha, e com razão.
 */
export async function preencher(page: Page, produto: Produto): Promise<void> {
  const formulario = page.locator('form');
  await formulario.getByLabel('SKU').fill(produto.sku);
  await formulario.getByLabel('Nome').fill(produto.nome);
  await formulario.getByLabel('Categoria').selectOption('Casa');
  await formulario.getByLabel('Preço').fill(produto.preco);
  await formulario.getByLabel('Estoque').fill('5');
}
