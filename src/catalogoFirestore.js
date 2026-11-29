import { addDoc, collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore'
import { db } from './firebase.js'

const colecoes = {
  categoria: 'categorias',
  produto: 'produtos',
  destaque: 'carrossel',
}

const formatadorMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function textoObrigatorio(valor, campo) {
  const texto = String(valor ?? '').trim()
  if (!texto) throw new Error(`Informe ${campo}.`)
  return texto
}

export function converterPrecoParaCentavos(preco) {
  const normalizado = String(preco ?? '').trim().replace(/[^\d,.-]/g, '')
  if (!normalizado) throw new Error('Informe um preço válido, como R$ 19,99.')

  const valor = normalizado.includes(',')
    ? Number(normalizado.replace(/\./g, '').replace(',', '.'))
    : Number(normalizado)

  if (!Number.isFinite(valor) || valor < 0) {
    throw new Error('Informe um preço válido, como R$ 19,99.')
  }

  const centavos = Math.round(valor * 100)
  if (!Number.isSafeInteger(centavos)) {
    throw new Error('O preço informado é muito alto para ser salvo com precisão.')
  }

  return centavos
}

export async function carregarCatalogo() {
  const [categoriasSnapshot, produtosSnapshot, carrosselSnapshot] = await Promise.all([
    getDocs(collection(db, 'categorias')),
    getDocs(collection(db, 'produtos')),
    getDocs(collection(db, 'carrossel')),
  ])

  const categorias = categoriasSnapshot.docs.map((documento) => {
    const dados = documento.data()
    return { id: documento.id, name: dados.nome || '', image: dados.imagem || '' }
  })
  const categoriasPorId = new Map(categorias.map((categoria) => [categoria.id, categoria]))
  const produtos = produtosSnapshot.docs.map((documento) => {
    const dados = documento.data()
    const categoriaId = dados.categoriaId || ''
    const precoCentavos = Number.isSafeInteger(dados.precoCentavos) && dados.precoCentavos >= 0
      ? dados.precoCentavos
      : 0

    return {
      id: documento.id,
      name: dados.nome || '',
      categoryId: categoriaId,
      category: categoriasPorId.get(categoriaId)?.name || '',
      priceCentavos: precoCentavos,
      price: formatadorMoeda.format(precoCentavos / 100),
      image: dados.imagem || '',
      brand: dados.marca || '',
      description: dados.descricao || '',
      estoque: Number.isSafeInteger(dados.estoque) && dados.estoque >= 0 ? dados.estoque : null,
      specifications: Array.isArray(dados.especificacoes) ? dados.especificacoes : undefined,
    }
  })
  const destaques = carrosselSnapshot.docs.map((documento) => {
    const dados = documento.data()
    return {
      id: documento.id,
      title: dados.titulo || '',
      description: dados.descricao || '',
      image: dados.imagem || '',
    }
  })

  return { categorias, produtos, destaques }
}

function dadosFirestore(tipo, item) {
  if (tipo === 'categoria') {
    return {
      nome: textoObrigatorio(item.name, 'o nome da categoria'),
      imagem: String(item.image ?? '').trim(),
    }
  }

  if (tipo === 'destaque') {
    return {
      titulo: textoObrigatorio(item.title, 'o título do destaque'),
      descricao: textoObrigatorio(item.description, 'a descrição do destaque'),
      imagem: textoObrigatorio(item.image, 'a imagem do destaque'),
    }
  }

  const categoriaId = textoObrigatorio(item.categoryId, 'a categoria do produto')
  const dados = {
    categoriaId,
    imagem: textoObrigatorio(item.image, 'a imagem do produto'),
    nome: textoObrigatorio(item.name, 'o nome do produto'),
    precoCentavos: converterPrecoParaCentavos(item.price),
  }
  if (String(item.estoque ?? '').trim() === '') {
    throw new Error('Informe o estoque do produto.')
  }
  const estoque = Number(item.estoque)
  if (!Number.isSafeInteger(estoque) || estoque < 0) {
    throw new Error('O estoque deve ser um número inteiro igual ou maior que zero.')
  }
  dados.estoque = estoque

  const marca = String(item.brand ?? '').trim()
  const descricao = String(item.description ?? '').trim()
  if (marca) dados.marca = marca
  if (descricao) dados.descricao = descricao
  if (Array.isArray(item.specifications) && item.specifications.length) {
    dados.especificacoes = item.specifications
  }

  return dados
}

export async function salvarItemCatalogo(tipo, item, id) {
  const nomeColecao = colecoes[tipo]
  if (!nomeColecao) throw new Error('Tipo de item inválido.')

  const dados = dadosFirestore(tipo, item)

  if (id) {
    await setDoc(doc(db, nomeColecao, id), dados)
    return id
  }

  const documento = await addDoc(collection(db, nomeColecao), dados)
  return documento.id
}

export async function excluirItemCatalogo(tipo, id) {
  const nomeColecao = colecoes[tipo]
  if (!nomeColecao) throw new Error('Tipo de item inválido.')
  if (!id) throw new Error('Não foi possível identificar o item para excluir.')

  await deleteDoc(doc(db, nomeColecao, id))
}
