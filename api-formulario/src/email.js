import { readFile } from 'node:fs/promises'

const brevoUrl = 'https://api.brevo.com/v3/smtp/email'

export function criarEnviador(env) {
  return async ({ nome, email }, pdf, arquivos = []) => {
    const pdfConteudo = await readFile(pdf.caminho)
    const anexos = [
      { name: pdf.arquivo, content: pdfConteudo.toString('base64') },
      ...arquivos.map((arquivo) => ({
        name: arquivo.originalname,
        content: arquivo.buffer.toString('base64'),
      })),
    ]

    const resposta = await fetch(brevoUrl, {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: env.EMAIL_FROM_NAME || 'Lojinha',
          email: env.EMAIL_FROM,
        },
        to: [{ email: env.EMAIL_TO }],
        replyTo: { name: nome, email },
        subject: `Pedido de impressão - ${nome}`,
        textContent: `Novo pedido de impressão de ${nome} <${email}>.\nProtocolo: ${pdf.id}\nO PDF do formulário e os arquivos enviados estão anexados separadamente.`,
        attachment: anexos,
      }),
    })

    let resultado
    try {
      resultado = await resposta.json()
    } catch {
      throw new Error(`O Brevo retornou uma resposta inválida (HTTP ${resposta.status}).`)
    }

    if (!resposta.ok) {
      const mensagem = typeof resultado.message === 'string'
        ? resultado.message
        : 'Erro não detalhado.'
      throw new Error(`Falha na API do Brevo (HTTP ${resposta.status}): ${mensagem}`)
    }
  }
}
