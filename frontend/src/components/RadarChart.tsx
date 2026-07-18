import React from 'react'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { RadarChart as ERadar } from 'echarts/charts'
import {
  TitleComponent, TooltipComponent, LegendComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([ERadar, TitleComponent, TooltipComponent, LegendComponent, CanvasRenderer])

interface Props {
  data: { name: string; value: number }[]
  title?: string
  compareData?: { name: string; value: number }[]
  compareLabel?: string
}

const RadarChart: React.FC<Props> = ({ data, title, compareData, compareLabel }) => {
  const indicator = data.map(d => ({ name: d.name, max: 100 }))
  const seriesData = [
    {
      name: '当前得分',
      value: data.map(d => d.value),
      itemStyle: { color: '#1890ff' },
      areaStyle: { color: 'rgba(24,144,255,0.2)' },
      lineStyle: { width: 2 },
    },
  ]

  if (compareData) {
    seriesData.push({
      name: compareLabel || '对比值',
      value: compareData.map(d => d.value),
      itemStyle: { color: '#52c41a' },
      areaStyle: { color: 'rgba(82,196,26,0.1)' },
      lineStyle: { width: 2 } as any,
    })
  }

  const option = {
    title: title ? { text: title, left: 'center', textStyle: { fontSize: 14 } } : undefined,
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, data: seriesData.map(s => s.name) },
    radar: {
      center: ['50%', '52%'],
      radius: '65%',
      indicator,
      axisName: { fontSize: 12 },
    },
    series: [{ type: 'radar', data: seriesData }],
  }

  return <ReactEChartsCore echarts={echarts} option={option} style={{ height: 320 }} />
}

export default RadarChart
