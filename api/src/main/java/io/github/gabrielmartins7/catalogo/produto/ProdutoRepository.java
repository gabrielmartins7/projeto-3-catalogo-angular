package io.github.gabrielmartins7.catalogo.produto;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

/**
 * Acesso à tabela produto. O Spring Data cria a implementação sozinho.
 *
 * <p>{@code JpaSpecificationExecutor} acrescenta o {@code findAll(Specification, Pageable)}, que junta
 * filtros dinâmicos, ordenação e paginação.
 */
interface ProdutoRepository extends JpaRepository<Produto, Long>, JpaSpecificationExecutor<Produto> {
}
