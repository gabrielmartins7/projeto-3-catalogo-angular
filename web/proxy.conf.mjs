// Proxy do servidor de desenvolvimento (ng serve).
//
// O problema: a tela roda em localhost:4200 e a API em localhost:8080. Porta diferente é
// "origem" diferente, e o navegador bloqueia a leitura da resposta (regra de CORS).
//
// A solução: o navegador só fala com a 4200, e o ng serve repassa para a 8080:
//   navegador -> http://localhost:4200/actuator/health
//   ng serve  -> http://localhost:8080/actuator/health
//
// Assim o código usa caminhos relativos ("/api/...") e a API não precisa liberar CORS.
// Em produção, quem faz este papel é o servidor web (nginx, por exemplo).
//
// API_URL: os testes de ponta a ponta sobem outra API, na 8082, e avisam por esta variável.
const api = { target: process.env.API_URL ?? 'http://localhost:8080', secure: false };

export default {
  '/api': api, // endpoints do catálogo, a partir da etapa 2
  '/actuator': api, // saúde da API, usada na tela inicial
};
