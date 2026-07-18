import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Select, Spin, Empty, Button, Tag, Row, Col, Table, Divider } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import { api } from '../../api'
import { useOrgFilter } from '../../App'
import dayjs from 'dayjs'

const Profile: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { filter } = useOrgFilter()
  const [cadres, setCadres] = useState<any[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(id ? Number(id) : null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const p: any = { page_size: 100 }
    if (filter.orgs[0]) p.department = filter.orgs[0]
    api.getCadres(p).then(setCadres).catch((e: any) => setError('加载干部列表失败: ' + String(e)))
  }, [filter.orgs[0]])

  useEffect(() => {
    if (selectedId) {
      setLoading(true)
      setError('')
      api.getProfile(selectedId)
        .then(d => { setProfile(d); setLoading(false) })
        .catch((e: any) => { setError('加载画像失败: ' + String(e)); setLoading(false) })
    }
  }, [selectedId])

  if (error) return <Card><div style={{ color: 'red', padding: 40, textAlign: 'center' }}>❌ {error}</div></Card>
  if (!profile && !loading) {
    return (
      <Card title="👤 干部画像">
        <div style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: '#8B93A0', marginBottom: 16 }}>请选择一名干部查看全景画像</p>
          <Select showSearch placeholder="输入姓名搜索..." style={{ width: 400 }}
            value={selectedId}
            options={cadres.map(c => ({ value: c.id, label: `${c.name} - ${c.current_rank} - ${c.department}` }))}
            filterOption={(i, o) => (o?.label as string)?.includes(i)}
            onChange={v => { setSelectedId(v); navigate(`/profile/${v}`) }} />
          <div style={{ marginTop: 12, color: '#8B93A0', fontSize: 12 }}>
            共 {cadres.length} 名在职干部
          </div>
        </div>
      </Card>
    )
  }
  if (loading) return <Spin size="large" style={{ display: 'block', margin: '200px auto' }} />

  const { cadre, five_dimension, growth, experiences, rewards_punishments, relationships, alerts, risk } = profile
  const age = dayjs().diff(dayjs(cadre.birth_date), 'year')
  const rewardCount = (rewards_punishments || []).filter((r: any) => r.rp_type === '奖励').length

  return (
    <div>
      {/* Selector */}
      <Card size="small" style={{ marginBottom: 12 }}>
        <Select showSearch value={selectedId} style={{ width: 400 }}
          options={cadres.map(c => ({ value: c.id, label: `${c.name} - ${c.current_position}` }))}
          filterOption={(i, o) => (o?.label as string)?.includes(i)}
          onChange={v => { setSelectedId(v); navigate(`/profile/${v}`) }} />
        <span style={{ marginLeft: 16, color: '#8B93A0' }}>共 {cadres.length} 人</span>
      </Card>

      {/* Info Bar */}
      <Card style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', fontSize: 14 }}>
          <span><strong>姓名</strong> {cadre.name}</span>
          <span><strong>职务</strong> {cadre.current_position}</span>
          <span><strong>职级</strong> {cadre.current_rank}</span>
          <span><strong>年龄</strong> {age}岁</span>
          <span><strong>学历</strong> {cadre.highest_education}</span>
          <span><strong>政治面貌</strong> {cadre.political_status}</span>
        </div>
      </Card>

      {/* Main Grid */}
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={12}>
          <Card title="🎯 五维能力得分">
            <Table dataSource={[
              { key: 'moral', dim: '素质基础（德）', score: five_dimension?.moral || 0 },
              { key: 'ability', dim: '胜任能力（能）', score: five_dimension?.ability || 0 },
              { key: 'diligence', dim: '履职状态（勤）', score: five_dimension?.diligence || 0 },
              { key: 'performance', dim: '工作绩效（绩）', score: five_dimension?.performance || 0 },
              { key: 'integrity', dim: '廉洁风险（廉）', score: five_dimension?.integrity || 0 },
            ]} columns={[
              { title: '维度', dataIndex: 'dim', width: 160 },
              { title: '得分', dataIndex: 'score', width: 80, render: (v: number) => <strong style={{ color: v >= 90 ? '#3A7D5C' : v < 70 ? '#B23A48' : '#002B5C' }}>{v}</strong> },
            ]} size="small" pagination={false} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="📈 成长统计">
            <div style={{ display: 'flex', gap: 24, marginBottom: 8 }}>
              <div><div style={{ fontSize: 24, fontWeight: 700, color: '#002B5C' }}>{growth?.growth_rate || '-'}</div><div style={{ fontSize: 12, color: '#8B93A0' }}>成长速率（层级/年）</div></div>
              <div><div style={{ fontSize: 24, fontWeight: 700, color: '#3A7D5C' }}>前 {growth?.percentile || '-'}%</div><div style={{ fontSize: 12, color: '#8B93A0' }}>同批次分位</div></div>
              <div><div style={{ fontSize: 24, fontWeight: 700, color: '#002B5C' }}>{rewardCount}</div><div style={{ fontSize: 12, color: '#8B93A0' }}>表彰次数</div></div>
            </div>
            <Tag color={growth?.growth_type === '快速成长型' ? 'green' : growth?.growth_type === '成长偏慢型' ? 'red' : 'blue'}>
              {growth?.growth_type || '-'}
            </Tag>
          </Card>
        </Col>
      </Row>

      {/* Timeline + Relations */}
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={12}>
          <Card title="📋 工作履历">
            <div style={{ fontSize: 13, lineHeight: 2, maxHeight: 220, overflow: 'auto' }}>
              {(experiences || []).slice(0, 10).map((e: any, i: number) => (
                <div key={i}>
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: e.node_type === '晋升' ? '#22c55e' : e.node_type === '处分' ? '#B23A48' : '#1e3a8a', marginRight: 8 }} />
                  <strong>{dayjs(e.start_date).format('YYYY.MM')}</strong> {e.position_name}
                  <Tag style={{ marginLeft: 6, fontSize: 10 }}>{e.node_type}</Tag>
                </div>
              ))}
              {(!experiences || experiences.length === 0) && <span style={{ color: '#8B93A0' }}>暂无履历</span>}
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="🔗 五缘关系">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(relationships || []).slice(0, 12).map((r: any, i: number) => (
                <span key={i} style={{
                  background: r.need_avoidance ? '#fde8e8' : '#eef3f9',
                  border: `1px solid ${r.need_avoidance ? '#B23A48' : '#DDE3EA'}`,
                  padding: '2px 10px', borderRadius: 20, fontSize: 12,
                  color: r.need_avoidance ? '#B23A48' : '#4e5969',
                }}>{r.relation_type}: {r.related_cadre_name || '?'}</span>
              ))}
              {(!relationships || relationships.length === 0) && <span style={{ color: '#8B93A0' }}>暂无关系</span>}
            </div>
          </Card>
        </Col>
      </Row>

      {/* Risk + Alerts + Rewards */}
      <Row gutter={12}>
        <Col span={12}>
          <Card title="🛡️ 监督预警与风险">
            <div style={{ textAlign: 'center', marginBottom: 8 }}>
              <Tag color={risk?.overall_level === '红' ? 'red' : risk?.overall_level === '黄' ? 'gold' : 'green'} style={{ fontSize: 16, padding: '4px 20px' }}>
                {risk?.overall_level || '绿'}色预警 · 风险指数 {risk?.overall_score || 0}
              </Tag>
            </div>
            <Table dataSource={(alerts || []).slice(0, 5)} columns={[
              { title: '类型', dataIndex: 'alert_type', width: 80, render: (v: string) => <Tag>{v}</Tag> },
              { title: '等级', dataIndex: 'alert_level', width: 60, render: (v: string) => <Tag color={v === '红' ? 'red' : v === '黄' ? 'gold' : 'green'}>{v}色</Tag> },
              { title: '描述', dataIndex: 'description', ellipsis: true },
              { title: '状态', dataIndex: 'status', width: 70, render: (v: string) => <Tag>{v}</Tag> },
            ]} size="small" pagination={false} rowKey="id" />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="📋 奖惩记录">
            <Table dataSource={(rewards_punishments || [])} columns={[
              { title: '类型', dataIndex: 'rp_type', width: 60, render: (v: string) => <Tag color={v === '奖励' ? 'green' : 'red'}>{v}</Tag> },
              { title: '级别', dataIndex: 'level', width: 80 },
              { title: '事项', dataIndex: 'title', ellipsis: true },
              { title: '日期', dataIndex: 'rp_date', width: 90, render: (v: string) => dayjs(v).format('YYYY.MM') },
            ]} size="small" pagination={false} rowKey="id" />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Profile
