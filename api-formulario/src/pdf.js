import { createWriteStream } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import PDFDocument from 'pdfkit'

export async function gerarPdf({ nome, email, respostas }, pasta) {
  await mkdir(pasta, { recursive: true })

  const id = randomUUID()
  const data = new Date()
  const arquivo = `${data.toISOString().slice(0, 10)}_${id}.pdf`
  const caminho = path.join(pasta, arquivo)
  const temporario = `${caminho}.tmp`

  const doc = new PDFDocument({ size: 'A4', margin: 50 })
  const gravacao = pipeline(doc, createWriteStream(temporario))

  try {
    doc.font('Helvetica-Bold').fontSize(18).text('Pedido de impressão')
    doc.moveDown(0.3).font('Helvetica').fontSize(9).fillColor('#555')
      .text(`Protocolo: ${id}`)
      .text(`Recebido em: ${data.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`)
    doc.moveDown(1.5).fillColor('black')

    const campos = [['Nome', nome], ['E-mail', email], ...Object.entries(respostas)]
    for (const [pergunta, resposta] of campos) {
      doc.font('Helvetica-Bold').fontSize(11).text(pergunta)
      const texto = Array.isArray(resposta) ? resposta.join(', ') : String(resposta)
      doc.font('Helvetica').text(texto.replace(/\r\n?/g, '\n') || '-').moveDown()
    }
    doc.end()
    await gravacao
    await rename(temporario, caminho)
  } catch (erro) {
    doc.destroy()
    await rm(temporario, { force: true })
    throw erro
  }

  return { id, arquivo, caminho }
}
