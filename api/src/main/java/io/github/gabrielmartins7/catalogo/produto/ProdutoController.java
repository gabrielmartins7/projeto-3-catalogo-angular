package io.github.gabrielmartins7.catalogo.produto;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints de produto. O prefixo /api é o que o proxy do Angular repassa para cá. */
@RestController
@RequestMapping("/api/produtos")
class ProdutoController {

	private final ProdutoService service;

	ProdutoController(ProdutoService service) {
		this.service = service;
	}

	/**
	 * Sem {@code @RequestBody} no parâmetro, o Spring monta o filtro com os parâmetros da URL.
	 * O {@code @Valid} confere as anotações do record; se algo falhar, responde 400 e este método nem roda.
	 */
	@GetMapping
	Pagina<ProdutoResumo> listar(@Valid FiltroDeProdutos filtro) {
		return service.listar(filtro);
	}

	/**
	 * Rolagem por cursor. Aceita os mesmos filtros; {@code pagina} é ignorada. Exemplo de uso:
	 * <pre>
	 * GET /api/produtos/rolagem?ordem=preco                 -> { "itens": [...], "proximo": "cHJl..." }
	 * GET /api/produtos/rolagem?ordem=preco&amp;cursor=cHJl...  -> os próximos 20
	 * </pre>
	 */
	@GetMapping("/rolagem")
	Rolagem<ProdutoResumo> rolar(@Valid FiltroDeProdutos filtro, @RequestParam(required = false) String cursor) {
		return service.rolar(filtro, cursor);
	}

}
