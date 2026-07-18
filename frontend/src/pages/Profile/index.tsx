import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Select, Spin, Empty, Button, Tag, Row, Col, Table, Divider, Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { api } from '../../api'
import { useOrgFilter } from '../../App'
import dayjs from 'dayjs'

const ORGS = ['集团公司总部','油气和新能源子集团','炼化销售和新材料子集团','支持和服务子集团','资本和金融子集团']
const BIZ_MAP: Record<string, string[]> = {
  '集团公司总部': ['党委办公室','战略规划部','人力资源部','财务资产部'],
  '油气和新能源子集团': ['油气和新能源业务','天然气销售分公司','海外油气业务','科研业务'],
  '炼化销售和新材料子集团': ['A炼化业务','B销售业务','C新材料业务','D化工业务'],
  '支持和服务子集团': ['E工程技术','F信息技术','G物资采购','H后勤保障'],
  '资本和金融子集团': ['I资本运营','J金融业务','K投资管理','L风险管控'],
}

const NODE_COLORS: Record<string, string> = {
  '入职': '#1e3a8a', '晋升': '#22c55e', '平调': '#1e3a8a',
  '挂职': '#eab308', '培训': '#eab308', '处分': '#B23A48', '项目攻坚': '#22c55e',
}

const Profile: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { filter } = useOrgFilter()
  const [cadres, setCadres] = useState<any[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(id ? Number(id) : null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Org/biz filter
  const [org, setOrg] = useState<string | undefined>(filter.orgs[0] || undefined)
  const [biz, setBiz] = useState<string | undefined>(undefined)
  const [keyword, setKeyword] = useState('')

  // Load cadre list
  const loadList = () => {
    const p: any = { page_size: 200 }
    if (org) p.department = org
    if (keyword) p.keyword = keyword
    api.getCadres(p).then(data => {
      let list = data || []
      // 按业务板块过滤
      if (biz) list = list.filter((c: any) => (c.current_position || '').includes(biz))
      setCadres(list)
    }).catch((e: any) => setError('加载失败: ' + String(e)))
  }

  useEffect(() => { loadList() }, [org, biz, keyword])
  useEffect(() => { setOrg(filter.orgs[0] || undefined) }, [filter.orgs])

  // Sync selectedId from URL
  useEffect(() => {
    const urlId = id ? Number(id) : null
    if (urlId !== selectedId) {
      setSelectedId(urlId)
      if (!urlId) setProfile(null)
    }
  }, [id])

  // Load profile
  useEffect(() => {
    if (selectedId) {
      setLoading(true); setError('')
      api.getProfile(selectedId).then(d => { setProfile(d); setLoading(false) })
        .catch((e: any) => { setError('加载画像失败: ' + String(e)); setLoading(false) })
    }
  }, [selectedId])

  if (error) return <Card><div style={{ color: 'red', padding: 40, textAlign: 'center' }}>❌ {error}</div></Card>

  const bizOptions = org ? (BIZ_MAP[org] || []).map(b => ({ value: b, label: b })) : []

  // If no profile selected, show org browser
  if (!profile && !loading) {
    return (
      <div>
        <Card style={{ marginBottom: 12 }}>
          <Row gutter={12} align="middle">
            <Col><span style={{ fontWeight: 600, color: '#002B5C' }}>子集团：</span></Col>
            <Col>
              <Select allowClear placeholder="全部" style={{ width: 200 }} value={org}
                onChange={v => { setOrg(v); setBiz(undefined); setSelectedId(null) }}
                options={ORGS.map(o => ({ value: o, label: o }))} />
            </Col>
            <Col><span style={{ fontWeight: 600, color: '#002B5C' }}>业务板块：</span></Col>
            <Col>
              <Select allowClear placeholder="全部" style={{ width: 180 }} value={biz} disabled={!org}
                onChange={v => { setBiz(v); setSelectedId(null) }} options={bizOptions} />
            </Col>
            <Col flex="auto">
              <Input allowClear placeholder="搜索姓名或职务..." prefix={<SearchOutlined />}
                value={keyword} onChange={e => setKeyword(e.target.value)}
                style={{ maxWidth: 240 }} />
            </Col>
            <Col><span style={{ color: '#8B93A0', fontSize: 12 }}>共 {cadres.length} 人</span></Col>
          </Row>
        </Card>

        <Card title={`👤 ${org || '全部'}干部列表 · ${cadres.length}人`}>
          <Table dataSource={cadres.slice(0, 50)} rowKey="id" size="small"
            pagination={{ pageSize: 15, showTotal: t => `共 ${t} 人` }}
            columns={[
              { title: '姓名', dataIndex: 'name', width: 80, render: (v: string, r: any) => <a onClick={(e) => { e.stopPropagation(); setSelectedId(r.id); navigate(`/profile/${r.id}`) }}>{v}</a> },
              { title: '职务', dataIndex: 'current_position', ellipsis: true, width: 220 },
              { title: '职级', dataIndex: 'current_rank', width: 90, render: (v: string) => <Tag color="blue">{v}</Tag> },
              { title: '部门', dataIndex: 'department', width: 140, ellipsis: true },
              { title: '学历', dataIndex: 'highest_education', width: 100, ellipsis: true, render: (v: string) => v?.slice(0, 10) },
              { title: '年龄', dataIndex: 'birth_date', width: 60, render: (v: string) => `${dayjs().diff(dayjs(v), 'year')}岁` },
              { title: '操作', width: 70, render: (_: any, r: any) => <Button size="small" type="link" onClick={() => { setSelectedId(r.id); navigate(`/profile/${r.id}`) }}>查看</Button> },
            ]}
            onRow={r => ({ onClick: () => { setSelectedId(r.id); navigate(`/profile/${r.id}`) }, style: { cursor: 'pointer' } })}
          />
        </Card>
      </div>
    )
  }
  if (loading) return <Spin size="large" style={{ display: 'block', margin: '200px auto' }} />

  const { cadre, five_dimension, growth, experiences, rewards_punishments, relationships, alerts, risk } = profile
  const age = dayjs().diff(dayjs(cadre.birth_date), 'year')
  const rewardCount = (rewards_punishments || []).filter((r: any) => r.rp_type === '奖励').length
  const relByType: Record<string, number> = {}
  const hasDanger = (relationships || []).some((r: any) => r.need_avoidance)
  ;(relationships || []).forEach((r: any) => { relByType[r.relation_type] = (relByType[r.relation_type] || 0) + 1 })

  return (
    <div>
      {/* Breadcrumb selector */}
      <Card size="small" style={{ marginBottom: 12 }}>
        <Row gutter={12} align="middle">
          <Col><Select size="small" style={{ width: 180 }} value={org} onChange={v => { setOrg(v); setBiz(undefined); setSelectedId(null); setProfile(null) }}
            options={ORGS.map(o => ({ value: o, label: o }))} /></Col>
          <Col><Select size="small" style={{ width: 160 }} value={biz} placeholder="全部板块" allowClear disabled={!org}
            onChange={v => { setBiz(v); setSelectedId(null); setProfile(null) }} options={bizOptions} /></Col>
          <Col flex="auto">
            <Input size="small" placeholder="搜索姓名..." prefix={<SearchOutlined />} value={keyword} style={{ maxWidth: 180 }}
              onChange={e => setKeyword(e.target.value)} />
          </Col>
          <Col><Button size="small" onClick={() => navigate(-1)}>← 返回列表</Button></Col>
        </Row>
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

      {/* 1. 工作履历 + 2. 成长统计 */}
      <Row gutter={12} style={{ marginBottom: 12 }}>
        <Col span={12}>
          <Card title="📋 工作履历">
            <div style={{ fontSize: 13, lineHeight: 2, maxHeight: 260, overflow: 'auto' }}>
              {(experiences || []).slice(0, 12).map((e: any, i: number) => (
                <div key={i}>
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: NODE_COLORS[e.node_type] || '#1e3a8a', marginRight: 8 }} />
                  <strong>{dayjs(e.start_date).format('YYYY.MM')}</strong> {e.position_name}
                  <Tag style={{ marginLeft: 6, fontSize: 10 }} color={e.node_type === '晋升' ? 'green' : e.node_type === '处分' ? 'red' : 'default'}>{e.node_type}</Tag>
                </div>
              ))}
              {(!experiences || experiences.length === 0) && <span style={{ color: '#8B93A0' }}>暂无履历</span>}
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="📈 成长统计">
            <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#002B5C' }}>{growth?.growth_rate || '-'}</div>
                <div style={{ fontSize: 12, color: '#8B93A0' }}>成长速率（层级/年）</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#3A7D5C' }}>前 {growth?.percentile || '-'}%</div>
                <div style={{ fontSize: 12, color: '#8B93A0' }}>同批次分位</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#002B5C' }}>{rewardCount}</div>
                <div style={{ fontSize: 12, color: '#8B93A0' }}>表彰次数</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1, textAlign: 'center', background: '#f8faff', borderRadius: 8, padding: 8 }}>
                <div style={{ fontSize: 11, color: '#8B93A0' }}>晋升次数</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{growth?.promotion_count || 0}</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', background: '#f8faff', borderRadius: 8, padding: 8 }}>
                <div style={{ fontSize: 11, color: '#8B93A0' }}>累计任职年限</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{growth?.total_years || 0}年</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', background: '#f8faff', borderRadius: 8, padding: 8 }}>
                <div style={{ fontSize: 11, color: '#8B93A0' }}>成长类型</div>
                <Tag color={growth?.growth_type === '快速成长型' ? 'green' : growth?.growth_type === '成长偏慢型' ? 'red' : 'blue'}>
                  {growth?.growth_type || '-'}
                </Tag>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 3. 五维能力 + 4. 五缘关系 */}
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
              { title: '维度', dataIndex: 'dim', width: 140 },
              { title: '得分', dataIndex: 'score', width: 80, render: (v: number) => <strong style={{ color: v >= 90 ? '#3A7D5C' : v < 70 ? '#B23A48' : '#002B5C' }}>{v}</strong> },
            ]} size="small" pagination={false} />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="🔗 五缘关系">
            {(relationships || []).length === 0 ? (
              <span style={{ color: '#8B93A0' }}>暂无关联关系</span>
            ) : (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {Object.entries(relByType).map(([k, v]) => (
                    <Tag key={k} color={k === '亲属' && hasDanger ? 'red' : 'blue'}>{k}缘: {v}人</Tag>
                  ))}
                </div>
                <Table dataSource={(relationships || []).slice(0, 8)} rowKey="id" size="small" pagination={false}
                  columns={[
                    { title: '姓名', dataIndex: 'related_cadre_name', width: 80, render: (v: string, r: any) => (
                      <a onClick={() => { setSelectedId(r.related_cadre_id); setProfile(null); navigate(`/profile/${r.related_cadre_id}`) }}>{v}</a>
                    )},
                    { title: '关系', dataIndex: 'relation_type', width: 60, render: (v: string) => <Tag>{v}</Tag> },
                    { title: '详情', dataIndex: 'relation_detail', ellipsis: true },
                    { title: '风险', dataIndex: 'risk_level', width: 70, render: (v: string) => <Tag color={v === '需回避' ? 'red' : v === '需关注' ? 'gold' : 'green'}>{v}</Tag> },
                  ]}
                  onRow={r => ({ onClick: () => { setSelectedId(r.related_cadre_id); setProfile(null); navigate(`/profile/${r.related_cadre_id}`) }, style: { cursor: 'pointer' } })}
                />
                {hasDanger && (
                  <div style={{ marginTop: 8, background: '#fef2f2', padding: '8px 12px', borderRadius: 8, borderLeft: '3px solid #B23A48', fontSize: 13 }}>
                    ⚠️ 存在需回避关系，建议核实岗位安排。
                  </div>
                )}
              </>
            )}
          </Card>
        </Col>
      </Row>

      {/* 5. 监督预警 + 6. 奖惩记录 */}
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
