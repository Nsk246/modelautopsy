import axios from 'axios'

const api = axios.create({ baseURL: '' })

export async function getScenarios() {
  const { data } = await api.get('/api/demo/scenarios')
  return data
}

export async function runDemo(scenarioId) {
  const { data } = await api.post(`/api/demo/run/${scenarioId}`)
  return data
}

export async function diagnoseFiles(trainingFile, productionFile) {
  const form = new FormData()
  form.append('training_file', trainingFile)
  form.append('production_file', productionFile)
  const { data } = await api.post('/api/diagnose/', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}
