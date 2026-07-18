import React, { useEffect, useState, useRef } from 'react'
import { Spin } from 'antd'
import { api } from '../api'

interface Props {
  context: string
  fallback?: React.ReactNode
}

const DiagnosisBox: React.FC<Props> = ({ context, fallback }) => {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const lastContext = useRef('')

  useEffect(() => {
    if (!context || context === lastContext.current) return
    lastContext.current = context
    setText('')
    setLoading(true)
    api.ask(`基于以下数据，给出3条简洁的诊断总结（每条一句话，以- 开头）：${context}`)
      .then(resp => {
        setText(resp?.answer_text || '')
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })
  }, [context])

  const lines = text ? text.split('\n').filter((l: string) => l.trim() && l.startsWith('-')) : []

  return (
    <div className="diagnosis-box">
      <div className="d-title">📌 诊断与总结 {loading && <Spin size="small" style={{ marginLeft: 8 }} />}</div>
      <div className="d-body">
        {lines.length > 0 ? (
          <ul>{lines.map((line: string, i: number) => <li key={i}>{line.replace(/^-\s*/, '')}</li>)}</ul>
        ) : !loading && fallback ? (
          fallback
        ) : (
          !loading && <span style={{ color: '#8B93A0' }}>智能分析中...</span>
        )}
      </div>
    </div>
  )
}

export default DiagnosisBox
