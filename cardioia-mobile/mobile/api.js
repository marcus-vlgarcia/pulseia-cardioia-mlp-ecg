import { Platform } from 'react-native'

const emulatorHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1'
const baseUrl = (process.env.EXPO_PUBLIC_API_URL?.trim() || `http://${emulatorHost}:8000`).replace(/\/+$/, '')
const responseError = 'A API retornou uma resposta inesperada. Confira o endereço configurado.'

async function callApi(path, options) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 25_000)
  try {
    const response = await fetch(baseUrl + path, { ...options, signal: controller.signal })
    const body = await response.json()
    if (!response.ok) {
      throw new Error(typeof body?.error === 'string' ? body.error : 'Falha ao consultar a API.')
    }
    return body
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof TypeError) {
      throw new Error('Confira se a API está rodando e se o endereço é acessível pelo aparelho.')
    }
    if (error instanceof SyntaxError) throw new Error(responseError)
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

export async function getExample(id) {
  const sample = await callApi('/examples/' + id)
  if (typeof sample?.name !== 'string' || typeof sample?.image !== 'string' || !sample.image) {
    throw new Error(responseError)
  }
  return { name: sample.name, image: sample.image, uri: 'data:image/png;base64,' + sample.image }
}

export async function predict(image) {
  const result = await callApi('/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image }),
  })
  const { category, scores } = result ?? {}
  const validScore = (score) => Number.isFinite(score) && score >= 0 && score <= 1
  if (!['normal', 'anormal'].includes(category) || !validScore(scores?.normal) || !validScore(scores?.anormal)) {
    throw new Error(responseError)
  }
  return result
}
