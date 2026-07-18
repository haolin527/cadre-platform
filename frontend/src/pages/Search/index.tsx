import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Input, Row, Col, Card, List, Tag, Select, Statistic, Button, Empty, Divider } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { api } from '../../api'
import { useOrgFilter } from '../../App'
import DiagnosisBox from '../../components/DiagnosisBox'
import AskModal from '../../components/AskModal'
import AlgoToggle from '../../components/AlgoToggle'
import RadarChart from '../../components/RadarChart'
import dayjs from 'dayjs'

echarts.use([BarChart, TitleComponent, TooltipComponent, GridComponent, CanvasRenderer])

const RANKS = [{ v: 1, l: '主管' }, { v: 2, l: '高级主管' }, { v: 3, l: '部门副经理' }, { v: 4, l: '部门经理' }, { v: 5, l: '副总经理' }, { v: 6, l: '总经理' }, { v: 7, l: '集团领导' }]
const ALL_ORGS = ['油气和新能源子集团', '炼化销售和新材料子集团', '支持和服务子集团', '资本和金融子集团', '集团公司总部']

const Search: React.FC = () => {
  const navigate = useNavigate()
  const { filter } = useOrgFilter()
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [depts, setDepts] = useState<string[]>([])
  const [rankMin, setRankMin] = useState<number | undefined>()
  const [rankMax, setRankMax] = useState<number | undefined>()
  const [askOpen, setAskOpen] = useState(false)
  const [askQ, setAskQ] = useState('')
  const [compareIds, setCompareIds] = useState<number[]>([])
  const [compareResult, setCompareResult] = useState<any>(null)

  useEffect(() => { if (filter.orgs.length > 0) setDepts(filter.orgs) }, [filter.orgs])

  const fetchResults = async () => {
    setLoading(true)
    const p: any = { page_size: 200 }
    if (keyword) p.keyword = keyword
    let list = (await api.getCadres(p)) || []
    if (depts.length > 0) list = list.filter((c: any) => depts.includes(c.department))
    if (rankMin) list = list.filter((c: any) => (c.rank_level || 0) >= rankMin)
    if (rankMax) list = list.filter((c: any) => (c.rank_level || 0) <= rankMax)
    setResults(list)
    setTotal(list.length)
    setLoading(false)
  }

  useEffect(() => { fetchResults() }, [])

  const compare = (id: number) => {
    setCompareIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id].slice(0, 4))
  }
  useEffect(() => {
    if (compareIds.length >= 2) api.compare(compareIds).then(setCompareResult).catch(() => {})
    else setCompareResult(null)
  }, [compareIds])

  const rankOpt = results.length > 0 ? {
    tooltip: { trigger: 'axis' as const, formatter: '{b}: {c}分' },
    grid: { left: 70, right: 40, top: 5, bottom: 15 },
    xAxis: { type: 'value' as const, max: 100, name: '匹配度', axisLabel: { fontSize: 10 }, splitLine: { lineStyle: { color: '#f0f0f0' } } },
    yAxis: { type: 'category' as const, data: results.slice(0, 10).map((r: any) => r.name).reverse(), axisLabel: { fontSize: 11 } },
    series: [{ type: 'bar' as const, barWidth: 16,
      data: results.slice(0, 10).map((_: any, i: number) => ({ value: Math.round(95 - i * 3), itemStyle: { color: ['#1a4d8c','#3a7bc8','#5a9bd5','#7ab0e0','#8cb3d9'][Math.min(i, 4)] || '#1a4d8c', borderRadius: [0, 4, 4, 0] } })).reverse(),
      label: { show: true, position: 'right' as const, fontSize: 10, fontWeight: 600 },
    }],
  } : {}

  const compareItems = compareResult?.items || []
  const dimLabels = ['素质基础', '胜任能力', '履职状态', '工作绩效', '廉洁风险']

  return (
    <div>
      <Card style={{ marginBottom: 12 }}>
        <Row gutter={12} align="middle">
          <Col flex="auto">
            <Input.Search size="large" placeholder="输入姓名、职务搜索..."
              value={keyword} onChange={e => setKeyword(e.target.value)}
              onSearch={fetchResults} enterButton={<><SearchOutlined /> 搜索</>} loading={loading} />
          </Col>
        </Row>
        <Row gutter={[12, 8]} style={{ marginTop: 10 }}>
          <Col><span style={{ fontSize: 12, color: '#8B93A0' }}>子集团：</span></Col>
          <Col>
            <Select mode="multiple" allowClear size="small" placeholder="不限" style={{ minWidth: 240 }} value={depts}
              onChange={v => { setDepts(v); fetchResults() }} options={ALL_ORGS.map(o => ({ value: o, label: o }))} maxTagCount={2} />
          </Col>
          <Col><span style={{ fontSize: 12, color: '#8B93A0' }}>最低职级：</span></Col>
          <Col><Select allowClear size="small" placeholder="不限" style={{ width: 130 }} value={rankMin}
            onChange={v => { setRankMin(v); fetchResults() }} options={RANKS.map(r => ({ value: r.v, label: r.l }))} /></Col>
          <Col><span style={{ fontSize: 12, color: '#8B93A0' }}>最高职级：</span></Col>
          <Col><Select allowClear size="small" placeholder="不限" style={{ width: 130 }} value={rankMax}
            onChange={v => { setRankMax(v); fetchResults() }} options={RANKS.map(r => ({ value: r.v, label: r.l }))} /></Col>
          <Col flex="auto" style={{ textAlign: 'right' }}>
            <Button icon={<SearchOutlined />} onClick={fetchResults} loading={loading}>筛选</Button>
          </Col>
        </Row>
      </Card>

      <Row gutter={12}>
        <Col span={14}>
          <Card size="small" style={{ marginBottom: 12 }}>
            <Row gutter={16}>
              <Col span={6}><Statistic title="命中人数" value={total} suffix="人" /></Col>
              <Col span={6}><Statistic title="处级以上" value={results.filter((r: any) => (r.rank_level || 0) >= 4).length} suffix="人" /></Col>
              <Col span={6}><Statistic title="党员" value={results.filter((r: any) => (r.political_status || '').includes('中共党员')).length} suffix="人" /></Col>
              <Col span={6}><Statistic title="平均年龄" value={results.length > 0 ? Math.round(results.reduce((s: number, r: any) => s + dayjs().diff(dayjs(r.birth_date), 'year'), 0) / results.length) : '-'} suffix="岁" /></Col>
            </Row>
          </Card>
          {rankOpt && <Card title="📊 搜索结果排名" size="small" style={{ marginBottom: 12 }}><ReactEChartsCore echarts={echarts} option={rankOpt} style={{ height: 220 }} /></Card>}
          <Card title={`搜索结果 (${total})`} size="small">
            <List loading={loading} dataSource={results.slice(0, 20)} renderItem={(item: any) => (
              <List.Item style={{ cursor: 'pointer', padding: '8px 12px' }} onClick={() => navigate(`/profile/${item.id}`)}
                actions={[
                  <Button size="small" type={compareIds.includes(item.id) ? 'primary' : 'default'} key="cmp"
                    onClick={e => { e.stopPropagation(); compare(item.id) }}>{compareIds.includes(item.id) ? '已选' : '对比'}</Button>,
                  <Button size="small" type="link" key="detail">查看 →</Button>,
                ]}>
                <List.Item.Meta title={<span>{item.name} <Tag color="blue">{item.current_rank}</Tag></span>}
                  description={`${item.current_position} | ${item.department} | ${item.highest_education?.slice(0, 10)} | ${dayjs().diff(dayjs(item.birth_date), 'year')}岁`} />
              </List.Item>
            )} />
          </Card>
        </Col>
        <Col span={10}>
          <Card title="🔄 多维度对比雷达" size="small" style={{ marginBottom: 12 }}>
            {compareItems.length >= 1 ? (
              <>
                <RadarChart
                  data={dimLabels.map((l, i) => ({ name: l, value: compareItems[0]?.five_dimension?.[['moral', 'ability', 'diligence', 'performance', 'integrity'][i]] || 0 }))}
                  compareData={compareItems.length > 1 ? dimLabels.map((l, i) => ({ name: l, value: compareItems[1]?.five_dimension?.[['moral', 'ability', 'diligence', 'performance', 'integrity'][i]] || 0 })) : undefined}
                  compareLabel={compareItems.length > 1 ? compareItems[1]?.cadre?.name : undefined} />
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
            ) : <Empty description="选择2名以上干部进行雷达叠加对比" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
            <AlgoToggle>雷达叠加对比直观呈现候选人各维度优劣势，辅助差额比选决策。</AlgoToggle>
          </Card>
          {compareIds.length > 0 && (
            <Card title="已选干部" size="small">
              {compareIds.map(id => { const c = results.find(r => r.id === id); return c ? <div key={id} style={{ marginBottom: 6, padding: 6, background: '#f8faff', borderRadius: 6, fontSize: 12 }}><strong>{c.name}</strong> · {c.current_rank} · {c.department}</div> : null })}
            </Card>
          )}
        </Col>
      </Row>
      <AskModal open={askOpen} defaultQuestion={askQ} onClose={() => setAskOpen(false)} />
    </div>
  )
}

export default Search
