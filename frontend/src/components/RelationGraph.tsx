import React from 'react'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { GraphChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([GraphChart, TitleComponent, TooltipComponent, CanvasRenderer])

const COLORS: Record<string, string> = {
  '亲属': '#e74c3c',
  '地缘': '#3498db',
  '业缘': '#2ecc71',
  '学缘': '#f39c12',
  '廉政': '#e74c3c',
}

interface Props {
  cadreName: string
  relationships: {
    id: number
    related_cadre_name: string
    relation_type: string
    relation_detail?: string
    risk_level: string
    need_avoidance: boolean
  }[]
  onNodeClick?: (id: number) => void
}

const RelationGraph: React.FC<Props> = ({ cadreName, relationships, onNodeClick }) => {
  const nodes: any[] = [
    {
      id: 0, name: cadreName, symbolSize: 40,
      itemStyle: { color: '#1890ff' },
      label: { show: true, fontSize: 14, fontWeight: 'bold' },
    },
  ]
  const links: any[] = []
  const seen = new Set<string>()

  relationships.forEach((r, i) => {
    const nodeId = i + 1
    if (!seen.has(r.related_cadre_name)) {
      seen.add(r.related_cadre_name)
      nodes.push({
        id: nodeId,
        name: r.related_cadre_name,
        symbolSize: 24,
        itemStyle: {
          color: r.risk_level === '需回避' ? '#e74c3c' : r.need_avoidance ? '#f39c12' : '#95a5a6',
          borderColor: r.need_avoidance ? '#e74c3c' : undefined,
          borderWidth: r.need_avoidance ? 2 : 0,
        },
        label: { show: true, fontSize: 11 },
      })
    }
    links.push({
      source: 0,
      target: nodeId,
      lineStyle: {
        color: COLORS[r.relation_type] || '#999',
        width: r.need_avoidance ? 2 : 1,
        type: r.need_avoidance ? 'dashed' : 'solid',
      },
      label: {
        show: true,
        formatter: r.relation_type,
        fontSize: 10,
      },
    })
  })

  const option = {
    tooltip: {
      trigger: 'item',
      formatter: (p: any) => {
        if (p.dataType === 'edge') return p.data.label?.formatter || ''
        return p.name
      },
    },
    series: [{
      type: 'graph',
      layout: 'force',
      force: { repulsion: 400, edgeLength: [150, 300], gravity: 0.1 },
      roam: true,
      draggable: true,
      data: nodes,
      links,
      emphasis: { focus: 'adjacency' },
    }],
  }

  const onEvents = {
    click: (params: any) => {
      if (params.dataType === 'node' && params.data.id !== 0 && onNodeClick) {
        // Find the related_cadre_id
        onNodeClick(params.data.id)
      }
    },
  }

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      style={{ height: 380 }}
      onEvents={onEvents}
    />
  )
}

export default RelationGraph
