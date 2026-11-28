import { collection, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { db } from './firebase.js'

export const taxaEntregaCentavos = 1000

export const statusPedido = {
  recebido: 'Recebido',
  em_preparacao: 'Em preparação',
  saiu_para_entrega: 'Saiu para entrega',
  pronto_para_retirada: 'Pronto para retirada',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export async function criarPedido({ uid, nome, telefone, itens, modalidade, endereco }) {
  if (!uid || !Array.isArray(itens) || !itens.length) throw new Error('Não há itens para finalizar o pedido.')
  if (!['retirada', 'entrega'].includes(modalidade)) throw new Error('Escolha retirada ou entrega.')

  const nomeCliente = String(nome ?? '').trim()
  const telefoneCliente = String(telefone ?? '').trim()
  if (!nomeCliente || !telefoneCliente) throw new Error('Informe seu nome e telefone.')

  const enderecoPedido = modalidade === 'entrega'
    ? {
        rua: String(endereco?.rua ?? '').trim(),
        numero: String(endereco?.numero ?? '').trim(),
        bairro: String(endereco?.bairro ?? '').trim(),
        complemento: String(endereco?.complemento ?? '').trim(),
      }
    : null
  if (modalidade === 'entrega' && (!enderecoPedido.rua || !enderecoPedido.numero || !enderecoPedido.bairro)) {
    throw new Error('Informe o endereço completo para a entrega.')
  }

  const itensPedido = itens.map((item) => ({
    produtoId: item.id,
    nome: item.name,
    precoCentavos: item.priceCentavos,
    quantidade: item.quantidade,
  }))
  if (itensPedido.some((item) =>
    typeof item.produtoId !== 'string' || !item.produtoId ||
    typeof item.nome !== 'string' || !item.nome.trim() ||
    !Number.isSafeInteger(item.precoCentavos) || item.precoCentavos < 0 ||
    !Number.isSafeInteger(item.quantidade) || item.quantidade < 1 || item.quantidade > 99
  )) {
    throw new Error('O carrinho contém um produto ou quantidade inválida.')
  }

  const subtotalCentavos = itensPedido.reduce((total, item) => total + item.precoCentavos * item.quantidade, 0)
  if (!Number.isSafeInteger(subtotalCentavos)) throw new Error('O total do pedido é inválido.')
  const entregaCentavos = modalidade === 'entrega' ? taxaEntregaCentavos : 0
  const documento = doc(collection(db, 'pedidos'))

  const pedido = {
    protocolo: `LG-${documento.id.toUpperCase()}`,
    usuarioId: uid,
    cliente: { nome: nomeCliente, telefone: telefoneCliente },
    itens: itensPedido,
    subtotalCentavos,
    modalidade,
    entregaCentavos,
    totalCentavos: subtotalCentavos + entregaCentavos,
    endereco: enderecoPedido,
    status: 'recebido',
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  }

  await setDoc(documento, pedido)
  return { id: documento.id, ...pedido }
}

export async function carregarPedidos(uid, adminMode = false) {
  const pedidosRef = collection(db, 'pedidos')
  const consulta = adminMode
    ? pedidosRef
    : query(pedidosRef, where('usuarioId', '==', uid))
  const snapshot = await getDocs(consulta)

  return snapshot.docs
    .map((documento) => ({ id: documento.id, ...documento.data() }))
    .sort((a, b) => (b.criadoEm?.toMillis?.() || 0) - (a.criadoEm?.toMillis?.() || 0))
}

export async function atualizarStatusPedido(id, status) {
  await updateDoc(doc(db, 'pedidos', id), {
    status,
    atualizadoEm: serverTimestamp(),
  })
}
