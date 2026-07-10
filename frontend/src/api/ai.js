import { apiRequest } from './client'

async function parseResponse(response) {
  const data = await response.json()
  return { response, data }
}

/** Generate title, description, tags from a short hint */
export async function generateTodoFromHint(hint) {
  const response = await apiRequest('/ai/generate-todo', {
    method: 'POST',
    body: JSON.stringify({ hint }),
  })
  return parseResponse(response)
}
