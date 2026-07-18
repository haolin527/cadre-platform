import React, { useState, useRef, useEffect } from 'react'
import { Input, Card, Tag, Space, Typography, Table, Divider, Spin, Row, Col, Button } from 'antd'
import { RobotOutlined, SendOutlined, UserOutlined, QuestionCircleOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart, PieChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { api } from '../../api'
import AlgoToggle from '../../components/AlgoToggle'

echarts.use([BarChart, PieChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent, CanvasRenderer])

const { TextArea } = Input
const { Text, Paragraph } = Typography

const SUGGESTED_QUESTIONS = [
  '油气和新能源子集团有多少干部？',
  '干部学历结构如何？',
  '各子集团干部分布情况？',
  '当前预警情况统计？',
  '哪些岗位有空缺？',
  '近三年考核优秀的干部有哪些？',
  '干部年龄结构分布？',
  '成长速率最快的干部有哪些？',
  '当前廉政风险最高的有哪些？',
]

interface Message {
  type: 'user' | 'bot'
  content: string
  data?: any
}

// 生成唯一会话 ID（页面刷新后重置）
const sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)

const Ask: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const msgEnd = useRef<HTMLDivElement>(null)

  useEffect(() => {
    msgEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendQuestion = async (question: string) => {
    if (!question.trim() || loading) return
    setInput('')
    setMessages(prev => [...prev, { type: 'user', content: question }])
    setLoading(true)

    try {
      const resp = await api.ask(question, sessionId)
      setMessages(prev => [...prev, { type: 'bot', content: resp.answer_text, data: resp }])
    } catch {
      setMessages(prev => [...prev, { type: 'bot', content: '抱歉，查询时出现错误，请重试。' }])
    }
    setLoading(false)
  }

  const renderChart = (data: any) => {
    if (!data.chart_data) return null
    const { categories, values, title, name, colors } = data.chart_data

    let option: any = {
      title: { text: title || '', left: 'center', textStyle: { fontSize: 13 } },
      tooltip: { trigger: 'axis' },
      grid: { top: 40, right: 20, bottom: 30, left: 50 },
    }

    if (data.chart_type === 'pie') {
      option = {
        ...option,
        tooltip: { trigger: 'item' },
        series: [{
          type: 'pie',
          radius: '60%',
          data: categories?.map((c: string, i: number) => ({ name: c, value: values?.[i] })),
          label: { formatter: '{b}: {c}' },
        }],
      }
    } else {
      option = {
        ...option,
        xAxis: { type: 'category', data: categories, axisLabel: { rotate: 30, fontSize: 11 } },
        yAxis: { type: 'value' },
        series: [{
          type: 'bar',
          name: name || '值',
          data: values?.map((v: number, i: number) => ({
            value: v,
            itemStyle: { color: colors?.[i] || '#1890ff' },
          })),
          label: { show: true, position: 'top', fontSize: 11 },
        }],
      }
    }

    return <ReactEChartsCore echarts={echarts} option={option} style={{ height: 280, marginTop: 8 }} />
  }

  const renderTable = (data: any) => {
    if (!data.table_data || data.table_data.length === 0) return null
    const keys = Object.keys(data.table_data[0])
    const columns = keys.map(k => ({
      title: k === 'name' ? '姓名' : k === 'dept' ? '部门' : k === 'rank' ? '职级' : k === 'avg_score' ? '均分' : k === 'position' ? '岗位' : k === 'vacancy' ? '空缺' : k === 'urgency' ? '紧迫度' : k === 'growth_rate' ? '成长速率' : k === 'work_years' ? '工作年限' : k === 'alert_type' ? '预警类型' : k === 'alert_level' ? '预警等级' : k === 'risk_score' ? '风险指数' : k === 'age' ? '年龄' : k,
      dataIndex: k,
      width: 100,
      render: (v: any) => {
        if (k === 'alert_level') return <Tag color={v==='红'?'red':v==='黄'?'gold':'green'}>{v}</Tag>
        if (k === 'avg_score' || k === 'risk_score') return <Text strong>{v}</Text>
        if (k === 'growth_rate') return <Tag color={v > 0.5 ? 'green' : v > 0.25 ? 'blue' : 'orange'}>{v}</Tag>
        return String(v)
      },
    }))

    return (
      <div style={{ marginTop: 8, maxHeight: 300, overflow: 'auto' }}>
        <Table
          dataSource={data.table_data}
          columns={columns}
          size="small"
          rowKey={(_r: any, i: any) => String(i ?? 0)}
          pagination={false}
        />
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* 对话历史 */}
      <div style={{
        background: '#fff', borderRadius: 8, padding: 16, marginBottom: 12,
        minHeight: 400, maxHeight: 'calc(100vh - 280px)', overflow: 'auto',
      }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', paddingTop: 80 }}>
            <RobotOutlined style={{ fontSize: 48, color: '#1890ff' }} />
            <div style={{ marginTop: 16, color: '#888', fontSize: 16 }}>
              您好！我是干部管理智能助手，可以帮您查询干部数据。
            </div>
            <div style={{ marginTop: 24 }}>
              <Text type="secondary">试试这些问题：</Text>
              <div style={{ marginTop: 12 }}>
                <Space wrap>
                  {SUGGESTED_QUESTIONS.map((q, i) => (
                    <Tag
                      key={i}
                      icon={<QuestionCircleOutlined />}
                      color="blue"
                      style={{ cursor: 'pointer', padding: '4px 12px', fontSize: 13 }}
                      onClick={() => sendQuestion(q)}
                    >
                      {q}
                    </Tag>
                  ))}
                </Space>
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} style={{ marginBottom: 16 }}>
              {/* User message */}
              {msg.type === 'user' && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                  <div style={{
                    maxWidth: '70%', background: '#1890ff', color: '#fff',
                    padding: '8px 16px', borderRadius: '12px 12px 0 12px',
                  }}>
                    <Space><UserOutlined />{msg.content}</Space>
                  </div>
                </div>
              )}

              {/* Bot message */}
              {msg.type === 'bot' && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{
                    maxWidth: '85%', background: '#f0f2f5',
                    padding: '12px 16px', borderRadius: '12px 12px 12px 0',
                  }}>
                    <div style={{ marginBottom: 4 }}>
                      <Tag color="purple" style={{ fontSize: 11 }}>
                        <RobotOutlined /> 智能助手
                      </Tag>
                    </div>
                    <Paragraph style={{ marginBottom: 8 }}>{msg.content}</Paragraph>

                    {msg.data?.chart_data && renderChart(msg.data)}
                    {msg.data?.table_data && renderTable(msg.data)}

                    {msg.data?.source && (
                      <div style={{ marginTop: 8 }}>
                        <Text type="secondary" style={{ fontSize: 11 }}>
                          数据来源：{msg.data.source}
                        </Text>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        {loading && (
          <div style={{ textAlign: 'center', padding: 12 }}>
            <Spin tip="正在分析中..." />
          </div>
        )}
        <div ref={msgEnd} />
      </div>

      {/* 输入框 */}
      <Card size="small">
        <Space.Compact style={{ width: '100%' }}>
          <TextArea
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="输入您的问题，例如：全市共有多少在职干部？"
            autoSize={{ minRows: 1, maxRows: 4 }}
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault()
                sendQuestion(input)
              }
            }}
            disabled={loading}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={() => sendQuestion(input)}
            loading={loading}
            style={{ height: 'auto' }}
          >
            发送
          </Button>
        </Space.Compact>
        <div style={{ marginTop: 4, textAlign: 'right' }}>
          <Text type="secondary" style={{ fontSize: 11 }}>Shift+Enter 换行，Enter 发送</Text>
        </div>
      </Card>

      {/* 五因素归因分析 */}
      <Card title="🔍 五因素归因分析" size="small" style={{ marginTop: 12 }}>
        <Row gutter={[12, 12]}>
          <Col span={8}><div style={{ background: '#f0f6ff', padding: 10, borderRadius: 8, textAlign: 'center' }}>
            <Tag color="blue" style={{ marginBottom: 4 }}>政策因素</Tag>
            <div style={{ fontSize: 12, color: '#4e5969' }}>轮岗制度调整影响干部流动</div>
          </div></Col>
          <Col span={8}><div style={{ background: '#fdf6e3', padding: 10, borderRadius: 8, textAlign: 'center' }}>
            <Tag color="gold" style={{ marginBottom: 4 }}>管理因素</Tag>
            <div style={{ fontSize: 12, color: '#4e5969' }}>绩效激励导向变化</div>
          </div></Col>
          <Col span={8}><div style={{ background: '#e8f5ee', padding: 10, borderRadius: 8, textAlign: 'center' }}>
            <Tag color="green" style={{ marginBottom: 4 }}>队伍因素</Tag>
            <div style={{ fontSize: 12, color: '#4e5969' }}>年轻干部选拔加速</div>
          </div></Col>
          <Col span={8}><div style={{ background: '#fde8e8', padding: 10, borderRadius: 8, textAlign: 'center' }}>
            <Tag color="red" style={{ marginBottom: 4 }}>外部因素</Tag>
            <div style={{ fontSize: 12, color: '#4e5969' }}>行业人才竞争加剧</div>
          </div></Col>
          <Col span={8}><div style={{ background: '#f8faff', padding: 10, borderRadius: 8, textAlign: 'center' }}>
            <Tag style={{ marginBottom: 4 }}>经济因素</Tag>
            <div style={{ fontSize: 12, color: '#4e5969' }}>能源价格波动影响</div>
          </div></Col>
        </Row>
        <AlgoToggle>五因素模型从政策、经济、管理、队伍、外部五个维度自动归因，辅助定位问题根源。</AlgoToggle>
      </Card>

      <div className="diagnosis-box">
        <div className="d-title">📌 诊断与总结</div>
        <div className="d-body">
          <ul>
            <li><strong>交互体验</strong>：自然语言问答流畅，自动生成图表和归因分析，降低数据使用门槛。</li>
            <li><strong>归因能力</strong>：五因素模型可辅助定位问题根源，如队伍结构变化是近期干部流动加快的主因。</li>
            <li><strong>扩展建议</strong>：可接入更多数据源（如HSE、党建），丰富问答场景和分析维度。</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Ask
