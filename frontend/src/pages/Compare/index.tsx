import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Select, Button, Space, Tag, Table, Statistic, Empty, Spin } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import RadarChart from '../../components/RadarChart'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { api } from '../../api'
import { useOrgFilter } from '../../App'

echarts.use([BarChart, TitleComponent, TooltipComponent, GridComponent, CanvasRenderer])

const DIM_KEYS = ['moral', 'ability', 'diligence', 'performance', 'integrity']
const DIM_LABELS: Record<string, string> = {
  moral: '素质基础', ability: '胜任能力', diligence: '履职状态',
  performance: '工作绩效', integrity: '廉洁风险',
}

const Compare: React.FC = () => {
  const { filter } = useOrgFilter()
  const [cadres, setCadres] = useState<any[]>([])
  const [selected, setSelected] = useState<number[]>([])
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const params: any = { page_size: 120 }
    if (filter.orgs[0]) params.department = filter.orgs[0]
    api.getCadres(params).then(setCadres)
  }, [filter.orgs[0]])

  const doCompare = async () => {
    if (selected.length < 2) return
    setLoading(true)
    const data = await api.compare(selected)
    setResult(data)
    setLoading(false)
  }

  const cadreOptions = cadres.map(c => ({
    value: c.id,
    label: `${c.name} - ${c.current_rank} ${c.department}`,
  }))

  const items = result?.items || []

  // Bar chart for composite scores
  const barOpt = items.length > 0 ? {
    title: { text: '综合得分排名', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: items.map((i: any) => i.cadre.name) },
    yAxis: { type: 'value', min: 60, max: 100 },
    series: [{
      type: 'bar',
      data: items.map((i: any, idx: number) => ({
        value: i.composite_score,
        itemStyle: { color: idx === 0 ? '#52c41a' : '#1890ff' },
      })),
      label: { show: true, position: 'top' },
    }],
  } : {}

  // Heatmap-like matrix
  const matrixCols = [
    { title: '维度', dataIndex: 'dim', width: 90 },
    ...items.map((i: any, idx: number) => ({
      title: i.cadre.name,
      dataIndex: `v${idx}`,
      width: 100,
      render: (v: number) => {
        const color = v >= 90 ? '#52c41a' : v >= 80 ? '#1890ff' : v >= 70 ? '#f39c12' : '#e74c3c'
        return <Tag color={color}>{v}</Tag>
      },
    })),
  ]

  const matrixData = DIM_KEYS.map(k => {
    const row: any = { dim: DIM_LABELS[k] }
    items.forEach((i: any, idx: number) => {
      row[`v${idx}`] = i.five_dimension?.[k] || 0
    })
    return row
  })

  // Difference analysis
  const diffData = items.length >= 2 ? DIM_KEYS.map(k => {
    const max = Math.max(...items.map((i: any) => i.five_dimension?.[k] || 0))
    const min = Math.min(...items.map((i: any) => i.five_dimension?.[k] || 0))
    return { dim: DIM_LABELS[k], diff: +(max - min).toFixed(1) }
  }) : []

  const diffOpt = diffData.length > 0 ? {
    title: { text: '维度差值分析', left: 'center', textStyle: { fontSize: 13 } },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: diffData.map((d: any) => d.dim) },
    yAxis: { type: 'value', name: '分差' },
    series: [{
      type: 'bar',
      data: diffData.map((d: any) => ({
        value: d.diff,
        itemStyle: { color: d.diff > 10 ? '#e74c3c' : '#f39c12' },
      })),
      label: { show: true, position: 'top' },
    }],
  } : {}

  return (
    <div>
      {/* Selector */}
      <Card style={{ marginBottom: 12 }}>
        <Space style={{ width: '100%' }}>
          <Select
            mode="multiple"
            placeholder="选择2-5名干部进行比对..."
            style={{ minWidth: 500 }}
            maxCount={5}
            options={cadreOptions}
            filterOption={(input, option) =>
              (option?.label as string)?.includes(input)
            }
            onChange={(vals) => setSelected(vals)}
          />
          <Button
            type="primary"
            icon={<SwapOutlined />}
            onClick={doCompare}
            disabled={selected.length < 2}
            loading={loading}
          >
            开始比对
          </Button>
        </Space>
      </Card>

      {loading && <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />}

      {!loading && items.length === 0 && (
        <Card><Empty description="请选择至少 2 名干部开始比对分析" /></Card>
      )}

      {!loading && items.length > 0 && (
        <>
          {/* 综合得分排名 */}
          <Row gutter={12} style={{ marginBottom: 12 }}>
            <Col span={12}>
              <Card><ReactEChartsCore echarts={echarts} option={barOpt} style={{ height: 300 }} /></Card>
            </Col>
            <Col span={12}>
              <Card title="优劣势对比">
                <Row gutter={[8, 8]}>
                  {items.map((item: any) => (
                    <Col span={24} key={item.cadre.id}>
                      <Card size="small" type="inner">
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>
                          {item.cadre.name} <Tag>{item.composite_score}分</Tag>
                        </div>
                        <div>
                          <span style={{ color: '#52c41a' }}>优势：</span>
                          {item.advantages?.length > 0
                            ? item.advantages.map((a: string) => <Tag key={a} color="green">{a}</Tag>)
                            : <Tag>—</Tag>}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <span style={{ color: '#e74c3c' }}>短板：</span>
                          {item.weaknesses?.length > 0
                            ? item.weaknesses.map((w: string) => <Tag key={w} color="red">{w}</Tag>)
                            : <Tag>—</Tag>}
                        </div>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </Card>
            </Col>
          </Row>

          {/* 雷达图叠加 */}
          {items.length >= 1 && (
            <Row gutter={12} style={{ marginBottom: 12 }}>
              <Col span={12}>
                <Card title="多维度雷达图对比">
                  <RadarChart
                    data={DIM_KEYS.map(k => ({ name: DIM_LABELS[k], value: items[0]?.five_dimension?.[k] || 0 }))}
                    compareData={items.length > 1 ? DIM_KEYS.map(k => ({ name: DIM_LABELS[k], value: items[1]?.five_dimension?.[k] || 0 })) : undefined}
                    compareLabel={items.length > 1 ? items[1]?.cadre.name : undefined}
                  />
                </Card>
              </Col>
              <Col span={12}>
                <Card><ReactEChartsCore echarts={echarts} option={diffOpt} style={{ height: 300 }} /></Card>
              </Col>
            </Row>
          )}

          {/* 详细对照表 */}
          <Card title="详细评分对照表">
            <Table
              dataSource={matrixData}
              columns={matrixCols}
              size="small"
              pagination={false}
            />
          </Card>
        </>
      )}
    </div>
  )
}

export default Compare
