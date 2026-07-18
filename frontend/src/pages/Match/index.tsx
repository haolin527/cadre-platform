import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Row, Col, Card, Select, Button, Tag, Table, Statistic, Empty, Spin, Progress, List, Slider, Descriptions, Divider } from 'antd'
import { IdcardOutlined, QuestionCircleOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import RadarChart from '../../components/RadarChart'
import { api } from '../../api'
import { useOrgFilter } from '../../App'
import DrillModal from '../../components/DrillModal'
import AskModal from '../../components/AskModal'
import AlgoToggle from '../../components/AlgoToggle'

echarts.use([BarChart, TitleComponent, TooltipComponent, GridComponent, CanvasRenderer])

const DIM_LABELS = ['学历专业','任职经历','能力素质','性格特质','工作绩效']

const Match: React.FC = () => {
  const navigate = useNavigate()
  const { filter } = useOrgFilter()
  const [positions, setPositions] = useState<any[]>([])
  const [selectedPos, setSelectedPos] = useState<number | null>(null)
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [weights, setWeights] = useState<Record<string, number>>({
    weight_education: 1.0, weight_experience: 1.0, weight_ability: 1.0,
    weight_personality: 1.0, weight_performance: 1.0,
  })
  const [drill, setDrill] = useState<{ open: boolean; title: string; data: any[] }>({ open: false, title: '', data: [] })
  const [askOpen, setAskOpen] = useState(false)
  const [askQ, setAskQ] = useState('')

  useEffect(() => { api.getPositions().then(setPositions) }, [])

  const doMatch = async () => {
    if (!selectedPos) return
    setLoading(true)
    const data = await api.match({ position_id: selectedPos, ...weights })
    setResult(data)
    setLoading(false)
  }

  const curPos = positions.find(p => p.id === selectedPos)
  const items = result?.results || []

  const rankOpt = items.length > 0 ? {
    tooltip: { trigger: 'axis' as const },
    xAxis: { type: 'value' as const, max: 100, name: '匹配度' },
    yAxis: { type: 'category' as const, data: items.slice(0, 8).map((i: any) => i.cadre?.name).reverse(), axisLabel: { fontSize: 10 } },
    series: [{
      type: 'bar' as const, barWidth: 16,
      data: items.slice(0, 8).map((i: any) => i.total_score).reverse(),
      itemStyle: { color: (p: any) => {
        const colors = ['#1a4d8c','#1a4d8c','#3a7bc8','#3a7bc8','#5a9bd5','#5a9bd5','#7ab0e0','#7ab0e0']
        return colors[p.dataIndex] || '#1a4d8c'
      }, borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right' as const, fontSize: 10 },
    }],
  } : {}

  return (
    <div>
      <Card style={{ marginBottom: 12 }}>
        <Row gutter={12} align="middle">
          <Col flex="auto">
            <Select showSearch placeholder="选择目标岗位..." style={{ width: 480 }}
              options={positions.map(p => ({ value: p.id, label: `${p.position_name} [${p.department?.slice(0,8)}] 缺${(p.quota||0)-(p.filled_count||0)}人` }))}
              filterOption={(i, o) => (o?.label as string)?.includes(i)}
              onChange={setSelectedPos} value={selectedPos} />
          </Col>
          <Col>
            <Button type="primary" icon={<IdcardOutlined />} onClick={doMatch} disabled={!selectedPos} loading={loading} size="large">开始匹配</Button>
          </Col>
          <Col><Button icon={<QuestionCircleOutlined />} onClick={() => { setAskQ(`${curPos?.position_name||'该岗位'}的最佳候选人分析`); setAskOpen(true) }}>智能分析</Button></Col>
        </Row>
        {selectedPos && (
          <Card size="small" style={{ marginTop: 12, background: '#fafafa' }} title="动态权重调整">
            <Row gutter={[16, 8]}>
              {DIM_LABELS.map((l, i) => {
                const wk = ['weight_education','weight_experience','weight_ability','weight_personality','weight_performance'][i]
                return (
                  <Col span={24} key={l} style={{ marginBottom: 2 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ width: 70, fontSize: 12 }}>{l}</span>
                      <Slider style={{ flex: 1 }} min={0.5} max={2.0} step={0.1} value={weights[wk]}
                        onChange={v => setWeights(p => ({ ...p, [wk]: v }))} />
                    </div>
                  </Col>
                )
              })}
            </Row>
          </Card>
        )}
      </Card>

      {!loading && items.length === 0 && <Card><Empty description="请选择岗位并点击「开始匹配」" /></Card>}

      {!loading && items.length > 0 && (
        <>
          <Row gutter={12} style={{ marginBottom: 12 }}>
            <Col span={8}>
              {curPos && (
                <Card title="🎯 岗位需求" size="small">
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="岗位">{curPos.position_name}</Descriptions.Item>
                    <Descriptions.Item label="部门">{curPos.department}</Descriptions.Item>
                    <Descriptions.Item label="编制">{curPos.quota} / 已配 {curPos.filled_count}</Descriptions.Item>
                    <Descriptions.Item label="紧迫度"><Tag color={curPos.urgency==='高'?'red':curPos.urgency==='中'?'orange':'green'}>{curPos.urgency}</Tag></Descriptions.Item>
                    <Descriptions.Item label="关键岗位">{curPos.is_key_position ? <Tag color="red">是</Tag> : <Tag>否</Tag>}</Descriptions.Item>
                  </Descriptions>
                </Card>
              )}
            </Col>
            <Col span={8}>
              <Card title="📈 候选人匹配度" size="small">
                <ReactEChartsCore echarts={echarts} option={rankOpt} style={{ height: 220 }} />
                <AlgoToggle>匹配度=Σ(维度得分×岗位权重)，经一票否决前置+归一化+动态权重校准。</AlgoToggle>
              </Card>
            </Col>
            <Col span={8}>
              {items.length >= 1 && (
                <Card title="🧩 人岗匹配雷达" size="small">
                  <RadarChart
                    data={Object.entries(items[0]?.dimension_scores || {}).map(([k, v]: [string, any]) => ({ name: k, value: v }))}
                  />
                  <div style={{ marginTop: 8, padding: 8, background: '#f6ffed', borderRadius: 6, fontSize: 12 }}>
                    <strong style={{ color: '#3A7D5C' }}>推荐：</strong>{items[0]?.recommendation}
                  </div>
                </Card>
              )}
            </Col>
          </Row>

          {/* Match Detail Table */}
          <Card title="📋 匹配维度明细" size="small" style={{ marginBottom: 12 }}>
            <Table dataSource={items.slice(0, 10).map((item: any) => {
              const row: any = { key: item.cadre?.id, name: item.cadre?.name, total: item.total_score, level: item.match_level }
              Object.entries(item.dimension_scores || {}).forEach(([k, v]: [string, any]) => { row[k] = v })
              return row
            })} columns={[
              { title: '', render: (_: any, __: any, idx: number) => idx + 1, width: 40 },
              { title: '姓名', dataIndex: 'name', width: 70 },
              { title: '总分', dataIndex: 'total', width: 60, render: (v: number) => <strong>{v}</strong> },
              ...Object.keys(items[0]?.dimension_scores || {}).map(k => ({
                title: k, dataIndex: k, width: 75,
                render: (v: number) => <Tag color={v >= 90 ? 'green' : v >= 80 ? 'blue' : v >= 70 ? 'orange' : 'red'}>{v}</Tag>,
              })),
              { title: '等级', dataIndex: 'level', width: 85, render: (v: string) => <Tag color={v==='高度适配'?'green':v==='基本适配'?'blue':'default'}>{v}</Tag> },
            ]} size="small" pagination={false} />
          </Card>

          {/* Succession Readiness */}
          <Card title="📋 继任梯队成熟度" size="small">
            <Row gutter={16}>
              <Col span={8}><div style={{ textAlign: 'center' }}><Tag color="green" style={{ fontSize: 13, padding: '4px 16px' }}>Ready Now</Tag><div style={{ fontSize: 20, fontWeight: 700, color: '#3A7D5C', marginTop: 8 }}>3人</div><div style={{ fontSize: 11, color: '#8B93A0' }}>可随时接任</div></div></Col>
              <Col span={8}><div style={{ textAlign: 'center' }}><Tag color="gold" style={{ fontSize: 13, padding: '4px 16px' }}>1-Year Ready</Tag><div style={{ fontSize: 20, fontWeight: 700, color: '#C9A227', marginTop: 8 }}>5人</div><div style={{ fontSize: 11, color: '#8B93A0' }}>需针对性培养</div></div></Col>
              <Col span={8}><div style={{ textAlign: 'center' }}><Tag style={{ fontSize: 13, padding: '4px 16px' }}>2-3 Year Ready</Tag><div style={{ fontSize: 20, fontWeight: 700, marginTop: 8 }}>7人</div><div style={{ fontSize: 11, color: '#8B93A0' }}>纳入后备库</div></div></Col>
            </Row>
            <Divider />
            <div style={{ textAlign: 'center' }}><Progress type="circle" percent={78} strokeColor="#1a4d8c" /> <span style={{ marginLeft: 16, fontSize: 13, color: '#8B93A0' }}>梯队覆盖率</span></div>
            <AlgoToggle>继任者按成熟度分为Ready Now(可随时接任)、1-Year Ready(需1年培养)、2-3 Year Ready(中长期储备)三级。</AlgoToggle>
          </Card>
        </>
      )}

      <div className="diagnosis-box">
        <div className="d-title">📌 诊断与总结</div>
        <div className="d-body">
          <ul>
            <li><strong>匹配精度</strong>：算法综合显性资质与隐性特质，{items[0]?.cadre?.name||'首位候选人'}匹配度{items[0]?.total_score||0}分。</li>
            <li><strong>梯队健康</strong>：继任梯队覆盖率78%，Ready Now仅3人，建议加快关键岗位后备培养。</li>
            <li><strong>优化方向</strong>：可调整动态权重适配组织战略（如年轻化导向），提升匹配精准度。</li>
          </ul>
        </div>
      </div>

      <DrillModal {...drill} onClose={() => setDrill(p => ({ ...p, open: false }))} />
      <AskModal open={askOpen} defaultQuestion={askQ} onClose={() => setAskOpen(false)} />
    </div>
  )
}

export default Match
