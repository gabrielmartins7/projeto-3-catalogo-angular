package io.github.gabrielmartins7.catalogo.produto;

import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints de produto. O prefixo /api é o que o proxy do Angular repassa para cá. */
@RestController
@RequestMapping("/api/produtos")
class ProdutoController {

	private final ProdutoService produtoService;

	ProdutoController(ProdutoService produtoService) {
		this.produtoService = produtoService;
	}

	/**
	 * Sem {@code @RequestBody} no parâmetro, o Spring monta o filtro com os parâmetros da URL.
	 * O {@code @Valid} confere as anotações do record; se algo falhar, responde 400 e este método nem roda.
	 */
	@GetMapping
	Pagina<ProdutoResumo> listar(@Valid FiltroDeProdutos filtro) {
		return produtoService.listar(filtro);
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
		return produtoService.rolar(filtro, cursor);
	}

	/** O \d+ só aceita números: sem ele, /api/produtos/abc daria erro de conversão em vez de 404. */
	@GetMapping("/{id:\\d+}")
	ProdutoDetalhe buscar(@PathVariable Long id) {
		return produtoService.buscar(id);
	}

	/** 201 Created, com o endereço do produto novo no header Location. Exemplo: /api/produtos/25 */
	@PostMapping
	ResponseEntity<ProdutoDetalhe> cadastrar(@Valid @RequestBody CadastroDeProduto cadastro) {
		ProdutoDetalhe produto = produtoService.cadastrar(cadastro);
		return ResponseEntity.created(URI.create("/api/produtos/" + produto.id())).body(produto);
	}

	/** PUT troca o produto inteiro: campo opcional ausente fica vazio. (PATCH mudaria só o que foi enviado.) */
	@PutMapping("/{id:\\d+}")
	ProdutoDetalhe editar(@PathVariable Long id, @Valid @RequestBody EdicaoDeProduto edicao) {
		return produtoService.editar(id, edicao);
	}

}
