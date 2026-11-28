import { useState } from 'react'
import { taxaEntregaCentavos } from '../pedidosFirestore.js'

const formatarPreco = (centavos) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function PaginaFinalizarPedido({ usuario, itens, onFinalize, onBack }) {
  const [modalidade, setModalidade] = useState('retirada')
  const [nome, setNome] = useState(`${usuario.nome} ${usuario.sobrenome}`.trim())
  const [telefone, setTelefone] = useState(usuario.telefone || '')
  const [endereco, setEndereco] = useState({ rua: '', numero: '', bairro: '', complemento: '' })
  const [erro, setErro] = useState('')
  const [criando, setCriando] = useState(false)
  const subtotal = itens.reduce((total, item) => total + item.priceCentavos * item.quantidade, 0)
  const entrega = modalidade === 'entrega' ? taxaEntregaCentavos : 0

  async function enviarPedido(event) {
    event.preventDefault()
    setErro('')
    setCriando(true)
    try {
      await onFinalize({ nome, telefone, modalidade, endereco })
    } catch (error) {
      setErro(error.message || 'Não foi possível registrar o pedido.')
      setCriando(false)
    }
  }

  if (!itens.length) {
    return (
      <main className="order-page">
        <h1>Finalizar pedido</h1>
        <p>Seu carrinho está vazio.</p>
        <button className="btn btn-outline-primary" type="button" onClick={onBack}>Voltar ao carrinho</button>
      </main>
    )
  }

  return (
    <main className="order-page">
      <h1>Finalizar pedido</h1>
      <form className="order-checkout" onSubmit={enviarPedido}>
        <section className="order-panel">
          <h2>Contato</h2>
          <label className="order-field">
            Nome
            <input className="form-control" value={nome} onChange={(event) => setNome(event.target.value)} required />
          </label>
          <label className="order-field">
            Telefone
            <input className="form-control" type="tel" value={telefone} onChange={(event) => setTelefone(event.target.value)} required />
          </label>
        </section>

        <section className="order-panel">
          <h2>Como deseja receber?</h2>
          <label className="order-choice">
            <input type="radio" name="modalidade" value="retirada" checked={modalidade === 'retirada'} onChange={() => setModalidade('retirada')} />
            Retirada na loja — grátis
          </label>
          <label className="order-choice">
            <input type="radio" name="modalidade" value="entrega" checked={modalidade === 'entrega'} onChange={() => setModalidade('entrega')} />
            Entrega — {formatarPreco(taxaEntregaCentavos)}
          </label>
          {modalidade === 'entrega' && (
            <div className="order-address">
              <label className="order-field">
                Endereço
                <input className="form-control" value={endereco.rua} onChange={(event) => setEndereco({ ...endereco, rua: event.target.value })} required />
              </label>
              <label className="order-field">
                Número
                <input className="form-control" value={endereco.numero} onChange={(event) => setEndereco({ ...endereco, numero: event.target.value })} required />
              </label>
              <label className="order-field">
                Bairro
                <input className="form-control" value={endereco.bairro} onChange={(event) => setEndereco({ ...endereco, bairro: event.target.value })} required />
              </label>
              <label className="order-field">
                Complemento (opcional)
                <input className="form-control" value={endereco.complemento} onChange={(event) => setEndereco({ ...endereco, complemento: event.target.value })} />
              </label>
            </div>
          )}
        </section>

        <section className="order-panel order-summary">
          <h2>Resumo</h2>
          {itens.map((item) => (
            <p key={item.id}><span>{item.quantidade} × {item.name}</span><strong>{formatarPreco(item.priceCentavos * item.quantidade)}</strong></p>
          ))}
          <p><span>Produtos</span><strong>{formatarPreco(subtotal)}</strong></p>
          <p><span>{modalidade === 'entrega' ? 'Entrega' : 'Retirada'}</span><strong>{formatarPreco(entrega)}</strong></p>
          <p className="order-total"><span>Total</span><strong>{formatarPreco(subtotal + entrega)}</strong></p>
        </section>

        {erro && <p className="alert alert-danger" role="alert">{erro}</p>}
        <div className="order-actions">
          <button className="btn btn-outline-primary" type="button" onClick={onBack} disabled={criando}>Voltar ao carrinho</button>
          <button className="btn btn-primary" type="submit" disabled={criando}>{criando ? 'Registrando pedido...' : 'Confirmar pedido'}</button>
        </div>
      </form>
    </main>
  )
}
