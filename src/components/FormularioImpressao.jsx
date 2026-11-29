import { useState } from 'react'

const camposImpressao = [
  { nome: 'Cor', padrao: 'Colorido', opcoes: ['Colorido', 'Preto e branco'] },
  { nome: 'Tamanho do Papel', padrao: 'A4', opcoes: ['A4', 'A3', 'Carta'] },
  { nome: 'Quantidade de cópias', padrao: '1', opcoes: [1, 2, 3, 4, 5, 10] },
  { nome: 'Lados', padrao: 'Frente e verso', opcoes: ['Frente e verso', 'Apenas frente'] },
  { nome: 'Páginas', padrao: 'Todas', opcoes: ['Todas', 'Selecionar páginas'] },
  { nome: 'Tipo de papel', padrao: 'Sulfite', opcoes: ['Sulfite', 'Fotográfico', 'Couchê'] },
]

export default function FormularioImpressao() {
  const [arquivos, setArquivos] = useState([])
  const [enviando, setEnviando] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')

  async function enviarPedido(event) {
    event.preventDefault()
    setEnviando(true)
    setMensagem('')
    setErro('')

    const formulario = event.currentTarget
    const dadosFormulario = new FormData(formulario)
    const respostas = Object.fromEntries(
      camposImpressao.map((campo) => [campo.nome, dadosFormulario.get(campo.nome)]),
    )
    respostas.Observações = dadosFormulario.get('observacoes')

    const dados = new FormData()
    dados.append('nome', dadosFormulario.get('nome'))
    dados.append('email', dadosFormulario.get('email'))
    dados.append('respostas', JSON.stringify(respostas))
    dados.append('website', dadosFormulario.get('website'))
    arquivos.forEach((arquivo) => dados.append('arquivos', arquivo))

    try {
      const urlApi = new URL(import.meta.env.VITE_API_URL || 'https://site-lojinha.onrender.com')
      const caminhoApi = urlApi.pathname.replace(/\/+$/, '')
      urlApi.pathname = caminhoApi.endsWith('/api/formulario')
        ? caminhoApi
        : `${caminhoApi}/api/formulario`

      const resposta = await fetch(urlApi, { method: 'POST', body: dados })
      const tipoConteudo = resposta.headers.get('content-type') || ''
      if (!tipoConteudo.toLowerCase().includes('json')) {
        throw new Error(
          `A API respondeu com conteúdo não JSON (HTTP ${resposta.status}). Verifique se VITE_API_URL no deploy do site aponta para a URL da API terminada em /api/formulario.`,
        )
      }
      const resultado = await resposta.json()
      if (!resposta.ok) throw new Error(resultado.erro || 'Não foi possível enviar o pedido.')

      if (resultado.emailEnviado === false) {
        setErro(`${resultado.mensagem} Anote o protocolo ${resultado.protocolo}.`)
      } else {
        setMensagem(`${resultado.mensagem} Protocolo: ${resultado.protocolo}.`)
        formulario.reset()
        setArquivos([])
      }
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível enviar o pedido.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="print-form-page">
      <header className="print-banner text-center">
        <h1>Peça sua impressão</h1>
        <p>Envie seus arquivos, escolha as opções e a gente cuida do resto</p>
      </header>
      <form className="print-form" onSubmit={enviarPedido}>
        <div className="print-form-body">
          <h2>Formulário de impressão</h2>
          <div className="print-fields">
            <label>
              <span>Nome</span>
              <input className="form-control" name="nome" type="text" maxLength="100" autoComplete="name" required />
            </label>
            <label>
              <span>E-mail</span>
              <input className="form-control" name="email" type="email" maxLength="254" autoComplete="email" required />
            </label>
          </div>
          <div className="print-fields">
            {camposImpressao.map((campo) => (
              <label key={campo.nome}>
                <span>{campo.nome}</span>
                <select className="form-select" name={campo.nome} defaultValue={campo.padrao}>
                  {campo.opcoes.map((opcao) => <option key={opcao}>{opcao}</option>)}
                </select>
              </label>
            ))}
          </div>
          <label className="print-file-field">
            <span>Arquivos</span>
            <span className="print-file-drop">{arquivos.length ? arquivos.map((arquivo) => arquivo.name).join(', ') : 'Selecione ou arraste seus arquivos aqui'}</span>
            <input type="file" name="arquivos" multiple required onChange={(event) => setArquivos(Array.from(event.target.files ?? []))} />
          </label>
          <label className="print-notes-field">
            <span>Observações (opcional)</span>
            <textarea className="form-control" name="observacoes" rows="4" maxLength="5000" />
          </label>
          <label className="print-form-honeypot" aria-hidden="true">
            <span>Website</span>
            <input name="website" type="text" tabIndex="-1" autoComplete="off" />
          </label>
          {mensagem && <p className="print-confirmation" role="status">{mensagem}</p>}
          {erro && <p className="print-error" role="alert">{erro}</p>}
        </div>
        <div className="print-form-actions">
          <button className="btn btn-primary" type="submit" disabled={enviando}>
            {enviando ? 'Enviando...' : 'Pedir minha impressão'}
          </button>
        </div>
      </form>
    </section>
  )
}