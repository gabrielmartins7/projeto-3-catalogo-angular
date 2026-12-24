package io.github.gabrielmartins7.catalogo.erro;

import java.util.Map;
import java.util.TreeMap;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import tools.jackson.databind.DatabindException;

/**
 * Transforma exceções em respostas de erro, num lugar só. Formato Problem Details (RFC 9457):
 * <pre>
 * {
 *   "title": "Bad Request", "status": 400, "detail": "Dados inválidos",
 *   "erros": { "tamanho": "use de 1 a 100", "categoria": "valor inválido: XYZ" }
 * }
 * </pre>
 * O mapa {@code erros} usa o nome do campo como chave. É ele que vai permitir, na etapa 6, mostrar cada
 * mensagem embaixo do campo certo do formulário.
 */
@RestControllerAdvice
class TratadorDeErros {

	/** O {@code @Valid} reprovou algum campo, ou o texto da URL não pôde ser convertido. */
	@ExceptionHandler(MethodArgumentNotValidException.class)
	ProblemDetail dadosInvalidos(MethodArgumentNotValidException erro) {
		Map<String, String> erros = new TreeMap<>(); // ordem alfabética: resposta sempre igual
		for (FieldError campo : erro.getBindingResult().getFieldErrors()) {
			// Dois erros no mesmo campo: fica o primeiro.
			erros.putIfAbsent(campo.getField(), mensagem(campo));
		}
		return problema(erros);
	}

	@ExceptionHandler(CampoInvalidoException.class)
	ProblemDetail campoInvalido(CampoInvalidoException erro) {
		return problema(Map.of(erro.getCampo(), erro.getMessage()));
	}

	/**
	 * O JSON não pôde virar objeto. Dois casos:
	 * <ul>
	 * <li>Valor de tipo errado num campo ({@code "categoria": "XYZ"}, {@code "preco": "caro"}): o Jackson
	 * informa o caminho, e respondemos no campo certo, como nos outros erros.</li>
	 * <li>JSON quebrado ou ausente: não há campo para culpar.</li>
	 * </ul>
	 */
	@ExceptionHandler(HttpMessageNotReadableException.class)
	ProblemDetail corpoIlegivel(HttpMessageNotReadableException erro) {
		if (erro.getCause() instanceof DatabindException causa && !causa.getPath().isEmpty()
				&& causa.getPath().getLast().getPropertyName() != null) {
			return problema(Map.of(causa.getPath().getLast().getPropertyName(), "valor inválido"));
		}
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "O corpo da requisição não é um JSON válido");
	}

	@ExceptionHandler(NaoEncontradoException.class)
	ProblemDetail naoEncontrado(NaoEncontradoException erro) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, erro.getMessage());
	}

	/**
	 * Duas pessoas editaram o mesmo registro. 409 Conflict, e não 400: os dados enviados estão certos, o que
	 * mudou foi o estado no servidor. A tela deve oferecer recarregar.
	 *
	 * <p>A primeira exceção vem da nossa comparação; a segunda, do {@code @Version} do Hibernate.
	 */
	@ExceptionHandler({ConflitoDeVersaoException.class, OptimisticLockingFailureException.class})
	ProblemDetail conflitoDeVersao() {
		return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
				"Outra pessoa alterou este registro. Recarregue e refaça a sua alteração.");
	}

	/**
	 * isBindingFailure = falhou a CONVERSÃO (precoMin=abc, categoria=XYZ), antes da validação. A mensagem
	 * padrão do Spring mostraria nomes de classes Java ao usuário, então ela é trocada por uma simples.
	 */
	private static String mensagem(FieldError campo) {
		return campo.isBindingFailure() ? "valor inválido: " + campo.getRejectedValue() : campo.getDefaultMessage();
	}

	private static ProblemDetail problema(Map<String, String> erros) {
		var problema = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Dados inválidos");
		problema.setProperty("erros", erros);
		return problema;
	}

}
