import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { criarApp } from '../src/app.js'

async function montar(t, enviarEmail = async () => {}) {
  const pasta = await mkdtemp(path.join(tmpdir(), 'pedido-impressao-'))
  const servidor = criarApp({ enviarEmail, pasta, limite: 20 }).listen(0, '127.0.0.1')
  await new Promise((resolve) => servidor.once('listening', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => servidor.close((erro) => erro ? reject(erro) : resolve()))
    await rm(pasta, { recursive: true, force: true })
  })

  return {
    pasta,
    enviar: (body, headers) => fetch(`http://127.0.0.1:${servidor.address().port}/api/formulario`, {
      method: 'POST',
      headers,
      body,
    }),
  }
}

function criarFormulario({ nome = 'Maria', email = 'maria@exemplo.com', respostas, arquivos = [] } = {}) {
  const dados = new FormData()
  dados.append('nome', nome)
  dados.append('email', email)
  dados.append('respostas', JSON.stringify(respostas ?? { Cor: 'Colorido', Observações: 'Teste' }))
  for (const arquivo of arquivos) {
    dados.append('arquivos', new Blob([arquivo.conteudo], { type: arquivo.tipo }), arquivo.nome)
  }
  return dados
}

test('gera o PDF e envia os arquivos originais como anexos separados', async (t) => {
  let pedido
  const { pasta, enviar } = await montar(t, async (dados, pdf, arquivos) => {
    pedido = { dados, pdf, arquivos }
  })
  const resposta = await enviar(criarFormulario({
    respostas: { Cor: 'Colorido', Páginas: 'Todas' },
    arquivos: [{ nome: 'trabalho.pdf', tipo: 'application/pdf', conteudo: 'arquivo de impressão' }],
  }))

  assert.equal(resposta.status, 201)
  assert.equal(pedido.dados.respostas.Cor, 'Colorido')
  assert.equal(pedido.dados.respostas.Arquivos, 'trabalho.pdf')
  assert.equal(pedido.arquivos.length, 1)
  assert.equal(pedido.arquivos[0].originalname, 'trabalho.pdf')
  assert.equal(pedido.arquivos[0].buffer.toString(), 'arquivo de impressão')

  const arquivosPdf = await readdir(pasta)
  assert.equal(arquivosPdf.length, 1)
  assert.ok((await readFile(path.join(pasta, arquivosPdf[0]))).toString('ascii').startsWith('%PDF-'))
})

test('rejeita respostas inválidas e mais de cinco arquivos', async (t) => {
  const { enviar } = await montar(t)
  const semEmail = await enviar(criarFormulario({ email: 'inválido' }))
  assert.equal(semEmail.status, 400)
  const semArquivo = await enviar(criarFormulario())
  assert.equal(semArquivo.status, 400)

  const muitosArquivos = criarFormulario({
    arquivos: Array.from({ length: 6 }, (_, index) => ({
      nome: `arquivo-${index}.pdf`,
      tipo: 'application/pdf',
      conteudo: 'x',
    })),
  })
  const excesso = await enviar(muitosArquivos)
  assert.equal(excesso.status, 400)
  assert.match((await excesso.json()).erro, /5 arquivos/)
})

test('rejeita o total de arquivos acima de 18 MB durante o recebimento', async (t) => {
  let emailEnviado = false
  const { pasta, enviar } = await montar(t, async () => { emailEnviado = true })
  const arquivos = [
    { nome: 'grande-a.pdf', tipo: 'application/pdf', conteudo: new Uint8Array(10 * 1024 * 1024) },
    { nome: 'grande-b.pdf', tipo: 'application/pdf', conteudo: new Uint8Array(8 * 1024 * 1024 + 1) },
  ]
  const resposta = await enviar(criarFormulario({ arquivos }))

  assert.equal(resposta.status, 413)
  assert.match((await resposta.json()).erro, /total.*18 MB/i)
  assert.equal(emailEnviado, false)
  assert.equal(await readdir(pasta).then((arquivosSalvos) => arquivosSalvos.length), 0)
})

test('mantém o PDF e informa quando o envio do e-mail falha', async (t) => {
  const { pasta, enviar } = await montar(t, async () => { throw new Error('Brevo indisponível') })
  const resposta = await enviar(criarFormulario({
    arquivos: [{ nome: 'pedido.pdf', tipo: 'application/pdf', conteudo: 'arquivo de impressão' }],
  }))
  const resultado = await resposta.json()

  assert.equal(resposta.status, 202)
  assert.equal(resultado.emailEnviado, false)
  assert.ok(resultado.protocolo)
  assert.equal((await readdir(pasta)).length, 1)
})
