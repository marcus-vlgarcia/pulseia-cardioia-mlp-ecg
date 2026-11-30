import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'
import { handle, startModel } from './server.mjs'

const model = startModel()

function call(method, url, body) {
  const request = Readable.from(body === undefined ? [] : [Buffer.from(body)])
  return handle(Object.assign(request, { method, url }), model)
}

try {
  for (let attempt = 0; attempt < 300 && !model.ready(); attempt++) await delay(100)
  assert.deepEqual(await call('GET', '/health'), [200, { status: 'ready' }])
  for (const category of ['normal', 'anormal']) {
    const [sampleStatus, sample] = await call('GET', '/examples/' + category)
    assert.equal(sampleStatus, 200)
    const [status, result] = await call('POST', '/predict', JSON.stringify({ image: sample.image }))
    assert.equal(status, 200)
    assert.equal(result.category, category)
    assert.equal(result.model, 'cardioia-cnn-v1')
    assert.ok(Object.values(result.scores).every((score) => score >= 0 && score <= 1))
    assert.ok(Math.abs(result.scores.normal + result.scores.anormal - 1) < 1e-9)
    console.log(JSON.stringify({ file: sample.name, status, ...result }))
  }
  assert.equal((await call('POST', '/predict', '{}'))[0], 400)
  assert.equal((await call('POST', '/predict', '{"image":"eA=="}'))[0], 422)
  assert.equal((await call('POST', '/predict', JSON.stringify({ image: 'a'.repeat(7_400_000) })))[0], 413)
  assert.equal((await call('GET', '/missing'))[0], 404)
  console.log('OK · saúde, duas inferências reais, arquivo inválido, limite de upload e rota desconhecida.')
} finally {
  model.close()
}
