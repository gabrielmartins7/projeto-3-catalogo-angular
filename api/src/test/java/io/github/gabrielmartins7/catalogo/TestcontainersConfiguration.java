package io.github.gabrielmartins7.catalogo;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.mysql.MySQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * Sobe um MySQL de verdade, num container descartável, para os testes de integração.
 *
 * <p><b>Por que não usar o H2 (banco em memória)?</b> Porque ele não é o MySQL. Ordenação de acentos,
 * tipos de coluna e, principalmente, a escolha de índices são diferentes. Um teste verde no H2 pode
 * quebrar em produção.
 *
 * <p>A porta é sorteada a cada execução, então não há conflito com o MySQL do compose (3307) nem com
 * outro MySQL da máquina (3306).
 */
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

	/**
	 * {@code @ServiceConnection} lê endereço, usuário e senha do container e configura o DataSource.
	 * Sem ela, seria preciso preencher {@code spring.datasource.url} na mão com a porta sorteada.
	 *
	 * <p>A versão é a mesma do compose.yaml: 9.7, a LTS (suporte longo). Evite {@code latest}: ela muda
	 * sozinha, e o teste que passou ontem pode falhar hoje sem ninguém mexer no código.
	 */
	@Bean
	@ServiceConnection
	MySQLContainer mysqlContainer() {
		return new MySQLContainer(DockerImageName.parse("mysql:9.7"));
	}

}
