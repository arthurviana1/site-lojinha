import Imagem from './Imagem.jsx'

const formatarPreco = (valor) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function PaginaCarrinho({
  itens,
  carregando,
  erroCatalogo,
  erroCarrinho,
  onChangeQuantity,
  onRemove,
  onContinueShopping,
  onCheckout,
}) {
  const quantidadeTotal = itens.reduce((total, item) => total + item.quantidade, 0)
  const precoTotal = itens.reduce((total, item) => total + item.priceCentavos * item.quantidade, 0)
  const estoqueInsuficiente = itens.some((item) =>
    !Number.isSafeInteger(item.estoque) || item.quantidade > item.estoque
  )

  if (carregando) {
    return <main className="cart-page container-fluid"><p role="status">Carregando seu carrinho...</p></main>
  }

  return (
    <main className="cart-page container-fluid">
      <h1>Carrinho <span>({quantidadeTotal} {quantidadeTotal === 1 ? 'item' : 'itens'})</span></h1>
      {erroCarrinho && <p className="alert alert-warning" role="alert">{erroCarrinho}</p>}
      {estoqueInsuficiente && (
        <p className="alert alert-warning" role="alert">
          Há produtos sem estoque cadastrado ou com quantidade acima do disponível. Ajuste ou remova esses itens para continuar.
        </p>
      )}
      {erroCatalogo ? (
        <p className="alert alert-danger" role="alert">{erroCatalogo}</p>
      ) : itens.length === 0 ? (
        <div className="cart-empty">
          <p>Seu carrinho está vazio.</p>
          <button className="btn btn-outline-primary" type="button" onClick={onContinueShopping}>Continuar comprando</button>
        </div>
      ) : (
        <>
          <div className="cart-table-wrap">
            <table className="cart-table">
              <thead>
                <tr>
                  <th scope="col">Itens</th>
                  <th scope="col">Preço</th>
                  <th scope="col">Quantidade</th>
                  <th scope="col">Total</th>
                  <th scope="col"><span className="visually-hidden">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Itens">
                      <div className="cart-product">
                        <Imagem src={item.image} alt={item.name} label={item.name} className="cart-product-image" />
                        <span>{item.name}</span>
                      </div>
                    </td>
                    <td data-label="Preço">{formatarPreco(item.priceCentavos / 100)}</td>
                    <td data-label="Quantidade">
                      <div className="cart-quantity-control" aria-label={`Quantidade de ${item.name}`}>
                        <button
                          type="button"
                          aria-label={`Diminuir quantidade de ${item.name}`}
                          onClick={() => onChangeQuantity(item.id, item.quantidade - 1)}
                          disabled={item.quantidade <= 1}
                        >
                          −
                        </button>
                        <span aria-live="polite">{item.quantidade}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar quantidade de ${item.name}`}
                          onClick={() => onChangeQuantity(item.id, item.quantidade + 1)}
                          disabled={item.quantidade >= 99 || !Number.isSafeInteger(item.estoque) || item.quantidade >= item.estoque}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td data-label="Total">{formatarPreco(item.priceCentavos * item.quantidade / 100)}</td>
                    <td data-label="Ações">
                      <button className="cart-remove btn btn-outline-danger" type="button" onClick={() => onRemove(item.id)}>Remover</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cart-summary">
            <strong>Total: {formatarPreco(precoTotal / 100)}</strong>
            <button className="btn btn-outline-primary" type="button" onClick={onContinueShopping}>Continuar comprando</button>
            <button className="btn btn-primary" type="button" onClick={onCheckout} disabled={estoqueInsuficiente}>Finalizar pedido</button>
          </div>
        </>
      )}
    </main>
  )
}
