/** API 调用封装 */
const BASE = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`API Error: ${res.status}`)
  return res.json()
}

export const api = {
  // 干部
  getCadres: (params?: Record<string, any>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return request<any[]>(`/cadres${qs}`)
  },
  getCadre: (id: number) => request<any>(`/cadres/${id}`),
  getProfile: (id: number) => request<any>(`/cadres/${id}/profile`),
  getTimeline: (id: number) => request<any[]>(`/cadres/${id}/timeline`),

  // 搜索
  search: (params: Record<string, any>) => {
    const qs = '?' + new URLSearchParams(params).toString()
    return request<any>(`/search${qs}`)
  },
  suggest: (keyword: string) => request<string[]>(`/search/suggest?keyword=${keyword}`),
  hotSearches: () => request<any[]>(`/search/hot`),

  // 比对
  compare: (cadreIds: number[]) =>
    request<any>('/compare', {
      method: 'POST',
      body: JSON.stringify({ cadre_ids: cadreIds }),
    }),

  // 匹配
  getPositions: () => request<any[]>('/match/positions'),
  match: (data: any) =>
    request<any>('/match', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // 驾驶舱
  getDashboardStats: (params?: Record<string, any>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return request<any>(`/dashboard/stats${qs}`)
  },
  getAlerts: () => request<any[]>('/dashboard/alerts'),

  // 智能问数
  ask: (question: string, sessionId: string = 'default') =>
    request<any>('/ask', {
      method: 'POST',
      body: JSON.stringify({ question, session_id: sessionId }),
    }),
  // 智能诊断
  diagnosis: (context: string) => api.ask(`基于以下数据，给出3条简洁的诊断总结（每条一句话，用换行分隔，以- 开头）：${context}`),
}
