import { expect, test } from '@playwright/test';
import { cadastrarPelaApi, produtoUnico } from './apoio';

/**
 * Roda sozinho, antes de todos. Com tudo recém-ligado, a primeira visita e a primeira gravação são bem mais
 * lentas que as seguintes. Sem este passo, quem pagaria por isso seria o primeiro teste da fila, que às vezes
 * passaria do tempo e falharia sem haver defeito.
 *
 * De quebra, se a tela, a API ou o banco não subiram direito, é aqui que aparece, uma vez só.
 */
test('tela, API e banco respondem', async ({ page }) => {
  await cadastrarPelaApi(page, produtoUnico());
  await page.goto('/produtos/novo');
  await expect(page.getByLabel('SKU')).toBeVisible({ timeout: 20_000 });
});
