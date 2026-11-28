import { useState } from 'react'

const configuracoes = {
  destaque: {
    singular: 'destaque',
    campos: [
      { name: 'title', label: 'Título', required: true },
      { name: 'description', label: 'Descrição', type: 'textarea', required: true },
      { name: 'image', label: 'URL ou caminho da imagem', required: true },
    ],
  },
  categoria: {
    singular: 'categoria',
    campos: [
      { name: 'name', label: 'Nome da categoria', required: true },
      { name: 'image', label: 'URL ou caminho da imagem' },
    ],
  },
  produto: {
    singular: 'produto',
    campos: [
      { name: 'name', label: 'Nome do produto', required: true },
      { name: 'categoryId', label: 'Categoria', type: 'category', required: true },
      { name: 'price', label: 'Preço', required: true, placeholder: 'R$ 0,00' },
      { name: 'estoque', label: 'Estoque (unidades)', type: 'number', required: true, min: 0, step: 1 },
      { name: 'image', label: 'URL ou caminho da imagem', required: true },
      { name: 'brand', label: 'Marca' },
      { name: 'description', label: 'Descrição', type: 'textarea' },
    ],
  },
}

export default function PaginaAdmin({ dialog, destaques, categorias, produtos, onSave, onDelete, onClose }) {
  if (!dialog) return null

  const collections = { destaque: destaques, categoria: categorias, produto: produtos }
  return <AdminModal key={dialog.id} dialog={dialog} collections={collections} onSave={onSave} onDelete={onDelete} onClose={onClose} />
}

function AdminModal({ dialog, collections, onSave, onDelete, onClose }) {
  const [draft, setDraft] = useState(() => dialog.index === null ? {} : { ...collections[dialog.tipo][dialog.index] })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function saveItem(event) {
    event.preventDefault()
    const { tipo, index } = dialog
    const currentItems = collections[tipo]

    if (tipo === 'categoria' && currentItems.some((item, itemIndex) => item.name.trim().toLocaleLowerCase('pt-BR') === draft.name.trim().toLocaleLowerCase('pt-BR') && itemIndex !== index)) {
      setErro('Já existe uma categoria com esse nome.')
      return
    }

    setSalvando(true)
    setErro('')
    try {
      await onSave(tipo, draft, index)
      onClose()
    } catch (error) {
      setErro(error.message || 'Não foi possível salvar. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  async function deleteItem() {
    const { tipo, index } = dialog
    setSalvando(true)
    setErro('')
    try {
      await onDelete(tipo, collections[tipo][index].id)
      onClose()
    } catch (error) {
      setErro(error.message || 'Não foi possível excluir. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  const categoryInUse = dialog.mode === 'delete'
    && dialog.tipo === 'categoria'
    && collections.produto.some((produto) => produto.categoryId === collections.categoria[dialog.index]?.id)
  const lastCategory = dialog.mode === 'delete' && dialog.tipo === 'categoria' && collections.categoria.length === 1

  return (
    <div className="admin-modal-backdrop" onMouseDown={(event) => { if (!salvando && event.target === event.currentTarget) onClose() }}>
      <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title">
        {dialog.mode === 'form' ? (
          <>
            <div className="admin-modal-heading">
              <div>
                <h2 id="admin-modal-title">{dialog.index === null ? 'Adicionar' : 'Editar'} {configuracoes[dialog.tipo].singular}</h2>
              </div>
              <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Fechar" disabled={salvando}>×</button>
            </div>
            <form onSubmit={saveItem}>
              {configuracoes[dialog.tipo].campos.map((campo) => (
                <label className="admin-form-field" key={campo.name}>
                  {campo.label}
                  {campo.type === 'textarea' ? (
                    <textarea
                      required={campo.required}
                      rows="3"
                      value={draft[campo.name] || ''}
                      onChange={(event) => setDraft({ ...draft, [campo.name]: event.target.value })}
                    />
                  ) : campo.type === 'category' ? (
                    <select
                      required={campo.required}
                      value={draft[campo.name] || ''}
                      onChange={(event) => setDraft({ ...draft, [campo.name]: event.target.value })}
                    >
                      <option value="" disabled>Selecione uma categoria</option>
                      {collections.categoria.map((categoria) => <option key={categoria.id} value={categoria.id}>{categoria.name}</option>)}
                    </select>
                  ) : (
                    <input
                      type={campo.type || 'text'}
                      required={campo.required}
                      placeholder={campo.placeholder || ''}
                      min={campo.min}
                      step={campo.step}
                      value={draft[campo.name] ?? ''}
                      onChange={(event) => setDraft({ ...draft, [campo.name]: event.target.value })}
                    />
                  )}
                </label>
              ))}
              {erro && <p className="admin-form-error" role="alert">{erro}</p>}
              <div className="admin-modal-actions">
                <button type="button" className="admin-button admin-button-secondary" onClick={onClose} disabled={salvando}>Cancelar</button>
                <button type="submit" className="admin-button admin-button-primary" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="admin-modal-heading">
              <div>
                <h2 id="admin-modal-title">Excluir {configuracoes[dialog.tipo].singular}?</h2>
              </div>
              <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Fechar" disabled={salvando}>×</button>
            </div>
            <p className="admin-delete-copy">
              {categoryInUse
                ? 'Não é possível excluir esta categoria enquanto houver produtos associados. Edite esses produtos e escolha outra categoria primeiro.'
                : lastCategory
                  ? 'A loja precisa ter ao menos uma categoria para organizar os produtos.'
                : 'Esta ação exclui o item do Firestore permanentemente.'}
            </p>
            <div className="admin-modal-actions">
              <button type="button" className="admin-button admin-button-secondary" onClick={onClose} disabled={salvando}>Cancelar</button>
              {!categoryInUse && !lastCategory && <button type="button" className="admin-button admin-button-danger" onClick={deleteItem} disabled={salvando}>{salvando ? 'Excluindo...' : 'Sim, excluir'}</button>}
            </div>
            {erro && <p className="admin-form-error" role="alert">{erro}</p>}
          </>
        )}
      </section>
    </div>
  )
}
