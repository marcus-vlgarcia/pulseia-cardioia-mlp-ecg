import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { getExample, predict } from './api'

const labels = { normal: 'Normal', anormal: 'Anormal' }
const percent = (value) => (value * 100).toFixed(1).replace('.', ',') + '%'
const ink = '#132d39'
const teal = '#006357'
const maxImageBytes = 5 * 1024 * 1024
const imageSizeError = 'Selecione uma imagem de até 5 MB.'

function pickerImage(selection) {
  if (!selection || selection.canceled) return null
  const asset = selection.assets?.[0]
  if (!asset?.base64) throw new Error('Não foi possível ler a imagem selecionada.')
  const padding = asset.base64.endsWith('==') ? 2 : Number(asset.base64.endsWith('='))
  if (asset.base64.length * 3 / 4 - padding > maxImageBytes) throw new Error(imageSizeError)
  return { name: asset.fileName || 'Imagem selecionada', uri: asset.uri, image: asset.base64 }
}

function readBrowserImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const unreadable = () => reject(new Error('Não foi possível ler a imagem selecionada.'))
    reader.onerror = unreadable
    reader.onabort = unreadable
    reader.onload = () => {
      const uri = reader.result
      if (typeof uri !== 'string') {
        unreadable()
        return
      }
      resolve({ name: file.name, uri, image: uri.slice(uri.indexOf(',') + 1) })
    }
    reader.readAsDataURL(file)
  })
}

function Button({ children, onPress, disabled, primary = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, primary && styles.primaryButton, disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, primary && styles.primaryText]}>{children}</Text>
    </Pressable>
  )
}

function Result({ result, onLayout }) {
  return (
    <View style={styles.panel} accessibilityLiveRegion="polite" onLayout={onLayout}>
      <Text style={styles.label}>Resultado da CNN</Text>
      <Text accessibilityRole="header" style={styles.resultTitle}>{labels[result.category]}</Text>
      <Text style={styles.muted}>Escores do modelo por categoria</Text>
      {Object.entries(labels).map(([id, label]) => {
        const score = result.scores[id]
        return (
          <View key={id} style={styles.score}>
            <View style={styles.scoreLabel}>
              <Text style={styles.buttonText}>{label}</Text>
              <Text style={styles.buttonText}>{percent(score)}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${score * 100}%` }]} />
            </View>
          </View>
        )
      })}
    </View>
  )
}

function Classifier() {
  const scroll = useRef(null)
  const webPicker = useRef(null)
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(Platform.OS === 'android' ? 'select' : null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (Platform.OS !== 'android') return
    let active = true
    ImagePicker.getPendingResultAsync()
      .then((selection) => {
        if (!active) return
        const image = pickerImage(selection)
        if (image) setSelected(image)
      })
      .catch((failure) => { if (active) setError(failure.message) })
      .finally(() => { if (active) setBusy(null) })
    return () => { active = false }
  }, [])

  function select(file) {
    setSelected(file)
    setResult(null)
  }

  async function pickImage() {
    if (Platform.OS === 'web') {
      webPicker.current?.click()
      return
    }
    setBusy('select')
    setError(null)
    try {
      const selection = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 1,
      })
      const image = pickerImage(selection)
      if (image) select(image)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(null)
    }
  }

  async function onBrowserFileChange(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setError(null)
    if (file.size > maxImageBytes) {
      setError(imageSizeError)
      return
    }
    setBusy('select')
    try {
      select(await readBrowserImage(file))
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(null)
    }
  }

  async function loadExample(id) {
    setBusy('select')
    setError(null)
    try {
      select(await getExample(id))
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(null)
    }
  }

  async function classify() {
    if (!selected) return
    setBusy('predict')
    setResult(null)
    setError(null)
    try {
      setResult(await predict(selected.image))
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView ref={scroll} contentContainerStyle={styles.scroll}>
        <View style={styles.page}>
          <View style={styles.brand}>
            <View style={styles.brandMark}><Text style={styles.brandSymbol}>♥</Text></View>
            <Text style={styles.brandName}>CardioIA</Text>
          </View>
          <View style={styles.hero}>
            <Text accessibilityRole="header" style={styles.title}>Classificador de ECG</Text>
            <Text style={styles.subtitle}>Envie a imagem de um batimento para ver a categoria prevista pela CNN.</Text>
          </View>

          <View style={styles.panel}>
            <Text accessibilityRole="header" style={styles.panelTitle}>Imagem do batimento</Text>
            <View style={styles.preview}>
              {selected ? (
                <>
                  <Image accessibilityLabel="Prévia do traçado de ECG" source={{ uri: selected.uri }} style={styles.image} resizeMode="contain" />
                  <Text numberOfLines={1} style={styles.filename}>{selected.name}</Text>
                </>
              ) : (
                <Text style={styles.muted}>Nenhuma imagem selecionada</Text>
              )}
            </View>
            <Button onPress={pickImage} disabled={Boolean(busy)}>Escolher imagem</Button>
            {Platform.OS === 'web' && (
              <input ref={webPicker} type="file" accept=".png,.jpg,.jpeg,.webp"
                hidden disabled={Boolean(busy)} onChange={onBrowserFileChange} />
            )}
            <Text style={styles.hint}>Um batimento com traçado escuro e fundo claro. PNG, JPEG ou WebP · até 5 MB.</Text>
            <View style={styles.sampleRow}>
              <Button onPress={() => loadExample('normal')} disabled={Boolean(busy)}>Exemplo normal</Button>
              <Button onPress={() => loadExample('anormal')} disabled={Boolean(busy)}>Exemplo anormal</Button>
            </View>
            <Button primary onPress={classify} disabled={!selected || Boolean(busy)}>
              {busy === 'predict' ? 'Classificando…' : 'Classificar imagem'}
            </Button>
            {busy && <ActivityIndicator color={teal} accessibilityLabel="Processando" />}
            {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          </View>

          {result && <Result result={result} onLayout={() => scroll.current?.scrollToEnd({ animated: true })} />}
          <Text style={styles.footer}>Protótipo acadêmico da FIAP. Uso didático, sem finalidade diagnóstica.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default function App() {
  return <SafeAreaProvider><Classifier /></SafeAreaProvider>
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#eff5f3' },
  scroll: { alignItems: 'center', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 26 },
  page: { width: '100%', maxWidth: 530, gap: 14 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 32, height: 32, borderRadius: 10, backgroundColor: teal, alignItems: 'center', justifyContent: 'center' },
  brandSymbol: { color: '#fff', fontSize: 18, lineHeight: 22 },
  brandName: { color: ink, fontSize: 17, fontWeight: '800' },
  hero: { gap: 5, paddingVertical: 3 },
  title: { color: ink, fontSize: 31, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: '#445c64', fontSize: 15, lineHeight: 21 },
  panel: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d9e5e0', borderRadius: 20, padding: 15, gap: 9 },
  panelTitle: { color: ink, fontSize: 17, fontWeight: '800' },
  label: { color: teal, fontSize: 14, fontWeight: '700' },
  preview: { minHeight: 90, borderWidth: 1, borderColor: '#d9e5e0', borderRadius: 12, backgroundColor: '#f6faf8', alignItems: 'center', justifyContent: 'center', padding: 7, gap: 3 },
  image: { width: 86, height: 86, borderRadius: 4, backgroundColor: '#fff' },
  filename: { color: '#445c64', fontSize: 12, maxWidth: '100%' },
  button: { minHeight: 44, paddingHorizontal: 9, paddingVertical: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#c5dbd3', borderRadius: 11 },
  primaryButton: { backgroundColor: teal, borderColor: teal },
  buttonText: { color: teal, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  primaryText: { color: '#fff' },
  pressed: { opacity: .75 },
  disabled: { opacity: .48 },
  sampleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  muted: { color: '#4c6068', fontSize: 13 },
  hint: { color: '#4c6068', fontSize: 12, textAlign: 'center' },
  error: { color: '#a12a25', fontSize: 14, lineHeight: 20 },
  resultTitle: { color: ink, fontWeight: '800', fontSize: 27 },
  score: { gap: 5, marginTop: 3 },
  scoreLabel: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 7, backgroundColor: '#e5eeeb', borderRadius: 7, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: teal, borderRadius: 7 },
  footer: { color: '#4c6068', fontSize: 12, lineHeight: 17, paddingHorizontal: 2 },
})
