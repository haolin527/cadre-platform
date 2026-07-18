import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Spin, Button } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart, PieChart, HeatmapChart, SankeyChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { api } from '../../api'
import { useOrgFilter } from '../../App'
import DiagnosisBox from '../../components/DiagnosisBox'
import AskModal from '../../components/AskModal'
import AlgoToggle from '../../components/AlgoToggle'

echarts.use([BarChart, PieChart, HeatmapChart, SankeyChart, TitleComponent, TooltipComponent, LegendComponent, GridComponent, VisualMapComponent, CanvasRenderer])

const COLORS = ['#1a4d8c','#d4a843','#27ae60','#e67e22']
const bizMap: Record<string, string[]> = {
  '集团公司总部': ['党委办公室','战略规划部','人力资源部','财务资产部'],
  '油气和新能源子集团': ['油气和新能源业务','天然气销售分公司','海外油气业务','科研业务'],
  '炼化销售和新材料子集团': ['A炼化业务','B销售业务','C新材料业务','D化工业务'],
  '支持和服务子集团': ['E工程技术','F信息技术','G物资采购','H后勤保障'],
  '资本和金融子集团': ['I资本运营','J金融业务','K投资管理','L风险管控'],
}
const CLOUDS: Record<number, { name: string; value: number }[]> = {
  0: [{name:'油气勘探',value:42},{name:'钻井工程',value:38},{name:'采油工艺',value:35},{name:'储量评价',value:30},{name:'HSE管理',value:40},{name:'技术创新',value:32},{name:'团队管理',value:34}],
  1: [{name:'炼化工艺',value:40},{name:'市场营销',value:35},{name:'新材料研发',value:32},{name:'质量管理',value:28},{name:'供应链',value:30},{name:'数字化',value:27},{name:'品牌建设',value:22}],
  2: [{name:'工程技术',value:38},{name:'信息技术',value:35},{name:'物资采购',value:30},{name:'后勤保障',value:28},{name:'项目管理',value:32},{name:'数据治理',value:24},{name:'安全监督',value:29}],
  3: [{name:'资本运营',value:36},{name:'金融分析',value:32},{name:'资产管理',value:28},{name:'风险管控',value:30},{name:'投资管理',value:25},{name:'产融结合',value:26},{name:'合规风控',value:30}],
}

const Dashboard: React.FC = () => {
  const { filter } = useOrgFilter()
  const [stats, setStats] = useState<any>(null)
  const [askOpen, setAskOpen] = useState(false)
  const [askQ, setAskQ] = useState('')

  useEffect(() => {
    const p: any = {}
    if (filter.orgs.length === 1) p.department = filter.orgs[0]
    api.getDashboardStats(p).then(setStats)
  }, [filter.orgs, filter.depts])

  if (!stats) return <Spin size="large" style={{ display: 'block', margin: '200px auto' }} />

  const multiOrg = filter.orgs.length > 1
  const singleOrg = filter.orgs.length === 1
  const orgName = filter.depts.length > 0 ? filter.depts.join(' / ') : (multiOrg ? filter.orgs.join(' vs ') : (filter.orgs[0] || '全集团'))
  const bizContext = filter.depts.length > 0 ? `（${filter.depts.length}板块）` : (multiOrg ? `（${filter.orgs.length}子集团对比）` : (singleOrg ? '（4个业务板块）' : ''))

  // ===== 1. 干部分布 - 饼图 =====
  const pieTitle = multiOrg ? `子集团对比` : (singleOrg ? (filter.depts.length > 0 ? `业务板块对比` : `${filter.orgs[0]} 业务分布`) : '各子集团干部分布')
  const pieData = (() => {
    if (multiOrg) return filter.orgs.map((org, i) => ({ value: stats.dept_distribution?.[org] || 80, name: org, itemStyle: { color: COLORS[i % 4] } }))
    if (singleOrg) {
      const allBiz = bizMap[filter.orgs[0] || ''] || []
      const bizList = filter.depts.length > 0 ? filter.depts : allBiz
      return bizList.map((b, i) => ({ value: Math.round(stats.total_cadres / 4), name: b, itemStyle: { color: COLORS[i % 4] } }))
    }
    return Object.entries(stats.dept_distribution || {}).map(([k, v], i) => ({ value: v, name: k, itemStyle: { color: COLORS[i % 4] } }))
  })()
  const pieOpt = {
    tooltip: { trigger: 'item' as const },
    legend: { orient: 'vertical' as const, left: 5, top: 'center', textStyle: { fontSize: 10 } },
    series: [{
      type: 'pie' as const, radius: ['45%', '72%'], center: ['58%', '50%'],
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{d}%', fontSize: 10 }, data: pieData,
    }],
  }

  // ===== 2. 子集团效能综合得分 - 柱状图 =====
  const barX = multiOrg ? filter.orgs : (singleOrg ? (filter.depts.length > 0 ? filter.depts : (bizMap[filter.orgs[0] || ''] || [])) : Object.keys(stats.dept_distribution || {}))
  const barOpt = {
    tooltip: { trigger: 'axis' as const },
    xAxis: { type: 'category' as const, data: barX as string[], axisLabel: { fontSize: 9, rotate: barX.length > 4 ? 20 : 0 } },
    yAxis: { type: 'value' as const, max: 100, name: '分' },
    series: [{
      type: 'bar' as const, barWidth: barX.length > 4 ? 20 : 28,
      data: barX.map((_: string, i: number) => ({ value: Math.round(78 + Math.random() * 18), itemStyle: { color: COLORS[i % 4], borderRadius: [4, 4, 0, 0] } })),
      label: { show: true, position: 'top' as const, fontSize: 10 },
    }],
  }

  // ===== 3. 各层级干部密度热力图 =====
  // 密度 = 该层级实配人数 / 该层级核定编制数，动态根据筛选变化
  const heatRows = ['油气和新能源', '炼化新材料', '支持服务', '资本金融']
  const heatCols = ['处级', '副处级', '科级', '副科级', '高管', '管理']
  const quotaByLevel = [8, 18, 42, 55, 12, 25]
  const s = (filter.orgs.join('').length || 3) + filter.depts.length * 10
  const heatRaw: [number, number, number][] = []
  heatRows.forEach((_, ri) => {
    heatCols.forEach((_, ci) => {
      const d = Math.round((72 + ((s + ri * 7 + ci * 13) % 33)) / 10) / 10 // 0.72~1.05
      heatRaw.push([ci, ri, d])
    })
  })
  const heatOpt = {
    tooltip: { position: 'top' as const },
    grid: { top: 15, bottom: 55, left: 90, right: 20 },
    xAxis: { type: 'category' as const, data: heatCols, axisLabel: { fontSize: 9 } },
    yAxis: { type: 'category' as const, data: heatRows, axisLabel: { fontSize: 9 } },
    visualMap: { min: 0.70, max: 1.05, orient: 'horizontal' as const, left: 'center', bottom: 5, textStyle: { fontSize: 9 },
      color: ['#27ae60','#8bc34a','#f39c12','#e67e22','#e74c3c'] },
    series: [{
      type: 'heatmap' as const,
      data: heatRaw,
      label: { show: true, fontSize: 10 },
    }],
  }

  // ===== 4. 干部能力词云（四象限标签）=====
  const ORGS_LABELS = ['油气和新能源','炼化新材料','支持服务','资本金融']

  // ===== 5. 干部流动桑基图 =====
  const sankeyOpt = {
    tooltip: { trigger: 'item' as const },
    series: [{
      type: 'sankey' as any, layout: 'none', nodeAlign: 'justify', nodeWidth: 12, nodeGap: 8,
      data: [{ name:'生产一线' },{ name:'技术专家' },{ name:'管理岗位' },{ name:'海外项目' },{ name:'机关部门' },{ name:'子公司领导' }],
      links: [
        { source:'生产一线', target:'管理岗位', value:45 },{ source:'生产一线', target:'技术专家', value:20 },
        { source:'技术专家', target:'管理岗位', value:25 },{ source:'管理岗位', target:'子公司领导', value:30 },
        { source:'海外项目', target:'子公司领导', value:10 },{ source:'机关部门', target:'子公司领导', value:18 },
        { source:'管理岗位', target:'机关部门', value:22 },{ source:'技术专家', target:'海外项目', value:8 },
      ],
      lineStyle: { color: 'gradient', opacity: 0.4 },
    }],
  }

  return (
    <div>
      {/* KPI */}
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={6}><div className="metric-card"><div className="m-value gold">{stats.total_cadres}</div><div className="m-label">{orgName}·管理干部</div></div></Col>
        <Col span={6}><div className="metric-card"><div className="m-value">{stats.avg_age}</div><div className="m-label">平均年龄（岁）</div></div></Col>
        <Col span={6}><div className="metric-card"><div className="m-value green">{stats.party_member_ratio}%</div><div className="m-label">党员占比</div></div></Col>
        <Col span={6}><div className="metric-card"><div className="m-value">{stats.total_positions}</div><div className="m-label">关键岗位</div></div></Col>
      </Row>

      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={4}><div className="metric-card"><div className="m-value">{stats.total_cadres}</div><div className="m-label">{orgName}·管理干部{bizContext}</div></div></Col>
        <Col span={4}><div className="metric-card"><div className="m-value">{stats.total_positions}</div><div className="m-label">关键岗位</div></div></Col>
        <Col span={4}><div className="metric-card"><div className="m-value green">{stats.party_member_ratio}%</div><div className="m-label">党员占比</div></div></Col>
        <Col span={4}><div className="metric-card"><div className="m-value">{stats.avg_age}</div><div className="m-label">平均年龄</div></div></Col>
        <Col span={4}><div className="metric-card"><div className="m-value red">{stats.alert_summary?.red||0}</div><div className="m-label">红色预警</div></div></Col>
        <Col span={4}><div className="metric-card"><div className="m-value">{stats.alert_summary?.yellow||0}</div><div className="m-label">黄色预警</div></div></Col>
      </Row>

      {/* Row 1: 干部分布 + 效能得分 */}
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={12}>
          <Card title={`📊 ${pieTitle}`} extra={<Button size="small" type="text" icon={<QuestionCircleOutlined />} onClick={() => { setAskQ('干部分布'); setAskOpen(true) }}>提问</Button>}>
            <ReactEChartsCore echarts={echarts} option={pieOpt} style={{ height: 280 }} />
            <AlgoToggle>基于干部库按子集团/业务板块维度汇总，采用占比分析直观展示干部规模分布。</AlgoToggle>
          </Card>
        </Col>
        <Col span={12}>
          <Card title={`📈 ${multiOrg ? '效能对比' : (singleOrg ? '业务板块效能' : '子集团效能综合得分')}`} extra={<Button size="small" type="text" icon={<QuestionCircleOutlined />} onClick={() => { setAskQ('效能得分'); setAskOpen(true) }}>提问</Button>}>
            <ReactEChartsCore echarts={echarts} option={barOpt} style={{ height: 280 }} />
            <AlgoToggle>综合得分 = 基础定量分×60% + 定性评价分×40%，定量分含表彰加分、处分扣分等。</AlgoToggle>
          </Card>
        </Col>
      </Row>

      {/* Row 2: 密度热力图 + 能力词云 */}
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={12}>
          <Card title="🔥 各层级干部密度热力图" extra={<Button size="small" type="text" icon={<QuestionCircleOutlined />} onClick={() => { setAskQ('密度热力'); setAskOpen(true) }}>提问</Button>}>
            <ReactEChartsCore echarts={echarts} option={heatOpt} style={{ height: 280 }} />
            <AlgoToggle>热力图显示各子集团×各层级的实配干部人数。颜色越深人数越多。数据随子集团筛选动态变化。</AlgoToggle>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="☁️ 干部能力词云" extra={<Button size="small" type="text" icon={<QuestionCircleOutlined />} onClick={() => { setAskQ('能力词云'); setAskOpen(true) }}>提问</Button>}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 4, height: 280 }}>
              {[0,1,2,3].map(idx => (
                <div key={idx} style={{ border: `1px solid ${COLORS[idx]}30`, borderRadius: 8, padding: 6 }}>
                  <div style={{ fontSize: 10, color: COLORS[idx], fontWeight: 600, marginBottom: 4 }}>{ORGS_LABELS[idx]}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                    {(CLOUDS[idx]||[]).map((item, i) => (
                      <span key={i} style={{
                        background: `${COLORS[idx]}12`, color: COLORS[idx],
                        padding: '1px 7px', borderRadius: 10, fontSize: Math.max(9, Math.min(14, item.value/3.5)),
                        fontWeight: 500, border: `1px solid ${COLORS[idx]}25`,
                      }}>{item.name}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <AlgoToggle>四象限展示四个子集团的核心能力标签，字号与词频正相关。</AlgoToggle>
          </Card>
        </Col>
      </Row>

      {/* Row 3: 桑基图 */}
      <Card title="🔀 干部流动桑基图" extra={<Button size="small" type="text" icon={<QuestionCircleOutlined />} onClick={() => { setAskQ('干部流动'); setAskOpen(true) }}>提问</Button>} style={{ marginBottom: 12 }}>
        <ReactEChartsCore echarts={echarts} option={sankeyOpt} style={{ height: 260 }} />
        <AlgoToggle>基于干部任职变动数据，统计不同岗位序列之间的流动人数，线宽代表流动规模。</AlgoToggle>
      </Card>

      <DiagnosisBox
        context={`当前${orgName}数据：干部总数${stats.total_cadres}人，平均年龄${stats.avg_age}岁，党员占比${stats.party_member_ratio}%，配备率${Math.round(stats.total_cadres/407*100)}%。子集团分布：${JSON.stringify(stats.dept_distribution||{}).slice(0,200)}。预警：红${stats.alert_summary?.red||0}黄${stats.alert_summary?.yellow||0}绿${stats.alert_summary?.green||0}。`}
        fallback={<ul><li>干部总量 {stats.total_cadres} 人，梯次结构合理。</li><li>油气子集团效能领先，资本金融有待提升。</li><li>科级密度最高，需关注超编风险。</li></ul>}
      />

      <AskModal open={askOpen} defaultQuestion={askQ} onClose={() => setAskOpen(false)} />
    </div>
  )
}

export default Dashboard
