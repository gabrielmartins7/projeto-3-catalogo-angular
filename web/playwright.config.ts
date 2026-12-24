import { defineConfig } from '@playwright/test';

/**
 * Testes de ponta a ponta (e2e, "end to end"): Chrome, Angular, Spring e MySQL de verdade, juntos.
 *
 *   npm run e2e                roda tudo, sem abrir janela
 *   npm run e2e -- --ui        abre o painel: escolha o teste e veja cada passo na tela
 *   npm run e2e -- --headed    roda com o Chrome visível
 *
 * As portas são outras (4201 e 8082), então dá para rodar com o seu ambiente ligado. O banco também é outro:
 * um MySQL descartável, criado no começo e apagado no fim. O seu, na 3307, não é tocado.
 */
const TELA = 'http://localhost:4201';
const API = 'http://localhost:8082';
const windows = process.platform === 'win32';

export default defineConfig({
  testDir: 'e2e',
  // Os testes rodam ao mesmo tempo. Só funciona porque cada um cria os próprios produtos (veja apoio.ts).
  fullyParallel: true,
  // Navegadores ao mesmo tempo. Mais que isso disputa o processador com o Spring e o MySQL e atrasa todos.
  // Na esteira são 2, porque a máquina do GitHub tem só 4 processadores para tudo.
  // process.env['CI']: variável que o GitHub Actions cria sozinho, com o valor "true".
  workers: process.env['CI'] ? 2 : 4,
  // Na esteira, falha se alguém esquecer um test.only, que faria todos os outros serem pulados.
  forbidOnly: !!process.env['CI'],
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: TELA,
    // Usa o Chrome instalado na máquina, em vez de baixar um navegador só para os testes.
    channel: 'chrome',
    // O idioma do navegador simulado. A tela abre em português por causa dele.
    locale: 'pt-BR',
    // Se falhar, guarda a gravação: cada clique, com a tela, a rede e o console. Abra com
    //   npx playwright show-report
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'aquecimento', testMatch: 'aquecimento.setup.ts' },
    // dependencies: só começa depois que o aquecimento passar.
    { name: 'chrome', dependencies: ['aquecimento'] },
  ],
  // O Playwright sobe os dois, espera o "url" responder, roda os testes e desliga tudo.
  webServer: [
    {
      name: 'api',
      // test-run usa a TestCatalogoApplication: a API de verdade, com o MySQL do Testcontainers.
      // docker.compose.enabled=false é o que impede que ela use o seu banco do compose.yaml.
      command:
        (windows ? '.\\mvnw.cmd' : './mvnw') +
        ' -q spring-boot:test-run "-Dspring-boot.run.arguments=--server.port=8082 --spring.docker.compose.enabled=false"',
      cwd: '../api',
      url: `${API}/actuator/health`,
      timeout: 180_000, // na primeira vez, o Maven e o Docker podem ter o que baixar
      // Nunca aproveita algo que já esteja na porta: os testes gravam dados, e poderia ser outro banco.
      reuseExistingServer: false,
    },
    {
      name: 'tela',
      command: 'npm start -- --port 4201 --live-reload=false',
      env: { API_URL: API }, // lido pelo proxy.conf.mjs
      url: TELA,
      timeout: 120_000,
      reuseExistingServer: false,
    },
  ],
});
