import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { atualizarStatusPedido, carregarPedidos, statusPedido } from '../pedidosFirestore.js'

const formatarPreco = (centavos) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function proximoStatus(pedido) {
  if (pedido.status === 'recebido') return 'em_preparacao'
  if (pedido.status === 'em_preparacao') {
    return pedido.modalidade === 'entrega' ? 'saiu_para_entrega' : 'pronto_para_retirada'
  }
  if (['saiu_para_entrega', 'pronto_para_retirada'].includes(pedido.status)) return 'concluido'
  return null
}

function dataPedido(valor) {
  const data = valor?.toDate?.()
  return data ? data.toLocaleString('pt-BR') : 'Data não disponível'
}

export default function PaginaPedidos({ uid, adminMode = false }) {
  const location = useLocation()
  const [pedidos, setPedidos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [atualizando, setAtualizando] = useState('')

  const carregar = useCallback(() => carregarPedidos(uid, adminMode), [uid, adminMode])

  useEffect(() => {
    let ativo = true
    carregar()
      .then((resultado) => {
        if (ativo) {
          setPedidos(resultado)
          setErro('')
        }
      })
      .catch(() => {
        if (ativo) setErro('Não foi possível carregar os pedidos. Verifique as permissões do Firestore.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => { ativo = false }
  }, [carregar])

  async function alterarStatus(pedido, novoStatus) {
    if (novoStatus === 'cancelado' && !window.confirm(`Cancelar o pedido ${pedido.protocolo}?`)) return
    setAtualizando(pedido.id)
    setErro('')
    try {
      await atualizarStatusPedido(pedido.id, novoStatus)
      setPedidos(await carregar())
    } catch {
      setErro('Não foi possível atualizar o pedido.')
    } finally {
      setAtualizando('')
    }
  }

  return (
    <main className="order-page">
      <h1>{adminMode ? 'Gerenciar pedidos' : 'Meus pedidos'}</h1>
      {adminMode && (
        <p className="alert alert-info">
          O estoque não é atualizado automaticamente. Ajuste manualmente o produto após um pedido ou cancelamento.
        </p>
      )}
      {location.state?.pedidoCriado && (
        <p className="alert alert-success" role="status">
          Pedido registrado! Protocolo: <strong>{location.state.pedidoCriado}</strong>
          {location.state.carrinhoNaoLimpo && ' O carrinho não foi limpo; confira antes de fazer outro pedido.'}
        </p>
      )}
      {erro && <p className="alert alert-danger" role="alert">{erro}</p>}
      {carregando ? <p role="status">Carregando pedidos...</p> : pedidos.length === 0 ? (
        <p>{adminMode ? 'Ainda não há pedidos.' : 'Você ainda não fez pedidos.'}</p>
      ) : (
        <div className="orders-list">
          {pedidos.map((pedido) => {
            const proximo = proximoStatus(pedido)
            const terminal = ['concluido', 'cancelado'].includes(pedido.status)
            return (
              <article className="order-card" key={pedido.id}>
                <header className="order-card-heading">
                  <div><strong>Protocolo: {pedido.protocolo}</strong><span>{dataPedido(pedido.criadoEm)}</span></div>
                  <span className={`order-status order-status-${pedido.status}`}>{statusPedido[pedido.status] || pedido.status}</span>
                </header>
                {adminMode && (
                  <p className="order-customer">
                    Cliente: {pedido.cliente?.nome} · {pedido.cliente?.telefone}
                  </p>
                )}
                <ul className="order-items">
                  {pedido.itens.map((item) => (
                    <li key={item.produtoId}>{item.quantidade} × {item.nome} — {formatarPreco(item.precoCentavos * item.quantidade)}</li>
                  ))}
                </ul>
                <p className="order-delivery">
                  {pedido.modalidade === 'entrega'
                    ? `Entrega: ${pedido.endereco?.rua}, ${pedido.endereco?.numero} — ${pedido.endereco?.bairro}${pedido.endereco?.complemento ? ` (${pedido.endereco.complemento})` : ''}`
                    : 'Retirada na loja'}
                  {' · Taxa: '}{formatarPreco(pedido.entregaCentavos)}
                </p>
                <strong>Total: {formatarPreco(pedido.totalCentavos)}</strong>
                <div className="order-actions">
                  {!adminMode && pedido.status === 'recebido' && (
                    <button className="btn btn-outline-danger" type="button" disabled={atualizando === pedido.id} onClick={() => alterarStatus(pedido, 'cancelado')}>
                      Cancelar pedido
                    </button>
                  )}
                  {adminMode && !terminal && (
                    <>
                      {proximo && <button className="btn btn-primary" type="button" disabled={atualizando === pedido.id} onClick={() => alterarStatus(pedido, proximo)}>
                        Marcar: {statusPedido[proximo]}
                      </button>}
                      <button className="btn btn-outline-danger" type="button" disabled={atualizando === pedido.id} onClick={() => alterarStatus(pedido, 'cancelado')}>
                        Cancelar pedido
                      </button>
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}
