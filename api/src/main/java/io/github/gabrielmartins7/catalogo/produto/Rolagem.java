package io.github.gabrielmartins7.catalogo.produto;

import java.util.List;

/**
 * Um trecho da lista, na paginação por cursor.
 *
 * @param proximo mande de volta em {@code ?cursor=} para receber a continuação; {@code null} = acabou
 */
public record Rolagem<T>(List<T> itens, String proximo) {
}
