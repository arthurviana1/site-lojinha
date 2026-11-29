import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { criarEnviador } from '../src/email.js'

async function criarPdfTemporario(t) {
  const pasta = await mkdtemp(path.join(tmpdir(), 'brevo-email-'))
  const caminho = path.join(pasta, 'pedido.pdf')
  await writeFile(caminho, Buffer.from('PDF do pedido'))
  t.after(() => rm(pasta, { recursive: true, force: true }))
  return { arquivo: 'pedido.pdf', caminho, id: 'protocolo-teste' }
}

test('envia PDF e arquivos pela API HTTPS do Brevo', async (t) => {
  const pdf = await criarPdfTemporario(t)
  const respostaFetch = t.mock.method(globalThis, 'fetch', async (url, opcoes) => {
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email')
    assert.equal(opcoes.method, 'POST')
    assert.equal(opcoes.headers['api-key'], 'xkeysib_teste')

    const corpo = JSON.parse(opcoes.body)
    assert.deepEqual(corpo.sender, { name: 'Lojinha', email: 'remetente@exemplo.com' })
    assert.deepEqual(corpo.to, [{ email: 'destino@exemplo.com' }])
    assert.deepEqual(corpo.replyTo, { name: 'Maria', email: 'cliente@exemplo.com' })
    assert.equal(corpo.attachment[0].name, 'pedido.pdf')
    assert.equal(Buffer.from(corpo.attachment[0].content, 'base64').toString(), 'PDF do pedido')
    assert.equal(corpo.attachment[1].name, 'arquivo.pdf')
    assert.equal(Buffer.from(corpo.attachment[1].content, 'base64').toString(), 'arquivo original')

    return new Response(JSON.stringify({ messageId: 'email-teste' }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    })
  })

  await criarEnviador({
    BREVO_API_KEY: 'xkeysib_teste',
    EMAIL_FROM: 'remetente@exemplo.com',
    EMAIL_FROM_NAME: 'Lojinha',
    EMAIL_TO: 'destino@exemplo.com',
  })(
    { nome: 'Maria', email: 'cliente@exemplo.com' },
    pdf,
    [{ originalname: 'arquivo.pdf', buffer: Buffer.from('arquivo original') }],
  )

  assert.equal(respostaFetch.mock.callCount(), 1)
})

test('expõe erro retornado pelo Brevo', async (t) => {
  const pdf = await criarPdfTemporario(t)
  t.mock.method(globalThis, 'fetch', async () => new Response(
    JSON.stringify({ message: 'Invalid API key' }),
    { status: 401, headers: { 'Content-Type': 'application/json' } },
  ))

  await assert.rejects(
    criarEnviador({ BREVO_API_KEY: 'chave_invalida', EMAIL_FROM: 'x', EMAIL_TO: 'y' })(
      { nome: 'Maria', email: 'cliente@exemplo.com' },
      pdf,
    ),
    /Falha na API do Brevo \(HTTP 401\): Invalid API key/,
  )
})
