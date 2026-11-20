# Lojinha a Graciosa

Projeto de desenvolvimento de um e-commerce para a Lojinha a Graciosa, que vende itens variados de papelaria, presentes e serviço de impressão. A aplicação permite navegar pelas categorias, pesquisar e visualizar produtos, além de apresentar destaques da loja. Também possui cadastro e login de usuários e uma área administrativa para gerenciar categorias, produtos e destaques.

## Tecnologias e dados

A interface foi construída com React e Vite, com estilos e componentes do Bootstrap. Firebase Authentication é usado para as contas; o Cloud Firestore armazena os perfis, os dados do catálogo e o carrinho de usuários autenticados. O carrinho de visitantes fica no `localStorage`; ao entrar na conta, os itens são mesclados.

## Escopo atual

O carrinho de uma conta é salvo no Firestore e pode ser carregado em outros dispositivos; o carrinho de visitante fica apenas neste navegador. Ao entrar na conta, os dois carrinhos são mesclados. O formulário de impressão é apenas demonstrativo, e o projeto ainda não processa pagamentos, pedidos ou entregas.

## Executar localmente

```bash
npm install
npm run dev
```
