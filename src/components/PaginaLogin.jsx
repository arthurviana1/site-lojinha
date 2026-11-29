import { useState } from 'react'
import CabecalhoAcesso from './CabecalhoAcesso.jsx'
import CampoSenha from './CampoSenha.jsx'

export default function PaginaLogin({ onLogin, onHome, onRegister, onRecover, authCarregando = false }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [senhaVisivel, setSenhaVisivel] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviarFormulario(event) {
    event.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await onLogin(email.trim(), senha)
    } catch (error) {
      setErro(error.message || 'Não foi possível entrar. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="login-page">
      <CabecalhoAcesso onHome={onHome} />
      <section className="login-content">
        <form className="login-form" onSubmit={enviarFormulario}>
          <h1>Faça seu login</h1>
          <label htmlFor="login-email">E-mail</label>
          <input id="login-email" className="form-control" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <div className="login-password-heading">
            <label htmlFor="login-password">Senha</label>
            <button type="button" onClick={onRecover}>Esqueceu senha?</button>
          </div>
<<<<<<< Updated upstream
          <CampoSenha id="login-password" value={senha} onChange={(event) => setSenha(event.target.value)} autoComplete="current-password" />
=======
          <div className="login-password-field">
            <input id="login-password" className="form-control" type={senhaVisivel ? 'text' : 'password'} autoComplete="current-password" value={senha} onChange={(event) => setSenha(event.target.value)} required />
            <button className="login-password-toggle" type="button" aria-controls="login-password" aria-pressed={senhaVisivel} onClick={() => setSenhaVisivel(!senhaVisivel)}>
              {senhaVisivel ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
>>>>>>> Stashed changes
          {erro && <p className="login-error" role="alert">{erro}</p>}
          <button className="login-submit btn btn-primary" type="submit" disabled={enviando || authCarregando}>{enviando ? 'Entrando...' : authCarregando ? 'Verificando sessão...' : 'Continuar'}</button>
          <p className="login-register-prompt">Não possui cadastro?</p>
          <button className="login-register btn btn-outline-primary" type="button" onClick={onRegister}>Crie sua conta</button>
        </form>
      </section>
    </main>
  )
}