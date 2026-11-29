import path from 'node:path'
import { criarApp } from './app.js'
import { criarEnviador } from './email.js'

const faltando = ['BREVO_API_KEY', 'EMAIL_FROM', 'EMAIL_TO'].filter((variavel) => !process.env[variavel])
if (faltando.length) {
  console.error(`Configure no .env: ${faltando.join(', ')}`)
  process.exit(1)
}

const app = criarApp({
  enviarEmail: criarEnviador(process.env),
  pasta: path.resolve(process.env.PASTA_RESPOSTAS || 'respostas'),
  origens: (process.env.ORIGENS_PERMITIDAS || '').split(',').map((origem) => origem.trim()).filter(Boolean),
  proxies: Number(process.env.TRUST_PROXY || 0),
})

const porta = Number(process.env.PORT || 3000)
app.listen(porta, (erro) => {
  if (erro) throw erro
  console.log(`API em http://localhost:${porta}`)
})
