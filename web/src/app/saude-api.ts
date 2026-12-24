import { httpResource } from '@angular/common/http';
import { Component, computed } from '@angular/core';

/** Parte que interessa da resposta do Actuator. Exemplo: { "status": "UP" } */
interface Saude {
  status: string;
}

/**
 * Mostra se a API está no ar. Serve para provar o caminho completo:
 * navegador -> ng serve (proxy) -> Spring -> MySQL.
 */
@Component({
  selector: 'app-saude-api',
  template: `
    <!-- role="status": o leitor de tela anuncia a mudança do texto sem tirar o foco do usuário. -->
    <p role="status">{{ mensagem() }}</p>
    <button type="button" (click)="saude.reload()">Verificar de novo</button>
  `,
})
export class SaudeApi {
  /**
   * httpResource faz o GET e devolve signals: value(), isLoading(), error().
   * Não precisa de subscribe nem de unsubscribe: ao sair da tela, ele cancela a requisição.
   */
  protected readonly saude = httpResource<Saude>(() => '/actuator/health');

  /**
   * computed: valor derivado, recalculado só quando um signal lido aqui dentro muda.
   *
   * A ordem importa: com erro, ler value() LANÇA exceção. Por isso o error() vem antes.
   * Exemplo: Spring desligado -> o proxy responde 5xx -> error() preenchido -> "fora do ar".
   */
  protected readonly mensagem = computed(() => {
    if (this.saude.isLoading()) return 'Verificando a API...';
    if (this.saude.error()) return 'API fora do ar';
    return this.saude.value()?.status === 'UP' ? 'API no ar' : 'API com problema';
  });
}
