import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Row, Col, Card, Button, Tag, Table, Empty, Spin, Progress, Descriptions, Divider } from 'antd'
import { IdcardOutlined, FireOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import RadarChart from '../../components/RadarChart'
import { api } from '../../api'
import AskModal from '../../components/AskModal'
import AlgoToggle from '../../components/AlgoToggle'

echarts.use([BarChart, TitleComponent, TooltipComponent, GridComponent, CanvasRenderer])

const Match: React.FC = () => {
  const navigate = useNavigate()
  const [positions, setPositions] = useState<any[]>([])
  const [selectedPos, setSelectedPos] = useState<number | null>(null)
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [askOpen, setAskOpen] = useState(false)
  const [askQ, setAskQ] = useState('')

  useEffect(() => { api.getPositions().then(setPositions) }, [])

  const doMatch = async (posId: number) => {
    setSelectedPos(posId)
    setLoading(true)
    const data = await api.match({ position_id: posId })
    setResult(data)
    setLoading(false)
  }

  const curPos = positions.find(p => p.id === selectedPos)
  const items = result?.results || []

  // Sort positions: urgency high first, then by vacancy desc
  const sortedPositions = [...positions].sort((a, b) => {
    const urgencyOrder = { '高': 0, '中': 1, '低': 2 }
    const ua = urgencyOrder[a.urgency as keyof typeof urgencyOrder] ?? 3
    const ub = urgencyOrder[b.urgency as keyof typeof urgencyOrder] ?? 3
    if (ua !== ub) return ua - ub
    return ((b.quota || 0) - (b.filled_count || 0)) - ((a.quota || 0) - (a.filled_count || 0))
  })

  // Rank chart
  const rankOpt = items.length > 0 ? {
    tooltip: { trigger: 'axis' as const },
    grid: { left: 70, right: 40, top: 5, bottom: 10 },
    xAxis: { type: 'value' as const, max: 100, name: '匹配度' },
    yAxis: { type: 'category' as const, data: items.slice(0, 8).map((i: any) => i.cadre?.name).reverse(), axisLabel: { fontSize: 10 } },
    series: [{
      type: 'bar' as const, barWidth: 14,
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
      {/* Position Cards - vacancy/urgency focused */}
      {!selectedPos && (
        <Card title="📋 岗位空缺一览 · 点击岗位开始匹配" style={{ marginBottom: 12 }}>
          <Row gutter={[ 12, 12 ]}>
            {sortedPositions.map(p => {
              const vacancy = (p.quota || 0) - (p.filled_count || 0)
              return (
                <Col span={8} key={p.id}>
                  <Card hoverable size="small" style={{
                    borderLeft: p.urgency === '高' ? '3px solid #B23A48' : p.urgency === '中' ? '3px solid #f39c12' : '3px solid #27ae60',
                    background: vacancy > 0 ? '#fff' : '#fafafa',
                  }} onClick={() => doMatch(p.id)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14, color: '#002B5C', marginBottom: 4 }}>
                          {p.position_name}
                        </div>
                        <div style={{ fontSize: 12, color: '#8B93A0' }}>{p.department}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        {p.urgency === '高' && <Tag color="red">紧急</Tag>}
                        {p.is_key_position && <Tag color="blue">关键岗</Tag>}
                      </div>
                    </div>
                    <Divider style={{ margin: '8px 0' }} />
                    <Row justify="space-between">
                      <Col>
                        <span style={{ fontSize: 12, color: '#8B93A0' }}>编制 {p.quota} / 已配 {p.filled_count}</span>
                      </Col>
                      <Col>
                        {vacancy > 0
                          ? <span style={{ fontSize: 13, fontWeight: 700, color: '#B23A48' }}>缺 {vacancy} 人</span>
                          : <span style={{ fontSize: 12, color: '#27ae60' }}>已满编</span>}
                      </Col>
                    </Row>
                  </Card>
                </Col>
              )
            })}
          </Row>
        </Card>
      )}

      {/* Selected position + results */}
      {selectedPos && (
        <>
          {/* Position info bar */}
          <Card size="small" style={{ marginBottom: 12 }}>
            <Row gutter={12} align="middle">
              <Col>
                <Tag color={curPos?.urgency === '高' ? 'red' : curPos?.urgency === '中' ? 'gold' : 'green'}>
                  {curPos?.urgency === '高' ? '🔥 紧急' : curPos?.urgency === '中' ? '⚠️ 一般' : '✅ 正常'}
                </Tag>
              </Col>
              <Col style={{ fontWeight: 600, fontSize: 15 }}>{curPos?.position_name}</Col>
              <Col style={{ color: '#8B93A0' }}>{curPos?.department} · 编制 {curPos?.quota} 已配 {curPos?.filled_count} · 缺 {(curPos?.quota||0)-(curPos?.filled_count||0)}人</Col>
              <Col flex="auto" style={{ textAlign: 'right' }}>
                <Button onClick={() => { setSelectedPos(null); setResult(null) }}>← 返回岗位列表</Button>
                <Button type="primary" icon={<IdcardOutlined />} onClick={() => doMatch(selectedPos)} loading={loading} style={{ marginLeft: 8 }}>重新匹配</Button>
              </Col>
            </Row>
          </Card>

          {/* Results: 3-column layout with consistent heights */}
          <Row gutter={12} style={{ marginBottom: 12 }}>
            <Col span={8}>
              <Card title="🎯 岗位需求" size="small" style={{ height: 380 }}>
                {curPos && (
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="岗位">{curPos.position_name}</Descriptions.Item>
                    <Descriptions.Item label="部门">{curPos.department}</Descriptions.Item>
                    <Descriptions.Item label="编制/已配">{curPos.quota} / {curPos.filled_count}</Descriptions.Item>
                    <Descriptions.Item label="紧迫度"><Tag color={curPos.urgency==='高'?'red':curPos.urgency==='中'?'orange':'green'}>{curPos.urgency}</Tag></Descriptions.Item>
                    <Descriptions.Item label="关键岗位">{curPos.is_key_position ? <Tag color="red">是</Tag> : <Tag>否</Tag>}</Descriptions.Item>
                  </Descriptions>
                )}
                <Divider style={{ margin: '8px 0' }} />
                <div style={{ fontSize: 12, color: '#8B93A0' }}>💡 按岗位需求自动匹配干部库中最佳候选人</div>
              </Card>
            </Col>
            <Col span={8}>
              <Card title="📈 候选人匹配度排名" size="small" style={{ height: 380 }}>
                {rankOpt ? <ReactEChartsCore echarts={echarts} option={rankOpt} style={{ height: 320 }} />
                  : <Empty description="点击匹配查看结果" />}
                <AlgoToggle>匹配度=Σ(维度得分×岗位权重)，经一票否决+归一化+动态权重校准。</AlgoToggle>
              </Card>
            </Col>
            <Col span={8}>
              <Card title="🧩 人岗匹配雷达" size="small" style={{ height: 380 }}>
                {items.length >= 1 ? (
                  <>
                    <RadarChart data={Object.entries(items[0]?.dimension_scores || {}).map(([k, v]: [string, any]) => ({ name: k, value: v }))} />
                    <div style={{ marginTop: 8, padding: 8, background: '#f6ffed', borderRadius: 6, fontSize: 12 }}>
                      <strong style={{ color: '#3A7D5C' }}>推荐：</strong>{items[0]?.recommendation}
                    </div>
                  </>
                ) : <Empty description="暂无匹配数据" />}
              </Card>
            </Col>
          </Row>

          {/* Match Detail Table */}
          <Card title="📋 匹配维度明细" size="small" style={{ marginBottom: 12 }}>
            <Table dataSource={items.slice(0, 10).map((item: any) => {
              const row: any = { key: item.cadre?.id, name: item.cadre?.name, total: item.total_score, level: item.match_level }
              Object.entries(item.dimension_scores || {}).forEach(([k, v]: [string, any]) => { row[k] = v })
              return row
            })} columns={[
              { title: '#', render: (_: any, __: any, idx: number) => idx + 1, width: 35 },
              { title: '姓名', dataIndex: 'name', width: 70 },
              { title: '总分', dataIndex: 'total', width: 60, render: (v: number) => <strong>{v}</strong> },
              ...Object.keys(items[0]?.dimension_scores || {}).map(k => ({
                title: k, dataIndex: k, width: 75,
                render: (v: number) => <Tag color={v >= 90 ? 'green' : v >= 80 ? 'blue' : v >= 70 ? 'orange' : 'red'}>{v}</Tag>,
              })),
              { title: '等级', dataIndex: 'level', width: 85, render: (v: string) => <Tag color={v==='高度适配'?'green':v==='基本适配'?'blue':'default'}>{v}</Tag> },
            ]} size="small" pagination={false} />
          </Card>

          {/* Succession */}
          <Card title="📋 继任梯队成熟度" size="small">
            <Row gutter={16} style={{ textAlign: 'center' }}>
              <Col span={8}><Tag color="green" style={{ fontSize: 13, padding: '4px 16px' }}>Ready Now</Tag><div style={{ fontSize: 22, fontWeight: 700, color: '#3A7D5C', marginTop: 8 }}>3人</div><div style={{ fontSize: 11, color: '#8B93A0' }}>可随时接任</div></Col>
              <Col span={8}><Tag color="gold" style={{ fontSize: 13, padding: '4px 16px' }}>1-Year Ready</Tag><div style={{ fontSize: 22, fontWeight: 700, color: '#C9A227', marginTop: 8 }}>5人</div><div style={{ fontSize: 11, color: '#8B93A0' }}>需针对性培养</div></Col>
              <Col span={8}><Tag style={{ fontSize: 13, padding: '4px 16px' }}>2-3 Year Ready</Tag><div style={{ fontSize: 22, fontWeight: 700, marginTop: 8 }}>7人</div><div style={{ fontSize: 11, color: '#8B93A0' }}>纳入后备库</div></Col>
            </Row>
            <Divider />
            <div style={{ textAlign: 'center' }}><Progress type="circle" percent={78} strokeColor="#1a4d8c" /> <span style={{ marginLeft: 16, fontSize: 13, color: '#8B93A0' }}>梯队覆盖率</span></div>
            <AlgoToggle>继任者按成熟度分 Ready Now / 1-Year Ready / 2-3 Year Ready 三级。</AlgoToggle>
          </Card>
        </>
      )}
    </div>
  )
}

export default Match
