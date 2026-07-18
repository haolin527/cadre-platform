import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Table, Tag, Spin, Button } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { api } from '../../api'
import { useOrgFilter } from '../../App'
import DrillModal from '../../components/DrillModal'
import AskModal from '../../components/AskModal'
import AlgoToggle from '../../components/AlgoToggle'

echarts.use([BarChart, LineChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent, CanvasRenderer])

const AlertCenter: React.FC = () => {
  const { filter } = useOrgFilter()
  const [stats, setStats] = useState<any>(null)
  const [alerts, setAlerts] = useState<any[]>([])
  const [drill, setDrill] = useState<{ open: boolean; title: string; data: any[] }>({ open: false, title: '', data: [] })
  const [askOpen, setAskOpen] = useState(false)
  const [askQ, setAskQ] = useState('')

  useEffect(() => {
    api.getDashboardStats().then(setStats)
    api.getAlerts().then(setAlerts)
  }, [])

  if (!stats) return <Spin size="large" style={{ display: 'block', margin: '200px auto' }} />

  const alertSummary = stats.alert_summary || {}
  const orgName = filter.orgs[0] || '全集团'

  const typeOpt = {
    tooltip: { trigger: 'axis' as const },
    xAxis: { type: 'category' as const, data: ['安全生产','合规风险','经营风险','舆情风险','廉洁风险'] },
    yAxis: { type: 'value' as const, name: '预警数' },
    series: [{
      type: 'bar' as const, data: [8, 5, 6, 2, 2],
      itemStyle: { color: '#002B5C', borderRadius: [4,4,0,0] },
      label: { show: true, position: 'top' as const },
    }],
  }

  const trendOpt = {
    tooltip: { trigger: 'axis' as const },
    legend: { bottom: 0, data: ['红','黄','绿'] },
    xAxis: { type: 'category' as const, data: (stats.recent_trends || []).map((t: any) => t.month) },
    yAxis: { type: 'value' as const },
    series: [
      { name: '红', type: 'line' as const, data: (stats.recent_trends || []).map((t: any) => t.red), itemStyle: { color: '#f5222d' }, smooth: true },
      { name: '黄', type: 'line' as const, data: (stats.recent_trends || []).map((t: any) => t.yellow), itemStyle: { color: '#faad14' }, smooth: true },
      { name: '绿', type: 'line' as const, data: (stats.recent_trends || []).map((t: any) => t.green), itemStyle: { color: '#52c41a' }, smooth: true },
    ],
  }

  const cols = [
    { title: '干部', dataIndex: 'cadre_name', width: 80 },
    { title: '类型', dataIndex: 'alert_type', width: 100, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '等级', dataIndex: 'alert_level', width: 80, render: (v: string) => <Tag color={v==='红'?'red':v==='黄'?'gold':'green'}>{v}色</Tag> },
    { title: '风险指数', dataIndex: 'risk_score', width: 90, render: (v: number) => <span style={{ fontWeight: 700, color: v >= 60 ? '#f5222d' : v >= 30 ? '#faad14' : '#52c41a' }}>{v}</span> },
    { title: '描述', dataIndex: 'description', ellipsis: true },
    { title: '时间', dataIndex: 'create_time', width: 100, render: (v: string) => v?.slice(0, 10) },
    { title: '状态', dataIndex: 'status', width: 80, render: (v: string) => <Tag color={v==='已销号'?'green':v==='核实中'?'blue':'orange'}>{v}</Tag> },
  ]

  return (
    <div>
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={6}><div className="metric-card"><div className="m-value red">{alertSummary.red || 0}</div><div className="m-label">🔴 红色预警</div><div className="m-change down">↓6.3%</div></div></Col>
        <Col span={6}><div className="metric-card"><div className="m-value" style={{ color: '#faad14' }}>{alertSummary.yellow || 0}</div><div className="m-label">🟡 黄色预警</div></div></Col>
        <Col span={6}><div className="metric-card"><div className="m-value green">{alertSummary.green || 0}</div><div className="m-label">🟢 绿色关注</div></div></Col>
        <Col span={6}><div className="metric-card"><div className="m-value">{alertSummary.total || 0}</div><div className="m-label">预警总数</div></div></Col>
      </Row>

      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={12}>
          <Card title="📊 各类型预警分布" extra={<Button size="small" type="text" icon={<QuestionCircleOutlined />} onClick={() => { setAskQ('预警类型分布'); setAskOpen(true) }}>提问</Button>}>
            <ReactEChartsCore echarts={echarts} option={typeOpt} style={{ height: 280 }} />
            <AlgoToggle>按预警类型统计数量，帮助识别主要风险领域。</AlgoToggle>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="📈 预警趋势变化" extra={<Button size="small" type="text" icon={<QuestionCircleOutlined />} onClick={() => { setAskQ('预警趋势变化'); setAskOpen(true) }}>提问</Button>}>
            <ReactEChartsCore echarts={echarts} option={trendOpt} style={{ height: 280 }} />
            <AlgoToggle>展示近6个月三色预警数量变化趋势。</AlgoToggle>
          </Card>
        </Col>
      </Row>

      <Card title="📋 预警明细列表">
        <Table dataSource={alerts} columns={cols} rowKey="id" size="small" pagination={{ pageSize: 8 }}
          onRow={(r) => ({
            onClick: () => setDrill({ open: true, title: `📌 ${r.cadre_name} · ${r.alert_type}`, data: [
              { label: '预警类型', value: r.alert_type },{ label: '等级', value: `${r.alert_level}色` },
              { label: '风险指数', value: r.risk_score },{ label: '描述', value: r.description },
              { label: '状态', value: r.status },{ label: '时间', value: r.create_time?.slice(0, 10) },
            ]}),
          })}
        />
      </Card>

      <div className="diagnosis-box">
        <div className="d-title">📌 风险诊断</div>
        <div className="d-body">
          <ul>
            <li><strong>安全生产</strong>类预警占比最高，需持续加强HSE管理和承包商监管。</li>
            <li><strong>合规风险</strong>主要集中在采购和合同审批环节，建议优化流程。</li>
            <li>红色预警中，{alerts.filter(a => a.alert_level==='红').length} 条待核实，建议优先处置。</li>
          </ul>
        </div>
      </div>

      <DrillModal {...drill} onClose={() => setDrill(p => ({ ...p, open: false }))} />
      <AskModal open={askOpen} defaultQuestion={askQ} onClose={() => setAskOpen(false)} />
    </div>
  )
}

export default AlertCenter
