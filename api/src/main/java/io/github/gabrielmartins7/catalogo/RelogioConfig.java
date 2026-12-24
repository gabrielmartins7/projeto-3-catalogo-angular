package io.github.gabrielmartins7.catalogo;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Relógio da aplicação. Injetado, e não {@code Instant.now()} direto, para um teste poder trocar a hora. */
@Configuration
class RelogioConfig {

	@Bean
	Clock relogio() {
		return Clock.systemUTC();
	}

}
