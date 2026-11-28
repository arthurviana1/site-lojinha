# Lojinha a Graciosa

Projeto de desenvolvimento de um e-commerce para a Lojinha a Graciosa, que vende itens variados de papelaria, presentes e serviço de impressão. A aplicação permite navegar pelas categorias, pesquisar e visualizar produtos, além de apresentar destaques da loja. Também possui cadastro e login de usuários e uma área administrativa para gerenciar categorias, produtos e destaques.

## Tecnologias e dados

A interface foi construída com React e Vite, com estilos e componentes do Bootstrap. Firebase Authentication é usado para as contas; o Cloud Firestore armazena os perfis, os dados do catálogo e o carrinho de usuários autenticados. O carrinho de visitantes fica no `localStorage`; ao entrar na conta, os itens são mesclados.

## Escopo atual

O carrinho de uma conta é salvo no Firestore e pode ser carregado em outros dispositivos; o carrinho de visitante fica apenas neste navegador. Ao entrar na conta, os dois carrinhos são mesclados. O formulário de impressão envia os arquivos para a API, que prepara um PDF e encaminha os anexos por e-mail. O site não processa pagamentos.

Usuários autenticados podem registrar pedidos para retirada gratuita na loja ou entrega por uma taxa fixa de R$ 10,00. Cada pedido recebe um protocolo e pode ser acompanhado pelo cliente; a administração atualiza seu andamento. O pagamento é combinado no recebimento ou na retirada, fora do site.

O estoque é informado e ajustado manualmente pelo admin no cadastro de cada produto. O site limita a quantidade com base no valor carregado, mas não baixa nem repõe o estoque automaticamente ao criar ou cancelar pedidos; o admin deve atualizar esses valores manualmente.

## Executar localmente

```bash
npm install
npm install --prefix api-formulario
```

### Formulário de impressão e API de e-mail

O formulário envia os dados como `multipart/form-data`. A API gera um PDF com as respostas e envia esse PDF e cada arquivo selecionado como anexos separados no mesmo e-mail.

Configure a API (Node.js 20.6 ou superior):

Copie `api-formulario/.env.example` para `api-formulario/.env` e configure as credenciais SMTP, o destinatário (`EMAIL_TO`) e a origem do site (`ORIGENS_PERMITIDAS=http://localhost:5173`). Em um terminal, na raiz do projeto, inicie a API:

```bash
npm start --prefix api-formulario
```

Em outro terminal, na raiz do projeto, inicie o site:

```bash
npm run dev
```

O formulário usa `http://localhost:3000/api/formulario` por padrão. Para outra URL, defina `VITE_API_URL` no `.env` da raiz do projeto e configure `ORIGENS_PERMITIDAS` na API para incluir a origem do site. Reinicie o Vite depois de alterar essa variável.

Os arquivos anexados são limitados a 5 por envio, 10 MB por arquivo e 18 MB no total. Os PDFs ficam salvos em `api-formulario/respostas/`; configure armazenamento persistente e uma política de retenção antes de publicar.
