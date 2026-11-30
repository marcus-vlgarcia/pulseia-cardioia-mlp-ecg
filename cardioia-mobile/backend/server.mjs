import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const MAX_BYTES = 7 * 1024 * 1024
const examples = new Set(['normal', 'anormal'])

export function startModel() {
  const worker = spawn(process.env.PYTHON || 'python3', [
    fileURLToPath(new URL('./infer.py', import.meta.url)),
  ], {
    stdio: ['pipe', 'pipe', 'inherit'],
    env: { ...process.env, TF_CPP_MIN_LOG_LEVEL: '2' },
  })
  const output = createInterface({ input: worker.stdout })
  const pending = []
  let ready = false

  function unavailable() {
    ready = false
    for (const request of pending.splice(0)) {
      clearTimeout(request.timer)
      request.resolve(null)
    }
  }

  worker.on('error', (error) => {
    console.error(error.message)
    unavailable()
  })
  worker.on('close', unavailable)
  worker.stdin.on('error', unavailable)
  output.on('line', (line) => {
    const result = JSON.parse(line)
    if (result.ready) {
      ready = true
      return
    }
    const request = pending.shift()
    if (request) {
      clearTimeout(request.timer)
      request.resolve(result)
    }
  })

  return {
    ready: () => ready,
    close: () => worker.kill(),
    predict: (image) => {
      if (!ready || pending.length >= 4) return Promise.resolve(null)
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          unavailable()
          worker.kill()
        }, 20_000)
        pending.push({ resolve, timer })
        worker.stdin.write(JSON.stringify({ image }) + '\n')
      })
    },
  }
}

async function readImage(request) {
  let bytes = 0
  const chunks = []
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length
    if (bytes > MAX_BYTES) return { status: 413, error: 'A imagem excede 5 MB.' }
    chunks.push(chunk)
  }

  try {
    const { image } = JSON.parse(Buffer.concat(chunks).toString('utf8')) ?? {}
    if (typeof image === 'string' && image.length > 0) {
      if (image.length * 3 / 4 - (image.endsWith('==') ? 2 : image.endsWith('=') ? 1 : 0) > 5 * 1024 * 1024) {
        return { status: 413, error: 'A imagem excede 5 MB.' }
      }
      return { image }
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  }
  return { status: 400, error: 'Envie uma imagem no campo image.' }
}

export async function handle(request, model) {
  const method = request.method
  const path = request.url?.split('?')[0]
  if (method === 'OPTIONS') return [204]
  if (method === 'GET' && path === '/health') {
    const ready = model.ready()
    return [ready ? 200 : 503, { status: ready ? 'ready' : 'unavailable' }]
  }
  if (method === 'GET' && path?.startsWith('/examples/')) {
    const id = path.slice('/examples/'.length)
    if (examples.has(id)) {
      const image = await readFile(new URL(`../mobile/assets/ecg-${id}.png`, import.meta.url))
      return [200, { name: `ecg-${id}.png`, image: image.toString('base64') }]
    }
  }
  if (method === 'POST' && path === '/predict') {
    const upload = await readImage(request)
    if (upload.error) return [upload.status, { error: upload.error }]
    const result = await model.predict(upload.image)
    if (!result) return [503, { error: 'CNN indisponível. Confira o servidor e tente de novo.' }]
    return [result.error ? 422 : 200, result]
  }
  return [404, { error: 'Rota não encontrada.' }]
}

export function createApi(model) {
  return createServer(async (request, response) => {
    let status, body
    try {
      [status, body] = await handle(request, model)
    } catch (error) {
      console.error(error.message)
      status = 500
      body = { error: 'Falha ao processar a solicitação.' }
    }
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      ...(status === 413 ? { Connection: 'close' } : {}),
    })
    response.end(body === undefined ? undefined : JSON.stringify(body))
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const model = startModel()
  const server = createApi(model)
  const port = Number(process.env.PORT || 8000)
  server.listen(port, process.env.HOST || '127.0.0.1')
  try {
    await once(server, 'listening')
    console.log(`CardioIA API · porta ${port}`)
  } catch (error) {
    model.close()
    throw error
  }
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      model.close()
      server.close()
    })
  }
}
