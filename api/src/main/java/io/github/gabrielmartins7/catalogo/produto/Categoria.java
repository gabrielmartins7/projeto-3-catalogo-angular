package io.github.gabrielmartins7.catalogo.produto;

/**
 * Categorias possíveis. No banco fica o nome da constante, em texto. Exemplo: 'LIVROS'.
 *
 * <p>Renomear uma constante exige migração (UPDATE nas linhas antigas); criar uma nova, não.
 */
public enum Categoria {
	ELETRONICOS, LIVROS, CASA, ESPORTE, BRINQUEDOS, BELEZA
}
