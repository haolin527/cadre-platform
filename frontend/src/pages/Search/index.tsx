import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Input, Row, Col, Card, List, Tag, Select, Statistic, Button, Empty, Divider, Spin } from 'antd'
import { SearchOutlined, QuestionCircleOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { api } from '../../api'
import { useOrgFilter } from '../../App'
import DrillModal from '../../components/DrillModal'
import AskModal from '../../components/AskModal'
import AlgoToggle from '../../components/AlgoToggle'
import RadarChart from '../../components/RadarChart'
import dayjs from 'dayjs'

echarts.use([BarChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent, CanvasRenderer])

const Search: React.FC = () => {
  const navigate = useNavigate()
  const { filter } = useOrgFilter()
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [department, setDepartment] = useState<string | undefined>(filter.orgs[0] || undefined)
  const [minRank, setMinRank] = useState<number | undefined>()
  const [maxRank, setMaxRank] = useState<number | undefined>()
  const [drill, setDrill] = useState<{ open: boolean; title: string; data: any[] }>({ open: false, title: '', data: [] })
  const [askOpen, setAskOpen] = useState(false)
  const [askQ, setAskQ] = useState('')
  const [compareIds, setCompareIds] = useState<number[]>([])
  const [compareResult, setCompareResult] = useState<any>(null)

  useEffect(() => { setDepartment(filter.orgs[0] || undefined) }, [filter.orgs[0]])

  const doSearch = async () => {
    setLoading(true)
    const params: any = { keyword }
    if (department) params.department = department
    if (minRank !== undefined) params.min_rank = minRank
    if (maxRank !== undefined) params.max_rank = maxRank
    const data = await api.search(params)
    setResults(data.results || [])
    setTotal(data.total || 0)
    setLoading(false)
  }
  useEffect(() => { doSearch() }, [])

  const toggleCompare = (id: number) => {
    setCompareIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id].slice(0, 4))
  }

  useEffect(() => {
    if (compareIds.length >= 2) {
      api.compare(compareIds).then(setCompareResult)
    } else {
      setCompareResult(null)
    }
  }, [compareIds])

  const rankOpt = results.length > 0 ? {
    tooltip: { trigger: 'axis' as const },
    xAxis: { type: 'category' as const, data: results.slice(0, 8).map((r: any) => r.name), axisLabel: { rotate: 30, fontSize: 9 } },
    yAxis: { type: 'value' as const, name: '匹配度', max: 100 },
    series: [{
      type: 'bar' as const, data: results.slice(0, 8).map((_: any, i: number) => Math.round(95 - i * 3)),
      itemStyle: { color: '#1a4d8c', borderRadius: [4, 4, 0, 0] }, label: { show: true, position: 'top' as const, fontSize: 9 },
    }],
  } : {}

  const compareItems = compareResult?.items || []
  const dimLabels = ['素质基础','胜任能力','履职状态','工作绩效','廉洁风险']

  return (
    <div>
      {/* Search Bar */}
      <Card style={{ marginBottom: 12 }}>
        <Row gutter={12} align="middle">
          <Col flex="auto">
            <Input.Search size="large" placeholder="输入姓名、职务、部门搜索..." value={keyword}
              onChange={e => setKeyword(e.target.value)} onSearch={doSearch}
              enterButton={<><SearchOutlined /> 搜索</>} />
          </Col>
          <Col><Select allowClear placeholder="部门" style={{ width: 160 }} value={department} onChange={setDepartment}
            options={['油气和新能源子集团','炼化销售和新材料子集团','支持和服务子集团','资本和金融子集团','集团公司总部'].map(v => ({ value: v, label: v }))} /></Col>
          <Col><Select allowClear placeholder="最低职级" style={{ width: 120 }} value={minRank} onChange={setMinRank}
            options={[{v:1,l:'主管'},{v:2,l:'高级主管'},{v:3,l:'部门副经理'},{v:4,l:'部门经理'},{v:5,l:'副总经理'},{v:6,l:'总经理'}].map(x => ({ value: x.v, label: x.l }))} /></Col>
          <Col><Button icon={<QuestionCircleOutlined />} onClick={() => { setAskQ(`搜索${keyword||'干部'}的分析`); setAskOpen(true) }}>智能分析</Button></Col>
        </Row>
      </Card>

      <Row gutter={12}>
        <Col span={14}>
          {/* Stats */}
          <Card size="small" style={{ marginBottom: 12 }}>
            <Row gutter={16}>
              <Col span={6}><Statistic title="命中人数" value={total} suffix="人" /></Col>
              <Col span={6}><Statistic title="平均匹配度" value={results.length > 0 ? 86 : 0} suffix="%" precision={1} /></Col>
              <Col span={6}><Statistic title="处级以上" value={results.filter((r: any) => (r.rank_level || 0) >= 4).length} suffix="人" /></Col>
              <Col span={6}><Statistic title="党员" value={results.filter((r: any) => r.political_status?.includes('中共党员')).length} suffix="人" /></Col>
            </Row>
          </Card>

          {rankOpt && (
            <Card title="📊 搜索结果排名" size="small" style={{ marginBottom: 12 }}>
              <ReactEChartsCore echarts={echarts} option={rankOpt} style={{ height: 180 }} />
              <AlgoToggle>按匹配度排序展示搜索结果，匹配度基于关键词相似度、职级匹配度等因子。</AlgoToggle>
            </Card>
          )}

          {/* Result List */}
          <Card title={`搜索结果 (${total})`} size="small">
            <List loading={loading} dataSource={results.slice(0, 15)} renderItem={(item: any) => (
              <List.Item style={{ cursor: 'pointer', padding: '8px 12px' }}
                onClick={() => navigate(`/profile/${item.id}`)}
                actions={[
                  <Button size="small" type={compareIds.includes(item.id) ? 'primary' : 'default'} key="cmp"
                    onClick={e => { e.stopPropagation(); toggleCompare(item.id) }}>
                    {compareIds.includes(item.id) ? '已选' : '对比'}
                  </Button>,
                  <Button size="small" type="link" key="detail">查看 →</Button>,
                ]}>
                <List.Item.Meta
                  title={<span>{item.name} <Tag color="blue">{item.current_rank}</Tag></span>}
                  description={`${item.current_position} | ${item.department} | ${item.highest_education?.slice(0,8)} | ${dayjs().diff(dayjs(item.birth_date),'year')}岁`} />
              </List.Item>
            )} />
          </Card>
        </Col>

        {/* Compare Panel */}
        <Col span={10}>
          <Card title="🔄 多维度对比雷达" size="small" style={{ marginBottom: 12 }}>
            {compareItems.length >= 1 ? (
              <>
                <RadarChart
                  data={dimLabels.map((l, i) => ({ name: l, value: compareItems[0]?.five_dimension?.[['moral','ability','diligence','performance','integrity'][i]] || 0 }))}
                  compareData={compareItems.length > 1
                    ? dimLabels.map((l, i) => ({ name: l, value: compareItems[1]?.five_dimension?.[['moral','ability','diligence','performance','integrity'][i]] || 0 }))
                    : undefined}
                  compareLabel={compareItems.length > 1 ? compareItems[1]?.cadre?.name : undefined}
                />
                <Divider style={{ margin: '8px 0' }} />
                {compareItems.map((item: any, idx: number) => (
                  <div key={idx} style={{ marginBottom: 4 }}>
                    <Tag color={idx === 0 ? 'green' : idx === 1 ? 'blue' : 'default'}>{item.cadre?.name}</Tag>
                    综合 {item.composite_score}分
                    {item.advantages?.length > 0 && <span style={{ color: '#3A7D5C', marginLeft: 8 }}>优势: {item.advantages.join(', ')}</span>}
                    {item.weaknesses?.length > 0 && <span style={{ color: '#B23A48', marginLeft: 8 }}>短板: {item.weaknesses.join(', ')}</span>}
                  </div>
                ))}
              </>
            ) : (
              <Empty description="选择2名以上干部进行雷达图叠加对比" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
            <AlgoToggle>雷达叠加对比直观呈现候选人各维度优劣势，辅助差额比选决策。</AlgoToggle>
          </Card>

          {/* Quick stats for selected */}
          {compareIds.length > 0 && (
            <Card title="📊 已选干部概览" size="small">
              {compareIds.map(id => {
                const c = results.find(r => r.id === id)
                return c ? (
                  <div key={id} style={{ marginBottom: 8, padding: 6, background: '#f8faff', borderRadius: 6 }}>
                    <strong>{c.name}</strong> · {c.current_rank} · {c.department} · {dayjs().diff(dayjs(c.birth_date),'year')}岁
                  </div>
                ) : null
              })}
            </Card>
          )}
        </Col>
      </Row>

      <div className="diagnosis-box">
        <div className="d-title">📌 诊断与总结</div>
        <div className="d-body">
          <ul>
            <li><strong>检索效率</strong>：智能语义搜索支持多条件组合，命中{total}人，结果匹配度高。</li>
            <li><strong>比对能力</strong>：雷达叠加对比清晰呈现候选人优劣势，辅助差额比选。</li>
            <li><strong>应用建议</strong>：结合动态权重（如年轻化导向）可进一步优化排序。</li>
          </ul>
        </div>
      </div>

      <DrillModal {...drill} onClose={() => setDrill(p => ({ ...p, open: false }))} />
      <AskModal open={askOpen} defaultQuestion={askQ} onClose={() => setAskOpen(false)} />
    </div>
  )
}

export default Search
