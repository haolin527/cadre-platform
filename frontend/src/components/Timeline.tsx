import React from 'react'
import { Timeline as ATimeline, Tag, Typography } from 'antd'
import {
  RiseOutlined, SwapOutlined, AimOutlined, ReadOutlined, WarningOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'

const NODE_CONFIG: Record<string, { color: string; icon: React.ReactNode }> = {
  '入职': { color: 'blue', icon: <AimOutlined /> },
  '晋升': { color: 'green', icon: <RiseOutlined /> },
  '平调': { color: 'default', icon: <SwapOutlined /> },
  '挂职': { color: 'purple', icon: <ReadOutlined /> },
  '培训': { color: 'cyan', icon: <ReadOutlined /> },
  '处分': { color: 'red', icon: <WarningOutlined /> },
}

interface Props {
  experiences: {
    id: number
    unit_name: string
    position_name: string
    start_date: string
    end_date?: string
    node_type: string
    work_summary?: string
    is_current: boolean
  }[]
}

const Timeline: React.FC<Props> = ({ experiences }) => {
  const items = experiences.map(exp => {
    const config = NODE_CONFIG[exp.node_type] || NODE_CONFIG['平调']
    return {
      dot: config.icon,
      color: config.color,
      children: (
        <div>
          <div style={{ fontWeight: 500, marginBottom: 2 }}>
            {exp.position_name}
            <Tag color={config.color} style={{ marginLeft: 8 }}>{exp.node_type}</Tag>
            {exp.is_current && <Tag color="blue">现任</Tag>}
          </div>
          <div style={{ color: '#888', fontSize: 12 }}>{exp.unit_name}</div>
          <div style={{ color: '#aaa', fontSize: 12 }}>
            {dayjs(exp.start_date).format('YYYY.MM')} ~ {exp.end_date ? dayjs(exp.end_date).format('YYYY.MM') : '至今'}
          </div>
          {exp.work_summary && (
            <div style={{ color: '#666', fontSize: 12, marginTop: 2 }}>{exp.work_summary}</div>
          )}
        </div>
      ),
    }
  })

  return <ATimeline items={items} />
}

export default Timeline
