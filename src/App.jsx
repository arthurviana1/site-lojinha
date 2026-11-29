import { useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { createUserWithEmailAndPassword, deleteUser, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import './Acesso.css'
import CarrosselDestaques from './components/CarrosselDestaques.jsx'
import CabecalhoLoja from './components/CabecalhoLoja.jsx'
import PaginaCategoria from './components/PaginaCategoria.jsx'
import PaginaCadastro from './components/PaginaCadastro.jsx'
import PaginaCarrinho from './components/PaginaCarrinho.jsx'
import PaginaFinalizarPedido from './components/PaginaFinalizarPedido.jsx'
import PaginaPedidos from './components/PaginaPedidos.jsx'
import PaginaConta from './components/PaginaConta.jsx'
import FormularioImpressao from './components/FormularioImpressao.jsx'
import PaginaLogin from './components/PaginaLogin.jsx'
import PaginaRecuperacao from './components/PaginaRecuperacao.jsx'
import PaginaProduto from './components/PaginaProduto.jsx'
import PaginaAdmin from './components/PaginaAdmin.jsx'
import AdminIconButton from './components/AdminIconButton.jsx'
import Rodape from './components/Rodape.jsx'
import SecaoCategorias from './components/SecaoCategorias.jsx'
import SecaoProdutos from './components/SecaoProdutos.jsx'
import { auth, db } from './firebase.js'
import { firebaseErrorMessage } from './firebaseErrorMessage.js'
import { carregarCatalogo, excluirItemCatalogo, salvarItemCatalogo } from './catalogoFirestore.js'
import { carregarCarrinhoDoUsuario, salvarCarrinhoDoUsuario } from './carrinhoFirestore.js'
import { criarPedido } from './pedidosFirestore.js'
import './App.css'

const categoriasAdicionais = [{ name: 'Mais vendidos' }]
const CART_STORAGE_KEY = 'lojinha:carrinho'

function carregarCarrinhoInicial() {
  try {
    const itens = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || '[]')
    return normalizarCarrinho(itens)
  } catch {
    return []
  }
}

function normalizarCarrinho(itens) {
  if (!Array.isArray(itens)) return []

  const quantidadesPorId = new Map()
  itens.forEach((item) => {
    if (typeof item?.id !== 'string' || !Number.isSafeInteger(item.quantidade) || item.quantidade < 1) return
    quantidadesPorId.set(item.id, Math.min(99, (quantidadesPorId.get(item.id) || 0) + item.quantidade))
  })

  return Array.from(quantidadesPorId, ([id, quantidade]) => ({ id, quantidade }))
}

function mesclarCarrinhos(carrinhoSalvo, carrinhoVisitante) {
  return normalizarCarrinho([...carrinhoSalvo, ...carrinhoVisitante])
}

function EstadoCatalogo({ erro }) {
  return (
    <main className="store-main">
      <div className={`alert ${erro ? 'alert-danger' : 'alert-info'} m-3`} role={erro ? 'alert' : 'status'}>
        {erro || 'Carregando o catálogo...'}
      </div>
    </main>
  )
}

function mensagemErroCatalogo(error, fallback) {
  const mensagem = firebaseErrorMessage(error, fallback)
  if (error?.code) return `${mensagem} (código: ${error.code})`
  return error?.message ? `${mensagem} (${error.message})` : mensagem
}

function RotaCategoria({ categorias, categoriasGerenciaveis, produtos, adminMode, onOpenAdmin, catalogoCarregando, erroCatalogo }) {
  const navigate = useNavigate()
  const { nomeCategoria } = useParams()
  if (catalogoCarregando || erroCatalogo) return <EstadoCatalogo erro={erroCatalogo} />

  const categoria = decodeURIComponent(nomeCategoria)
  if (categoria !== 'Categorias' && !categorias.some((item) => item.name === categoria)) {
    return <Navigate to={adminMode ? '/admin' : '/'} replace />
  }

  const categoryPath = (name) => `${adminMode ? '/admin' : ''}/categoria/${encodeURIComponent(name)}`
  const productPath = (produto) => `${adminMode ? '/admin' : ''}/produto/${produto.id}`

  return (
    <main className="store-main">
      <PaginaCategoria
        categorias={categorias}
        categoriasGerenciaveis={categoriasGerenciaveis}
        categoriaSelecionada={categoria}
        onSelectCategory={(nome) => navigate(categoryPath(nome))}
        onSelectProduct={(produto) => navigate(productPath(produto))}
        onHome={() => navigate(adminMode ? '/admin' : '/')}
        produtos={produtos}
        adminMode={adminMode}
        onAddCategory={() => onOpenAdmin('categoria')}
        onEditCategory={(item) => onOpenAdmin('categoria', categoriasGerenciaveis.indexOf(item))}
        onDeleteCategory={(item) => onOpenAdmin('categoria', categoriasGerenciaveis.indexOf(item), 'delete')}
        onEditProduct={(item) => onOpenAdmin('produto', produtos.indexOf(item))}
        onDeleteProduct={(item) => onOpenAdmin('produto', produtos.indexOf(item), 'delete')}
      />
    </main>
  )
}

function RotaProduto({ produtos, adminMode, onOpenAdmin, onAddToCart, onBuyNow, catalogoCarregando, erroCatalogo }) {
  const navigate = useNavigate()
  const { idProduto } = useParams()
  if (catalogoCarregando || erroCatalogo) return <EstadoCatalogo erro={erroCatalogo} />

  const produto = produtos.find((item) => item.id === idProduto)

  if (!produto) return <Navigate to={adminMode ? '/admin' : '/'} replace />

  return (
    <main className="store-main">
      <PaginaProduto
        produto={produto}
        onBack={() => navigate(produto.category
          ? `${adminMode ? '/admin' : ''}/categoria/${encodeURIComponent(produto.category)}`
          : adminMode ? '/admin' : '/')}
        adminMode={adminMode}
        onEdit={() => onOpenAdmin('produto', produtos.indexOf(produto))}
        onDelete={() => onOpenAdmin('produto', produtos.indexOf(produto), 'delete')}
        onAddToCart={onAddToCart}
        onBuyNow={onBuyNow}
      />
    </main>
  )
}

function RotaPesquisa({ produtos, adminMode = false, onOpenAdmin, catalogoCarregando, erroCatalogo }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const termo = (searchParams.get('q') || '').trim()
  if (catalogoCarregando || erroCatalogo) return <EstadoCatalogo erro={erroCatalogo} />

  const termoNormalizado = termo.toLocaleLowerCase('pt-BR')
  const resultados = produtos.filter((produto) => produto.name.toLocaleLowerCase('pt-BR').includes(termoNormalizado))
  const titulo = termo ? `Resultados para "${termo}"` : 'Todos os produtos'
  const mensagemResultados = `${resultados.length} ${resultados.length === 1 ? 'produto encontrado' : 'produtos encontrados'}`
  const mensagemVazia = termo
    ? `Nenhum produto encontrado para "${termo}".`
    : 'Nenhum produto encontrado.'

  return (
    <main className="store-main">
      <SecaoProdutos
        produtos={resultados}
        titulo={titulo}
        exibirVerTudo={false}
        mensagemResultados={mensagemResultados}
        mensagemVazia={mensagemVazia}
        adminMode={adminMode}
        onAdd={() => onOpenAdmin('produto')}
        onEdit={(item) => onOpenAdmin('produto', produtos.indexOf(item))}
        onDelete={(item) => onOpenAdmin('produto', produtos.indexOf(item), 'delete')}
        onSelectProduct={(produto) => navigate(`${adminMode ? '/admin' : ''}/produto/${produto.id}`)}
      />
    </main>
  )
}

function Loja() {
  const navigate = useNavigate()
  const location = useLocation()
  const [activeSlide, setActiveSlide] = useState(0)
  const [destaques, setDestaques] = useState([])
  const [categorias, setCategorias] = useState([])
  const [produtos, setProdutos] = useState([])
  const [catalogoCarregando, setCatalogoCarregando] = useState(true)
  const [erroCatalogo, setErroCatalogo] = useState('')
  const [search, setSearch] = useState(() => new URLSearchParams(location.search).get('q') || '')
  const [usuario, setUsuario] = useState(null)
  const [usuarioAdmin, setUsuarioAdmin] = useState(false)
  const [authCarregando, setAuthCarregando] = useState(true)
  const [erroSessao, setErroSessao] = useState('')
  const [adminDialog, setAdminDialog] = useState(null)
  const adminDialogSequence = useRef(0)
  const [carrinho, setCarrinho] = useState(carregarCarrinhoInicial)
  const [carrinhoCarregando, setCarrinhoCarregando] = useState(true)
  const [erroCarrinho, setErroCarrinho] = useState('')
  const filteredProducts = produtos.filter((product) => product.name.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')))
  const idsProdutos = new Set(produtos.map((produto) => produto.id))
  const carrinhoAtivo = catalogoCarregando || erroCatalogo
    ? carrinho
    : carrinho.filter((item) => idsProdutos.has(item.id))
  const itensCarrinho = carrinhoAtivo.flatMap((item) => {
    const produto = produtos.find((produtoCatalogo) => produtoCatalogo.id === item.id)
    return produto ? [{ ...produto, quantidade: item.quantidade }] : []
  })
  const paginaAcesso = ['/login', '/cadastro', '/recuperar-senha'].includes(location.pathname)
  const paginaAdmin = location.pathname === '/admin' || location.pathname.startsWith('/admin/')
  const caminhoLoja = (path) => `${paginaAdmin ? '/admin' : ''}${path === '/' ? '' : path}`
  const todasCategorias = [...categorias, ...categoriasAdicionais]
  const storePathname = location.pathname.replace(/^\/admin(?=\/|$)/, '')
  const activeNav = storePathname.startsWith('/impressao')
    ? 'impressao'
    : storePathname.startsWith('/categoria/') || storePathname.startsWith('/produto/') || location.hash === '#produtos'
      ? 'produtos'
      : location.hash === '#contato' ? 'contato' : ''

  function atualizarCatalogo(catalogo) {
    setCategorias(catalogo.categorias)
    setProdutos(catalogo.produtos)
    setDestaques(catalogo.destaques)
    setActiveSlide((atual) => Math.min(atual, Math.max(0, catalogo.destaques.length - 1)))
  }

  useEffect(() => {
    let cancelado = false

    async function carregarDadosCatalogo() {
      try {
        const catalogo = await carregarCatalogo()
        if (cancelado) return
        atualizarCatalogo(catalogo)
      } catch (error) {
        if (cancelado) return
        setErroCatalogo(mensagemErroCatalogo(error, 'Não foi possível carregar o catálogo. Tente novamente.'))
      } finally {
        if (!cancelado) setCatalogoCarregando(false)
      }
    }

    carregarDadosCatalogo()

    return () => {
      cancelado = true
    }
  }, [])

  async function atualizarCarrinho(itens) {
    setCarrinho(itens)
    const uid = auth.currentUser?.uid
    try {
      if (uid) {
        await salvarCarrinhoDoUsuario(uid, itens)
        window.localStorage.removeItem(CART_STORAGE_KEY)
      } else {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(itens))
      }
      setErroCarrinho('')
      return true
    } catch {
      setErroCarrinho(uid
        ? 'Não foi possível salvar seu carrinho na conta. Verifique as permissões do Firestore.'
        : 'Não foi possível salvar o carrinho neste navegador.')
      return false
    }
  }

  useEffect(() => {
    let requestId = 0
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const currentRequest = ++requestId
      setErroSessao('')
      if (!firebaseUser) {
        setUsuario(null)
        setUsuarioAdmin(false)
        setCarrinho(carregarCarrinhoInicial())
        setErroCarrinho('')
        setCarrinhoCarregando(false)
        setAuthCarregando(false)
        return
      }

      setAuthCarregando(true)
      setCarrinhoCarregando(true)
      try {
        const [profileSnapshot, adminSnapshot] = await Promise.all([
          getDoc(doc(db, 'usuarios', firebaseUser.uid)),
          getDoc(doc(db, 'admins', firebaseUser.uid)),
        ])
        if (currentRequest !== requestId) return
        const profile = profileSnapshot.exists() ? profileSnapshot.data() : {}
        setUsuarioAdmin(adminSnapshot.exists())
        setUsuario({
          uid: firebaseUser.uid,
          nome: profile.nome || firebaseUser.displayName || '',
          sobrenome: profile.sobrenome || '',
          email: firebaseUser.email || '',
          telefone: profile.telefone || '',
          nascimento: profile.nascimento || '',
        })
      } catch (error) {
        if (currentRequest !== requestId) return
        setUsuarioAdmin(false)
        setUsuario({
          uid: firebaseUser.uid,
          nome: firebaseUser.displayName || '',
          sobrenome: '',
          email: firebaseUser.email || '',
          telefone: '',
          nascimento: '',
        })
        setErroSessao(firebaseErrorMessage(error, 'Não foi possível verificar sua conta e carregar os dados do perfil.'))
      }

      if (currentRequest === requestId) {
        let carrinhoSalvo
        try {
          carrinhoSalvo = normalizarCarrinho(await carregarCarrinhoDoUsuario(firebaseUser.uid))
        } catch {
          if (currentRequest !== requestId) return
          setCarrinho(carregarCarrinhoInicial())
          setErroCarrinho('Não foi possível carregar seu carrinho. Verifique as permissões do Firestore.')
        }

        if (currentRequest !== requestId) return

        if (carrinhoSalvo) {
          const carrinhoVisitante = carregarCarrinhoInicial()
          const carrinhoMesclado = mesclarCarrinhos(carrinhoSalvo, carrinhoVisitante)
          setCarrinho(carrinhoMesclado)
          try {
            if (carrinhoVisitante.length) {
              await salvarCarrinhoDoUsuario(firebaseUser.uid, carrinhoMesclado)
              window.localStorage.removeItem(CART_STORAGE_KEY)
            }
            if (currentRequest === requestId) setErroCarrinho('')
          } catch {
            if (currentRequest === requestId) {
              setErroCarrinho('Não foi possível mesclar o carrinho. Verifique as permissões do Firestore.')
            }
          }
        }

        if (currentRequest === requestId) {
          setCarrinhoCarregando(false)
          setAuthCarregando(false)
        }
      }
    })

    return () => {
      requestId += 1
      unsubscribe()
    }
  }, [])

  function goHome() {
    navigate(paginaAdmin ? '/admin' : '/')
  }

  function openProductCatalog() {
    navigate(caminhoLoja('/categoria/Categorias'))
  }

  function searchProducts() {
    const params = new URLSearchParams({ q: search.trim() })
    navigate(caminhoLoja(`/pesquisa?${params.toString()}`))
  }

  function openPrinting() {
    navigate(caminhoLoja('/impressao/formulario'))
  }

  function openAccount() {
    navigate(usuarioAdmin ? '/admin' : usuario ? '/conta' : '/login')
  }

  function openRegistration() {
    navigate('/cadastro', { state: location.state })
  }

  function openRecovery() {
    navigate('/recuperar-senha')
  }

  function openCart() {
    navigate(caminhoLoja('/carrinho'))
  }

  function openOrders() {
    navigate(paginaAdmin ? '/admin/pedidos' : '/pedidos')
  }

  function iniciarFinalizacaoPedido() {
    if (!usuario || !auth.currentUser) {
      navigate('/login', { state: { returnTo: '/finalizar-pedido' } })
      return
    }

    navigate('/finalizar-pedido')
  }

  async function finalizarPedido(dados) {
    const firebaseUser = auth.currentUser
    if (!firebaseUser) throw new Error('Entre na sua conta para finalizar o pedido.')
    if (!itensCarrinho.length) throw new Error('Seu carrinho está vazio.')

    const pedido = await criarPedido({
      uid: firebaseUser.uid,
      nome: dados.nome,
      telefone: dados.telefone,
      itens: itensCarrinho,
      modalidade: dados.modalidade,
      endereco: dados.endereco,
    })

    setCarrinho([])
    let carrinhoNaoLimpo = false
    try {
      await salvarCarrinhoDoUsuario(firebaseUser.uid, [])
      window.localStorage.removeItem(CART_STORAGE_KEY)
      setErroCarrinho('')
    } catch {
      carrinhoNaoLimpo = true
      setErroCarrinho('O pedido foi criado, mas não foi possível limpar o carrinho salvo.')
    }

    navigate('/pedidos', { state: { pedidoCriado: pedido.protocolo, carrinhoNaoLimpo } })
  }

  async function adicionarAoCarrinho(id, quantidade) {
    if (carrinhoCarregando) {
      setErroCarrinho('Aguarde o carregamento do carrinho e tente novamente.')
      return false
    }

    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 99) {
      setErroCarrinho('Informe uma quantidade válida para adicionar ao carrinho.')
      return false
    }

    const produto = produtos.find((item) => item.id === id)
    if (!produto) {
      setErroCarrinho('Esse produto não está mais disponível no catálogo.')
      return false
    }

    const itemExistente = carrinhoAtivo.find((item) => item.id === id)
    if (!Number.isSafeInteger(produto.estoque)) {
      setErroCarrinho(`O estoque de "${produto.name}" ainda não foi cadastrado.`)
      return false
    }
    if ((itemExistente?.quantidade || 0) + quantidade > produto.estoque) {
      setErroCarrinho(`Estoque insuficiente para "${produto.name}". Disponível: ${produto.estoque}.`)
      return false
    }
    if (itemExistente && itemExistente.quantidade + quantidade > 99) {
      setErroCarrinho('A quantidade máxima por produto é 99 unidades.')
      return false
    }

    const novosItens = itemExistente
      ? carrinhoAtivo.map((item) => item.id === id
        ? { ...item, quantidade: item.quantidade + quantidade }
        : item)
      : [...carrinhoAtivo, { id, quantidade }]
    return atualizarCarrinho(novosItens)
  }

  async function comprarAgora(id, quantidade) {
    const adicionado = await adicionarAoCarrinho(id, quantidade)
    if (!adicionado) return false
    iniciarFinalizacaoPedido()
    return true
  }

  async function alterarQuantidadeCarrinho(id, quantidade) {
    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 99) return
    const atual = carrinhoAtivo.find((item) => item.id === id)
    const produto = produtos.find((item) => item.id === id)
    if (!atual || !produto) return
    if (quantidade > atual.quantidade && (!Number.isSafeInteger(produto.estoque) || quantidade > produto.estoque)) {
      setErroCarrinho(`Estoque insuficiente para "${produto.name}". Disponível: ${produto.estoque ?? 0}.`)
      return
    }
    await atualizarCarrinho(carrinhoAtivo.map((item) => item.id === id ? { ...item, quantidade } : item))
  }

  async function removerDoCarrinho(id) {
    await atualizarCarrinho(carrinhoAtivo.filter((item) => item.id !== id))
  }

  async function login(email, senha) {
    setErroSessao('')
    setAuthCarregando(true)
    let credential
    try {
      credential = await signInWithEmailAndPassword(auth, email, senha)
      const adminSnapshot = await getDoc(doc(db, 'admins', credential.user.uid))
      const isAdmin = adminSnapshot.exists()
      setUsuarioAdmin(isAdmin)
      navigate(location.state?.returnTo || (isAdmin ? '/admin' : '/conta'))
    } catch (error) {
      if (credential?.user) {
        try {
          await signOut(auth)
        } catch (signOutError) {
          console.error('Não foi possível encerrar a sessão após falha ao verificar o acesso:', signOutError)
        }
      }
      setUsuarioAdmin(false)
      setAuthCarregando(false)
      throw new Error(firebaseErrorMessage(error, 'Não foi possível entrar ou verificar seu acesso. Tente novamente.'))
    }
  }

  async function createAccount(newUser) {
    setErroSessao('')
    setAuthCarregando(true)
    const { senha, ...profile } = newUser
    let credential
    try {
      credential = await createUserWithEmailAndPassword(auth, newUser.email, senha)
      await setDoc(doc(db, 'usuarios', credential.user.uid), {
        ...profile,
        uid: credential.user.uid,
        criadoEm: new Date().toISOString(),
      })
      setUsuario({ ...profile, uid: credential.user.uid, email: credential.user.email })
      setUsuarioAdmin(false)
      setAuthCarregando(false)
      navigate(location.state?.returnTo || '/conta')
    } catch (error) {
      if (credential?.user) {
        try {
          await deleteUser(credential.user)
        } catch (cleanupError) {
          console.error('Não foi possível remover a conta após falha ao salvar o perfil:', cleanupError)
          setAuthCarregando(false)
          throw new Error('A conta foi criada, mas não foi possível salvar o perfil. Entre em contato com o suporte.')
        }
      }
      setAuthCarregando(false)
      throw new Error(firebaseErrorMessage(error, 'Não foi possível criar sua conta. Tente novamente.'))
    }
  }

  async function logout() {
    try {
      await signOut(auth)
      navigate('/')
    } catch (error) {
      setErroSessao(firebaseErrorMessage(error, 'Não foi possível sair da sua conta. Tente novamente.'))
    }
  }

  async function saveAccount(updatedUser) {
    const firebaseUser = auth.currentUser
    if (!firebaseUser) throw new Error('Sua sessão expirou. Entre novamente.')

    const { nome, sobrenome, telefone, nascimento } = updatedUser
    try {
      await setDoc(doc(db, 'usuarios', firebaseUser.uid), { nome, sobrenome, telefone, nascimento }, { merge: true })
      const savedUser = { ...updatedUser, uid: firebaseUser.uid, email: firebaseUser.email || updatedUser.email }
      setUsuario(savedUser)
      return savedUser
    } catch (error) {
      throw new Error(firebaseErrorMessage(error, 'Não foi possível salvar seus dados. Tente novamente.'))
    }
  }

  async function recoverPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email)
    } catch (error) {
      throw new Error(firebaseErrorMessage(error, 'Não foi possível enviar as instruções. Tente novamente.'))
    }
  }

  async function atualizarCatalogoAposGravacao() {
    try {
      const catalogo = await carregarCatalogo()
      atualizarCatalogo(catalogo)
      setErroCatalogo('')
    } catch (error) {
      setErroCatalogo(`A alteração foi salva, mas o catálogo não pôde ser atualizado: ${mensagemErroCatalogo(error, 'verifique a conexão e as regras do Firestore.')}`)
    }
  }

  async function saveAdminItem(tipo, item, index) {
    if (!usuarioAdmin || !auth.currentUser) {
      throw new Error('É necessário estar conectado como administrador para salvar alterações.')
    }

    const colecoes = { destaque: destaques, categoria: categorias, produto: produtos }
    const itemAtual = index === null ? null : colecoes[tipo]?.[index]
    if (index !== null && !itemAtual?.id) {
      throw new Error('Não foi possível identificar o item que será editado.')
    }

    try {
      await salvarItemCatalogo(tipo, item, itemAtual?.id)
    } catch (error) {
      throw new Error(error?.code
        ? firebaseErrorMessage(error, 'Não foi possível salvar o item no Firestore.')
        : error.message || 'Não foi possível salvar o item no Firestore.')
    }

    if (tipo === 'categoria' && itemAtual && paginaAdmin
      && location.pathname === `/admin/categoria/${encodeURIComponent(itemAtual.name)}`) {
      navigate(`/admin/categoria/${encodeURIComponent(item.name.trim())}`)
    }

    await atualizarCatalogoAposGravacao()
  }

  async function deleteAdminItem(tipo, id) {
    if (!usuarioAdmin || !auth.currentUser) {
      throw new Error('É necessário estar conectado como administrador para excluir itens.')
    }

    try {
      await excluirItemCatalogo(tipo, id)
    } catch (error) {
      throw new Error(error?.code
        ? firebaseErrorMessage(error, 'Não foi possível excluir o item do Firestore.')
        : error.message || 'Não foi possível excluir o item do Firestore.')
    }

    await atualizarCatalogoAposGravacao()
    if (paginaAdmin && tipo === 'categoria' && location.pathname.startsWith('/admin/categoria/')) navigate('/admin')
    if (paginaAdmin && tipo === 'produto' && location.pathname.startsWith('/admin/produto/')) navigate('/admin')
  }

  function openAdminDialog(tipo, index = null, mode = 'form') {
    if (index < 0) return
    adminDialogSequence.current += 1
    setAdminDialog({ mode, tipo, index, id: adminDialogSequence.current })
  }

  function protegerRotaAdmin(element) {
    if (authCarregando) return <main className="store-main"><p className="p-4">Verificando acesso...</p></main>
    if (!usuario) return <Navigate to="/login" replace />
    if (!usuarioAdmin) return <Navigate to="/" replace />
    return element
  }

  return (
    <div className={`store-shell ${paginaAcesso ? 'tela-acesso' : ''}`}>
      {erroSessao && <div className="alert alert-danger m-3" role="alert">{erroSessao}</div>}
      {!paginaAcesso && (
        <CabecalhoLoja
          activeNav={activeNav}
          onHome={goHome}
          onOpenProducts={openProductCatalog}
          onOpenPrint={openPrinting}
          onOpenOrders={openOrders}
          onOpenAccount={openAccount}
          onOpenCart={openCart}
          adminMode={paginaAdmin && usuarioAdmin}
          onLogout={logout}
          onSearchSubmit={searchProducts}
          search={search}
          setSearch={setSearch}
        />
      )}
      <Routes>
        <Route path="/admin" element={protegerRotaAdmin(catalogoCarregando || erroCatalogo ? (
          <EstadoCatalogo erro={erroCatalogo} />
        ) : (
          <main className="store-main">
            {destaques.length > 0
              ? <CarrosselDestaques activeSlide={activeSlide} onChangeSlide={setActiveSlide} slides={destaques} adminMode onAdd={() => openAdminDialog('destaque')} onEdit={() => openAdminDialog('destaque', activeSlide)} onDelete={() => openAdminDialog('destaque', activeSlide, 'delete')} />
              : <div className="admin-add-first"><AdminIconButton action="add" label="Adicionar primeiro destaque" onClick={() => openAdminDialog('destaque')} /></div>}
            <SecaoCategorias categorias={categorias} adminMode onAdd={() => openAdminDialog('categoria')} onEdit={(item) => openAdminDialog('categoria', categorias.indexOf(item))} onDelete={(item) => openAdminDialog('categoria', categorias.indexOf(item), 'delete')} onSelectCategory={(nome) => navigate(`/admin/categoria/${encodeURIComponent(nome)}`)} onShowAll={openProductCatalog} />
            <SecaoProdutos produtos={filteredProducts} adminMode onAdd={() => openAdminDialog('produto')} onEdit={(item) => openAdminDialog('produto', produtos.indexOf(item))} onDelete={(item) => openAdminDialog('produto', produtos.indexOf(item), 'delete')} onSelectProduct={(produto) => navigate(`/admin/produto/${produto.id}`)} onShowAll={openProductCatalog} />
          </main>
        ))} />
        <Route path="/admin/categoria/:nomeCategoria" element={protegerRotaAdmin(<RotaCategoria categorias={todasCategorias} categoriasGerenciaveis={categorias} produtos={produtos} adminMode onOpenAdmin={openAdminDialog} catalogoCarregando={catalogoCarregando} erroCatalogo={erroCatalogo} />)} />
        <Route path="/admin/pesquisa" element={protegerRotaAdmin(<RotaPesquisa produtos={produtos} adminMode onOpenAdmin={openAdminDialog} catalogoCarregando={catalogoCarregando} erroCatalogo={erroCatalogo} />)} />
        <Route path="/admin/produto/:idProduto" element={protegerRotaAdmin(<RotaProduto produtos={produtos} adminMode onOpenAdmin={openAdminDialog} onAddToCart={adicionarAoCarrinho} onBuyNow={comprarAgora} catalogoCarregando={catalogoCarregando} erroCatalogo={erroCatalogo} />)} />
        <Route path="/admin/carrinho" element={protegerRotaAdmin(<PaginaCarrinho itens={itensCarrinho} carregando={catalogoCarregando || carrinhoCarregando} erroCatalogo={erroCatalogo} erroCarrinho={erroCarrinho} onChangeQuantity={alterarQuantidadeCarrinho} onRemove={removerDoCarrinho} onContinueShopping={openProductCatalog} onCheckout={iniciarFinalizacaoPedido} />)} />
        <Route path="/admin/pedidos" element={protegerRotaAdmin(<PaginaPedidos key={usuario?.uid} uid={usuario?.uid} adminMode />)} />
        <Route path="/admin/impressao" element={protegerRotaAdmin(<main className="store-main"><FormularioImpressao /></main>)} />
        <Route path="/admin/impressao/formulario" element={protegerRotaAdmin(<main className="store-main"><FormularioImpressao /></main>)} />
        <Route path="/" element={catalogoCarregando || erroCatalogo ? <EstadoCatalogo erro={erroCatalogo} /> : (
          <main className="store-main">
            {destaques.length > 0 && <CarrosselDestaques activeSlide={activeSlide} onChangeSlide={setActiveSlide} slides={destaques} />}
            <SecaoCategorias categorias={categorias} onSelectCategory={(nome) => navigate(`/categoria/${encodeURIComponent(nome)}`)} onShowAll={openProductCatalog} />
            <SecaoProdutos produtos={filteredProducts} onSelectProduct={(produto) => navigate(`/produto/${produto.id}`)} onShowAll={openProductCatalog} />
          </main>
        )} />
        <Route path="/pesquisa" element={<RotaPesquisa produtos={produtos} catalogoCarregando={catalogoCarregando} erroCatalogo={erroCatalogo} />} />
        <Route path="/categoria/:nomeCategoria" element={<RotaCategoria categorias={todasCategorias} categoriasGerenciaveis={categorias} produtos={produtos} catalogoCarregando={catalogoCarregando} erroCatalogo={erroCatalogo} />} />
        <Route path="/produto/:idProduto" element={<RotaProduto produtos={produtos} onAddToCart={adicionarAoCarrinho} onBuyNow={comprarAgora} catalogoCarregando={catalogoCarregando} erroCatalogo={erroCatalogo} />} />
        <Route path="/login" element={<PaginaLogin authCarregando={authCarregando} onLogin={login} onHome={goHome} onRegister={openRegistration} onRecover={openRecovery} />} />
        <Route path="/cadastro" element={<PaginaCadastro authCarregando={authCarregando} onHome={goHome} onCreateAccount={createAccount} />} />
        <Route path="/recuperar-senha" element={<PaginaRecuperacao onHome={goHome} onBackToLogin={() => navigate('/login')} onRecover={recoverPassword} />} />
        <Route path="/conta" element={authCarregando ? <main className="store-main"><p className="p-4">Carregando sua conta...</p></main> : usuarioAdmin ? <Navigate to="/admin" replace /> : usuario ? <main className="store-main"><PaginaConta usuario={usuario} onLogout={logout} onSave={saveAccount} onOpenOrders={openOrders} /></main> : <Navigate to="/login" replace />} />
        <Route path="/pedidos" element={authCarregando ? <main className="store-main"><p className="p-4">Carregando sua conta...</p></main> : usuario ? <PaginaPedidos key={usuario.uid} uid={usuario.uid} /> : <Navigate to="/login" state={{ returnTo: '/pedidos' }} replace />} />
        <Route path="/carrinho" element={<PaginaCarrinho itens={itensCarrinho} carregando={catalogoCarregando || carrinhoCarregando} erroCatalogo={erroCatalogo} erroCarrinho={erroCarrinho} onChangeQuantity={alterarQuantidadeCarrinho} onRemove={removerDoCarrinho} onContinueShopping={openProductCatalog} onCheckout={iniciarFinalizacaoPedido} />} />
        <Route path="/finalizar-pedido" element={authCarregando ? <main className="store-main"><p className="p-4">Verificando sua conta...</p></main> : usuario ? <PaginaFinalizarPedido usuario={usuario} itens={itensCarrinho} onFinalize={finalizarPedido} onBack={openCart} /> : <Navigate to="/login" state={{ returnTo: '/finalizar-pedido' }} replace />} />
        <Route path="/impressao" element={<main className="store-main"><FormularioImpressao /></main>} />
        <Route path="/impressao/formulario" element={<main className="store-main"><FormularioImpressao /></main>} />
        <Route path="/admin/*" element={protegerRotaAdmin(<Navigate to="/admin" replace />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {location.pathname !== '/carrinho' && <Rodape />}
      <PaginaAdmin dialog={adminDialog} destaques={destaques} categorias={categorias} produtos={produtos} onSave={saveAdminItem} onDelete={deleteAdminItem} onClose={() => setAdminDialog(null)} />
    </div>
  )
}

export default Loja
