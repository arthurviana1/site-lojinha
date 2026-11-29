import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import multer from 'multer'
import { gerarPdf } from './pdf.js'

const objeto = (valor) => valor !== null && typeof valor === 'object' && !Array.isArray(valor)
const textoSimples = (valor) => ['string', 'number', 'boolean'].includes(typeof valor)
const limiteArquivo = 10 * 1024 * 1024
const limiteTotalArquivos = 18 * 1024 * 1024

const armazenamentoLimitado = {
  _handleFile(req, file, callback) {
    const partes = []
    let tamanho = 0
    let finalizado = false

    function concluir(erro, arquivo) {
      if (finalizado) return
      finalizado = true
      callback(erro, arquivo)
    }

    file.stream.on('data', (parte) => {
      const tamanhoTotal = (req.tamanhoArquivos || 0) + parte.length
      if (tamanhoTotal > limiteTotalArquivos) {
        const erro = new Error('O tamanho total dos arquivos não pode exceder 18 MB.')
        erro.code = 'LIMIT_TOTAL_FILE_SIZE'
        erro.status = 413
        file.stream.destroy(erro)
        return
      }

      req.tamanhoArquivos = tamanhoTotal
      tamanho += parte.length
      partes.push(parte)
    })
    file.stream.once('error', (erro) => concluir(erro))
    file.stream.once('end', () => concluir(null, {
      buffer: Buffer.concat(partes, tamanho),
      size: tamanho,
    }))
  },
  _removeFile(req, file, callback) {
    delete file.buffer
    callback(null)
  },
}

function validar(corpo) {
  if (!objeto(corpo)) return 'Envie os dados do formulário.'

  const { nome, email, respostas } = corpo
  if (typeof nome !== 'string' || !nome.trim() || nome.length > 100 || /[\r\n]/.test(nome)) {
    return 'Informe seu nome (máximo de 100 caracteres).'
  }
  if (
    typeof email !== 'string'
    || email.length > 254
    || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)
  ) {
    return 'Informe um endereço de e-mail válido.'
  }
  if (!objeto(respostas)) return 'As respostas do formulário são inválidas.'

  const entradas = Object.entries(respostas)
  if (entradas.length < 1 || entradas.length > 50) return 'Envie de 1 a 50 respostas.'
  for (const [pergunta, valor] of entradas) {
    const valores = Array.isArray(valor) ? valor : [valor]
    if (
      pergunta.length > 200
      || valores.length > 50
      || !valores.every(textoSimples)
      || valores.join(', ').length > 5000
    ) {
      return `Resposta inválida ou muito longa: "${pergunta.slice(0, 50)}".`
    }
  }
  return null
}

function lerRespostas(valor) {
  if (typeof valor !== 'string') return valor
  try {
    return JSON.parse(valor)
  } catch {
    return null
  }
}

export function criarApp({ enviarEmail, pasta, origens = [], limite = 5, proxies = 0 }) {
  const app = express()
  const upload = multer({
    storage: armazenamentoLimitado,
    limits: { fileSize: limiteArquivo, files: 5, fields: 4, fieldSize: 100 * 1024 },
  })

  if (proxies) app.set('trust proxy', proxies)
  app.use(cors({ origin: origens }))
  app.use(express.json({ limit: '100kb' }))

  app.post(
    '/api/formulario',
    rateLimit({ windowMs: 60_000, limit: limite, message: { erro: 'Muitas tentativas. Aguarde um minuto.' } }),
    upload.array('arquivos', 5),
    async (req, res) => {
      if (req.body?.website) return res.status(201).json({ mensagem: 'Resposta recebida.' })

      const corpo = { ...req.body, respostas: lerRespostas(req.body?.respostas) }
      const erro = validar(corpo)
      if (erro) return res.status(400).json({ erro })

      const arquivos = req.files ?? []
      if (!arquivos.length) return res.status(400).json({ erro: 'Selecione ao menos um arquivo para impressão.' })
      if (arquivos.reduce((total, arquivo) => total + arquivo.size, 0) > limiteTotalArquivos) {
        return res.status(400).json({ erro: 'O tamanho total dos arquivos não pode exceder 18 MB.' })
      }

      const respostas = {
        ...corpo.respostas,
        Arquivos: arquivos.length ? arquivos.map((arquivo) => arquivo.originalname).join(', ') : 'Nenhum',
      }
      const dados = { ...corpo, nome: corpo.nome.trim(), respostas }
      const pdf = await gerarPdf(dados, pasta)

      try {
        await enviarEmail(dados, pdf, arquivos)
      } catch (falha) {
        console.error(`Falha ao enviar e-mail (protocolo ${pdf.id}):`, falha.message)
        return res.status(202).json({
          mensagem: 'Pedido salvo, mas o e-mail não pôde ser enviado agora.',
          protocolo: pdf.id,
          emailEnviado: false,
        })
      }

      return res.status(201).json({
        mensagem: 'Pedido de impressão enviado.',
        protocolo: pdf.id,
        emailEnviado: true,
      })
    },
  )

  app.use((falha, req, res, next) => {
    if (res.headersSent) return next(falha)
    if (falha.code === 'LIMIT_TOTAL_FILE_SIZE') {
      return res.status(413).json({ erro: falha.message })
    }
    if (falha instanceof multer.MulterError) {
      const erro = falha.code === 'LIMIT_FILE_SIZE'
        ? 'Cada arquivo pode ter no máximo 10 MB.'
        : falha.code === 'LIMIT_FILE_COUNT'
          ? 'Você pode enviar no máximo 5 arquivos.'
          : 'Os arquivos ou campos enviados excedem os limites permitidos.'
      return res.status(400).json({ erro })
    }
    const status = falha.status || 500
    if (status >= 500) console.error(falha)
    return res.status(status).json({ erro: status >= 500 ? 'Erro interno ao processar o pedido.' : 'Requisição inválida.' })
  })

  return app
}
