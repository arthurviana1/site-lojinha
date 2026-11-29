import { test } from 'node:test'
import assert from 'node:assert/strict'
import { converterPrecoParaCentavos } from '../src/catalogoFirestore.js'

test('converte preços comuns para centavos', () => {
  assert.equal(converterPrecoParaCentavos('R$ 19,99'), 1999)
  assert.equal(converterPrecoParaCentavos('20'), 2000)
})

test('rejeita preços que não cabem com precisão segura em centavos', () => {
  assert.throws(
    () => converterPrecoParaCentavos('90071992547409.92'),
    /muito alto/,
  )
})
