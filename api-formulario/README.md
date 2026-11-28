# API do formulário de impressão

Recebe as respostas e arquivos do formulário, salva um PDF com os dados do pedido e envia um e-mail com o PDF e cada arquivo original como anexos individuais.

## Configuração

Requer Node.js 20.6 ou superior.

```bash
npm install
```

Copie `.env.example` para `.env` e informe os dados SMTP. Para Gmail, use uma senha de app. `EMAIL_TO` é o endereço que receberá os pedidos e `ORIGENS_PERMITIDAS` deve conter a origem do site.

```bash
npm start
```

A API fica disponível em `http://localhost:3000/api/formulario`. O frontend usa esse endereço por padrão; defina `VITE_API_URL` no `.env` da raiz para alterar a URL. Para executar os testes, use `npm test`.

## Limites e armazenamento

São aceitos até 5 arquivos, com limite de 10 MB por arquivo e 18 MB no total. Os arquivos são anexados individualmente ao e-mail, não incorporados ao PDF. O PDF gerado é salvo em `respostas/`; os arquivos enviados não são armazenados no servidor.

Os PDFs podem conter dados pessoais: restrinja o acesso à pasta e defina um prazo de retenção antes de publicar. Em hospedagem serverless, use armazenamento persistente. CORS não impede chamadas diretas à API; adicione uma proteção contra spam antes de disponibilizar publicamente.
