import { Platform } from 'react-native'

const emulatorHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1'
const baseUrl = (process.env.EXPO_PUBLIC_API_URL || `http://${emulatorHost}:8000`).replace(/\/+$/, '')

export async function callApi(path, options) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 25_000)
  try {
    const response = await fetch(baseUrl + path, { ...options, signal: controller.signal })
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'Falha ao consultar a API.')
    return body
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof TypeError) {
      throw new Error('Confira se a API está rodando e se o endereço é acessível pelo aparelho.')
    }
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

export function predict(image) {
  return callApi('/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image }),
  })
}
