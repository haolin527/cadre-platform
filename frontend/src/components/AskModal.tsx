import React, { useState } from 'react'
import { Modal, Input, Button, Space, Typography, Spin } from 'antd'
import { SendOutlined } from '@ant-design/icons'
import { api } from '../api'

const { Text, Paragraph } = Typography

interface Props {
  open: boolean
  defaultQuestion: string
  onClose: () => void
}

const AskModal: React.FC<Props> = ({ open, defaultQuestion, onClose }) => {
  const [q, setQ] = useState(defaultQuestion)
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)

  const ask = async () => {
    if (!q.trim() || loading) return
    setLoading(true)
    try {
      const resp = await api.ask(q)
      setAnswer(resp.answer_text || '暂无回答')
    } catch {
      setAnswer('提问失败，请重试')
    }
    setLoading(false)
  }

  return (
    <Modal
      open={open}
      title={<span style={{ color: '#002B5C', fontWeight: 700 }}>💬 智能问数</span>}
      onCancel={onClose}
      footer={null}
      width={520}
      className="ask-modal"
    >
      <Space.Compact style={{ width: '100%', marginBottom: 12 }}>
        <Input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="输入您的问题..."
          onPressEnter={ask}
          style={{ borderRadius: '20px 0 0 20px' }}
        />
        <Button type="primary" icon={<SendOutlined />} onClick={ask} loading={loading}
          style={{ borderRadius: '0 20px 20px 0' }}>
          提问
        </Button>
      </Space.Compact>
      {loading && <Spin tip="分析中..." style={{ display: 'block', textAlign: 'center' }} />}
      {answer && !loading && (
        <div style={{
          background: '#f1f7fe', padding: '10px 14px', borderRadius: 8,
          borderLeft: '4px solid #004B93', marginTop: 8,
        }}>
          <Text strong style={{ color: '#002B5C' }}>回答：</Text>
          <Paragraph style={{ marginBottom: 0, marginTop: 4, fontSize: 13 }}>{answer}</Paragraph>
        </div>
      )}
      <div style={{ marginTop: 12, fontSize: 11, color: '#8B93A0' }}>
        💡 可尝试：干部分布、效能排名、预警情况、专业结构等
      </div>
    </Modal>
  )
}

export default AskModal
