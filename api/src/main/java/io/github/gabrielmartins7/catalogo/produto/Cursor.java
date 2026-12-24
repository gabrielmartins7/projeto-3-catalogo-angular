package io.github.gabrielmartins7.catalogo.produto;

import io.github.gabrielmartins7.catalogo.erro.CampoInvalidoException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import org.springframework.data.domain.ScrollPosition;

/**
 * O marcador de "onde parei": ordem usada, id e valor do último item. Exemplo:
 * <pre>"preco,desc|11|74.50"  -> em Base64 ->  "cHJlY28sZGVzY3wxMXw3NC41MA"</pre>
 *
 * <p>O Base64 só deixa o texto seguro para a URL. <b>Não é segredo nem assinatura:</b> qualquer pessoa pode
 * ler e alterar. Por isso o conteúdo é conferido na volta, como qualquer dado vindo de fora.
 */
final class Cursor {

	private Cursor() {
	}

	/** Cria o cursor que aponta para depois deste produto. */
	static String depoisDe(Produto ultimo, FiltroDeProdutos filtro) {
		Object valor = switch (filtro.campoDaOrdem()) {
			case "nome" -> ultimo.getNome();
			case "preco" -> ultimo.getPreco();
			case "estoque" -> ultimo.getEstoque();
			case "criadoEm" -> ultimo.getCriadoEm();
			default -> throw new IllegalStateException("ordem sem cursor: " + filtro.ordem());
		};
		// O valor vai por último porque o nome pode conter "|".
		String texto = filtro.ordem() + "|" + ultimo.getId() + "|" + valor;
		return Base64.getUrlEncoder().withoutPadding().encodeToString(texto.getBytes(StandardCharsets.UTF_8));
	}

	/** Faz o caminho inverso. Cursor adulterado, ou de outra ordenação, responde 400 no campo "cursor". */
	static ScrollPosition ler(String cursor, FiltroDeProdutos filtro) {
		try {
			String texto = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
			String[] partes = texto.split("\\|", 3);
			// Cursor feito para "preco" não serve para "nome": compararia nome com um preço.
			if (partes.length != 3 || !partes[0].equals(filtro.ordem())) {
				throw invalido();
			}
			// Cada valor volta ao tipo da coluna; o Spring Data compara com a entidade.
			Object valor = switch (filtro.campoDaOrdem()) {
				case "preco" -> new BigDecimal(partes[2]);
				case "estoque" -> Integer.valueOf(partes[2]);
				case "criadoEm" -> Instant.parse(partes[2]);
				default -> partes[2];
			};
			return ScrollPosition.forward(Map.of(filtro.campoDaOrdem(), valor, "id", Long.valueOf(partes[1])));
		}
		// Base64 e número inválidos lançam IllegalArgumentException; data inválida, DateTimeException.
		catch (IllegalArgumentException | java.time.DateTimeException erro) {
			throw invalido();
		}
	}

	private static CampoInvalidoException invalido() {
		return new CampoInvalidoException("cursor", "inválido para esta ordenação; recomece sem cursor");
	}

}
