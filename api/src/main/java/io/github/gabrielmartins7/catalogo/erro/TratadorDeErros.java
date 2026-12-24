package io.github.gabrielmartins7.catalogo.erro;

import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.context.MessageSource;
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
 * O mapa {@code erros} usa o nome do campo como chave. É ele que permite à tela mostrar cada mensagem
 * embaixo do campo certo do formulário.
 *
 * <p><b>Idioma:</b> cada método recebe um {@link Locale}, que o Spring tira do header da requisição
 * ({@code Accept-Language: en}). O {@link MessageSource} usa esse idioma para escolher o arquivo:
 * messages_en.properties, messages_es.properties ou, para todo o resto, messages.properties (português).
 */
@RestControllerAdvice
class TratadorDeErros {

	private final MessageSource messageSource;

	TratadorDeErros(MessageSource messageSource) {
		this.messageSource = messageSource;
	}

	/** O {@code @Valid} reprovou algum campo, ou o texto da URL não pôde ser convertido. */
	@ExceptionHandler(MethodArgumentNotValidException.class)
	ProblemDetail dadosInvalidos(MethodArgumentNotValidException erro, Locale idioma) {
		Map<String, String> erros = new TreeMap<>(); // ordem alfabética: resposta sempre igual
		for (FieldError campo : erro.getBindingResult().getFieldErrors()) {
			// Dois erros no mesmo campo: fica o primeiro.
			erros.putIfAbsent(campo.getField(), mensagem(campo, idioma));
		}
		return problema(erros, idioma);
	}

	@ExceptionHandler(CampoInvalidoException.class)
	ProblemDetail campoInvalido(CampoInvalidoException erro, Locale idioma) {
		return problema(Map.of(erro.getCampo(), traduzir(erro.getCodigo(), idioma)), idioma);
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
	ProblemDetail corpoIlegivel(HttpMessageNotReadableException erro, Locale idioma) {
		if (erro.getCause() instanceof DatabindException causa && !causa.getPath().isEmpty()
				&& causa.getPath().getLast().getPropertyName() != null) {
			String campo = causa.getPath().getLast().getPropertyName();
			return problema(Map.of(campo, traduzir("valor.invalido", idioma)), idioma);
		}
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, traduzir("json.invalido", idioma));
	}

	@ExceptionHandler(NaoEncontradoException.class)
	ProblemDetail naoEncontrado(NaoEncontradoException erro, Locale idioma) {
		// O id vai como TEXTO. Como número, o {0} o formataria: "id 999.999" em vez de "id 999999".
		return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND,
				traduzir(erro.getCodigo(), idioma, erro.getId().toString()));
	}

	/**
	 * Duas pessoas editaram o mesmo registro. 409 Conflict, e não 400: os dados enviados estão certos, o que
	 * mudou foi o estado no servidor. A tela deve oferecer recarregar.
	 *
	 * <p>A primeira exceção vem da nossa comparação; a segunda, do {@code @Version} do Hibernate.
	 */
	@ExceptionHandler({ConflitoDeVersaoException.class, OptimisticLockingFailureException.class})
	ProblemDetail conflitoDeVersao(Locale idioma) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, traduzir("conflito", idioma));
	}

	/**
	 * isBindingFailure = falhou a CONVERSÃO (precoMin=abc, categoria=XYZ), antes da validação. A mensagem
	 * padrão do Spring mostraria nomes de classes Java ao usuário, então ela é trocada por uma simples.
	 */
	private String mensagem(FieldError campo, Locale idioma) {
		return campo.isBindingFailure()
				? traduzir("valor.invalido.qual", idioma, String.valueOf(campo.getRejectedValue()))
				: campo.getDefaultMessage(); // já veio traduzida: o Spring resolve os {codigos} das anotações
	}

	private ProblemDetail problema(Map<String, String> erros, Locale idioma) {
		var problema = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, traduzir("dados.invalidos", idioma));
		problema.setProperty("erros", erros);
		return problema;
	}

	/** Exemplo: {@code traduzir("produto.naoEncontrado", idioma, "9")} dá "Nenhum produto com o id 9". */
	private String traduzir(String codigo, Locale idioma, Object... valores) {
		return messageSource.getMessage(codigo, valores, idioma);
	}

}
