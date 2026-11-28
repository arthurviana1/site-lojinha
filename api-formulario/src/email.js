import nodemailer from 'nodemailer'

export function criarEnviador(env) {
  const porta = Number(env.SMTP_PORT || 587)
  const transporte = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: porta,
    secure: porta === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  })

  return ({ nome, email }, pdf, arquivos = []) => transporte.sendMail({
    from: env.EMAIL_FROM,
    to: env.EMAIL_TO,
    replyTo: { name: nome, address: email },
    subject: `Pedido de impressão - ${nome}`,
    text: `Novo pedido de impressão de ${nome} <${email}>.\nProtocolo: ${pdf.id}\nO PDF do formulário e os arquivos enviados estão anexados separadamente.`,
    attachments: [
      { filename: pdf.arquivo, path: pdf.caminho },
      ...arquivos.map((arquivo) => ({
        filename: arquivo.originalname,
        content: arquivo.buffer,
        contentType: arquivo.mimetype,
      })),
    ],
  })
}
