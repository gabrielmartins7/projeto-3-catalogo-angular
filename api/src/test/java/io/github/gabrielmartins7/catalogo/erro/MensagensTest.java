package io.github.gabrielmartins7.catalogo.erro;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Properties;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Confere os arquivos de mensagens sem subir o Spring: leva milissegundos. */
class MensagensTest {

	private static Properties ler(String arquivo) throws IOException {
		var mensagens = new Properties();
		try (var entrada = MensagensTest.class.getResourceAsStream(arquivo);
				var leitor = new InputStreamReader(entrada, StandardCharsets.UTF_8)) {
			mensagens.load(leitor);
		}
		return mensagens;
	}

	/** "use até {integer} dígitos e {fraction} casas" devolve [{fraction}, {integer}]. */
	private static List<String> marcadores(String texto) {
		return Pattern.compile("\\{\\w+}").matcher(texto).results().map(MatchResult::group).sorted().toList();
	}

	@ParameterizedTest
	@ValueSource(strings = {"/messages_en.properties", "/messages_es.properties"})
	void traducaoTemOsMesmosCodigosEMarcadoresDoPortugues(String arquivo) throws IOException {
		Properties portugues = ler("/messages.properties");
		Properties traducao = ler(arquivo);
		assertThat(traducao.stringPropertyNames()).isEqualTo(portugues.stringPropertyNames());
		for (String codigo : portugues.stringPropertyNames()) {
			assertThat(traducao.getProperty(codigo)).as(codigo).isNotBlank();
			assertThat(marcadores(traducao.getProperty(codigo))).as(codigo)
					.isEqualTo(marcadores(portugues.getProperty(codigo)));
		}
	}

}
