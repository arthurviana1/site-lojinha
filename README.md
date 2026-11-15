# Lojinha a Graciosa

Loja acadêmica de papelaria e presentes. O backend desta versão usa **Firebase Authentication** e **Cloud Firestore**; não há servidor próprio.

## Executar o projeto

```bash
npm install
npm run dev
```

Também estão disponíveis `npm run lint` e `npm run build`.

[`src/firebase.js`](./src/firebase.js) inicializa o Firebase e exporta `auth` e `db`. Não coloquem credenciais de administrador nem uma chave do Admin SDK no frontend.

## Visão geral

```text
React (src/App.jsx)
  ├─ Firebase Authentication: cadastro, login, sessão e recuperação de senha
  ├─ Cloud Firestore: catálogo, perfis e identificação de administradores
  └─ localStorage: carrinho local deste navegador
```

O catálogo é conectado ao Firestore por [`src/catalogoFirestore.js`](./src/catalogoFirestore.js). `App.jsx` coordena os dados e os fluxos; os componentes de página exibem informações e chamam funções do `App`.

### Coleções do Firestore

| Coleção | Documento/campos principais | Uso |
| --- | --- | --- |
| `categorias` | ID automático; `nome`, `imagem` | Categorias da loja |
| `produtos` | ID automático; `nome`, `categoriaId`, `precoCentavos`, `imagem`; opcionais `marca`, `descricao`, `especificacoes` | Produtos; `categoriaId` referencia uma categoria |
| `carrossel` | ID automático; `titulo`, `descricao`, `imagem` | Destaques da página inicial |
| `usuarios` | ID igual ao UID do Authentication; `nome`, `sobrenome`, `email`, `telefone`, `nascimento`, `criadoEm` | Perfil do cliente; não armazena senha |
| `admins` | ID igual ao UID do Authentication | Identifica as contas que usam o modo administrativo |

O Firestore usa campos como `nome` e `precoCentavos`; a interface usa nomes como `name` e `price`. `catalogoFirestore.js` faz essa conversão. O preço fica como inteiro em centavos — `1299` representa R$ 12,99 — e é formatado para exibição.

Para a apresentação, foquem nas três coleções do catálogo: `categorias`, `produtos` e `carrossel`. `usuarios` e `admins` podem ser citadas rapidamente apenas para contextualizar o acesso administrativo.

As imagens do catálogo são URLs ou caminhos guardados como texto. Não há upload ao Firebase Storage ou Bunny. O carrinho salva apenas `{ id, quantidade }` no `localStorage`, na chave `lojinha:carrinho`; não fica vinculado à conta. O formulário de impressão não envia arquivos, e-mail ou pedido. Não há checkout, pagamento ou entrega.

## Divisão da apresentação e do código

O foco da apresentação é o trabalho feito com as coleções do Firestore: carregar o catálogo e permitir que o administrador crie, edite e exclua itens. Cadastro e login existem, mas devem receber apenas uma menção rápida, sem percorrer seus componentes ou funções. Cada pessoa apresenta sua parte inteira, em sequência. Os componentes React deste projeto são **funções**, não classes.

### Pessoa 1 — Firebase e módulo do catálogo

**Responsabilidade principal:** dominar **todo** `src/catalogoFirestore.js`, `src/firebase.js` (sem decorar os valores da configuração) e somente o trecho de carregamento/atualização do catálogo em `src/App.jsx`.

#### Arquivos e blocos que deve dominar

1. **`src/firebase.js` inteiro**
   - `initializeApp(firebaseConfig)`: inicializa a conexão com o projeto.
   - `getAuth(app)` e `getFirestore(app)`: criam e exportam as instâncias reutilizadas pelo app.
   - Não precisa ler nem decorar a configuração campo por campo.

2. **`src/catalogoFirestore.js` inteiro**
   - `colecoes`: relaciona os tipos usados pelo app (`categoria`, `produto`, `destaque`) às coleções Firestore.
   - `textoObrigatorio()` e `converterPrecoParaCentavos()`: validam campos obrigatórios e convertem preço digitado para centavos.
   - `carregarCatalogo()`: lê as três coleções com `getDocs()` em paralelo; transforma os documentos em objetos para a interface.
   - `categoriasPorId`: permite encontrar o nome da categoria a partir do `categoriaId` salvo no produto.
   - `dadosFirestore()`: converte os campos da interface para os nomes e formatos do banco.
   - `salvarItemCatalogo()`: chama `addDoc()` para criar ou `setDoc()` para editar.
   - `excluirItemCatalogo()`: chama `deleteDoc()` para excluir.

3. **`src/App.jsx` — somente o fluxo do catálogo**
   - Os estados `categorias`, `produtos`, `destaques` e `catalogoCarregando`.
   - `atualizarCatalogo()`.
   - O primeiro `useEffect`, que chama `carregarCatalogo()` quando a aplicação abre.
   - `atualizarCatalogoAposGravacao()`, que consulta o catálogo novamente após uma alteração.
   - Não precisa apresentar os handlers de login ou administração; a Pessoa 2 mostra a interface administrativa e como chama essas funções.

4. **Componentes que exibem o catálogo**
   - `src/components/CarrosselDestaques.jsx`
   - `src/components/SecaoCategorias.jsx`
   - `src/components/SecaoProdutos.jsx`
   - Saber explicar que recebem os dados por propriedades e exibem; não fazem as consultas Firestore.

#### Percurso e fala da Pessoa 1

**Começa** com a página inicial aberta no navegador:

> “Vou mostrar como os dados do catálogo saem do Firebase e chegam às telas. Primeiro, o projeto inicializa a conexão; depois, o módulo do catálogo consulta e organiza os documentos.”

Como contexto, mencione apenas: “O projeto também usa Firebase Authentication para as contas; hoje vamos focar nas coleções e no CRUD do catálogo.” Não abra os componentes de login ou cadastro.

No VS Code, percorre nesta ordem:

**A. `src/firebase.js` — do `initializeApp` até as exportações**

Mostre:

```js
const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
```

Diga:

> “Esse arquivo inicializa o Firebase uma vez e exporta as conexões de Authentication e Firestore para o restante da aplicação.”

**B. `src/catalogoFirestore.js` — função `carregarCatalogo()` inteira**

Comece em `export async function carregarCatalogo()` e termine em `return { categorias, produtos, destaques }`. Primeiro mostre as três leituras:

```js
const [categoriasSnapshot, produtosSnapshot, carrosselSnapshot] = await Promise.all([
  getDocs(collection(db, 'categorias')),
  getDocs(collection(db, 'produtos')),
  getDocs(collection(db, 'carrossel')),
])
```

Explique:

> “`collection()` aponta para cada coleção e `getDocs()` busca seus documentos. `Promise.all()` faz as três consultas juntas. Depois, os `.map()` transformam os documentos no formato usado pelas páginas.”

Pare no mapeamento de produtos e explique `documento.id`, `categoriaId` e `precoCentavos`. Mostre que a categoria é localizada pelo ID e que o preço em centavos é formatado em reais.

**C. Continue por `dadosFirestore()`, `salvarItemCatalogo()` e `excluirItemCatalogo()`**

Como a Pessoa 1 domina o módulo inteiro, explique brevemente as funções de gravação também:

> “Quando o formulário administrativo pede para salvar, `dadosFirestore()` converte e valida os campos. `salvarItemCatalogo()` cria com `addDoc()` quando não há ID ou atualiza com `setDoc()` quando já existe. Para excluir, `excluirItemCatalogo()` usa `deleteDoc()`.”

Não explique ainda o formulário que chama essas funções; isso será mostrado pela Pessoa 2.

**D. `src/App.jsx` — carregamento inicial e atualização do catálogo**

Localize `atualizarCatalogo()`, o primeiro `useEffect` e `atualizarCatalogoAposGravacao()`. Diga:

> “O `App` chama `carregarCatalogo()` quando abre, guarda as listas nos estados e passa os dados para os componentes. Depois de uma gravação, consulta novamente para atualizar a loja.”

Volte ao navegador e aponte o carrossel, as categorias e os produtos. Se quiser mostrar os componentes, abra `CarrosselDestaques`, `SecaoCategorias` e `SecaoProdutos`, apenas para indicar onde recebem suas propriedades.

**A Pessoa 1 termina** depois do fluxo:

```text
firebase.js → catalogoFirestore.js → App.jsx → componentes que exibem o catálogo
```

Passa a fala:

> “Mostrei a conexão e o módulo que lê e grava o catálogo. Agora a Pessoa 2 vai mostrar como o painel administrativo aciona essas funções.”

### Pessoa 2 — interface administrativa e fluxo de CRUD

**Responsabilidade principal:** dominar `src/components/PaginaAdmin.jsx` e os handlers de CRUD e rota administrativa em `src/App.jsx`. A Pessoa 2 explica **como o administrador inicia uma operação**; a Pessoa 1 já explicou **como as funções do catálogo acessam o Firestore por dentro**.

#### Arquivos e blocos que deve dominar

1. **`src/components/PaginaAdmin.jsx` inteiro, com foco nos handlers**
   - `configuracoes`: descreve os campos dos formulários de destaque, categoria e produto.
   - `AdminModal`: mantém os dados editados em `draft`.
   - `saveItem()`: trata o envio e chama `onSave(tipo, draft, index)`.
   - `deleteItem()`: chama `onDelete(...)`.
   - O componente mostra erros e estado de salvamento; não acessa o Firestore diretamente.

2. **`src/App.jsx` — coordenação administrativa**
   - `saveAdminItem()`: confere usuário/admin, escolhe o ID do item e chama `salvarItemCatalogo()`.
   - `deleteAdminItem()`: chama `excluirItemCatalogo()`.
   - `protegerRotaAdmin()`: decide se mostra a página administrativa ou redireciona.
   - Rota `/admin`: conecta o painel e os formulários aos handlers.

#### Percurso e fala da Pessoa 2

**Começa** imediatamente depois da transição da Pessoa 1:

> “Vou mostrar agora como o formulário administrativo chega ao `App` e como o `App` usa as funções do módulo de catálogo que acabamos de ver.”

No VS Code, percorre nesta ordem:

**A. Painel — `src/components/PaginaAdmin.jsx`**

Abra `configuracoes` para mostrar que os três formulários compartilham um modal com campos diferentes. Depois mostre `saveItem()` e `deleteItem()`:

> “O modal mantém o que foi digitado em `draft`. Ao salvar, chama `onSave`; ao excluir, chama `onDelete`. Ele cuida do formulário e deixa o acesso ao Firestore para o `App` e para o módulo do catálogo.”

**B. Ligação até o módulo — handlers administrativos em `src/App.jsx`**

Mostre `saveAdminItem()` e depois `deleteAdminItem()`. Explique os argumentos `tipo`, `item` e `id` e a atualização da tela:

```text
PaginaAdmin.saveItem()
  → App.saveAdminItem()
  → catalogoFirestore.salvarItemCatalogo()
  → App.atualizarCatalogoAposGravacao()
```

Para exclusão, o caminho é `PaginaAdmin.deleteItem()` → `App.deleteAdminItem()` → `excluirItemCatalogo()` → atualização do catálogo. A Pessoa 2 deve apontar o `addDoc`/`setDoc`/`deleteDoc`, mas não precisa reexplicar a implementação interna, que ficou com a Pessoa 1.

Mencione somente por alto que o modo administrativo aparece depois de entrar com uma conta marcada como admin. Não percorra o código de cadastro, login, sessão ou perfil.

**C. Encerramento**

Explique que `protegerRotaAdmin()` e o teste de `admins/{uid}` controlam a navegação e o modo exibido pelo app. Feche delimitando o escopo:

> “O foco que mostramos foi o catálogo e seu CRUD no Firestore. O projeto também usa Authentication para as contas. O carrinho ainda fica somente no `localStorage`; o formulário de impressão não envia arquivos nem pedidos, e não há pagamento ou entrega.”

**A Pessoa 2 termina** depois de explicar o caminho do painel até os handlers em `App.jsx` e resumir o que ainda não está conectado ao backend.

### Perguntas para as duas pessoas

- **O que usamos do Firebase nesta apresentação?** Principalmente o Firestore para ler e alterar as coleções do catálogo. Authentication é mencionado apenas como contexto para o acesso administrativo.
- **Como se relaciona um produto à categoria?** Pelo campo `categoriaId`, que guarda o ID do documento da categoria.
- **Por que o preço fica em centavos?** Para armazenar um inteiro e evitar imprecisão de ponto flutuante em valores monetários.
- **O carrinho acompanha a conta?** Não; fica no `localStorage` do navegador atual.
- **O catálogo atualiza em tempo real?** Não. Usa `getDocs()` e consulta novamente depois de uma gravação.
- **O formulário de impressão cria um pedido?** Não; por enquanto é apenas uma interface.

## Checklist antes de apresentar

- Deixar a loja aberta e o VS Code pronto com os arquivos citados.
- Pessoa 1 deve praticar o percurso completo de `src/catalogoFirestore.js`.
- Pessoa 2 deve praticar `PaginaAdmin.jsx` e o caminho até os handlers de CRUD em `App.jsx`.
- Confirmar que existe uma conta administrativa para demonstrar; não criar contas nem alterar produtos reais durante a apresentação.
