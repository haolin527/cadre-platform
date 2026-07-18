import React, { useState, createContext, useContext, useEffect } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Select, Space, Tag, ConfigProvider, Button } from 'antd'
import {
  DashboardOutlined, UserOutlined, SearchOutlined, SwapOutlined, IdcardOutlined,
  RobotOutlined, AlertOutlined, BankOutlined,
} from '@ant-design/icons'
import Dashboard from './pages/Dashboard'
import OrgBoard from './pages/OrgBoard'
import Profile from './pages/Profile'
import Search from './pages/Search'
import Compare from './pages/Compare'
import Match from './pages/Match'
import Ask from './pages/Ask'
import AlertCenter from './pages/AlertCenter'

const { Header, Content } = Layout

// ===== 全局上下文 =====
export interface OrgFilter { orgs: string[]; depts: string[] }
export const OrgFilterContext = createContext<{ filter: OrgFilter; setFilter: (f: OrgFilter) => void; orgTree: any[] }>(
  { filter: { orgs: [], depts: [] }, setFilter: () => {}, orgTree: [] }
)
export const useOrgFilter = () => useContext(OrgFilterContext)

const ORGS = ['集团公司总部','油气和新能源子集团','炼化销售和新材料子集团','支持和服务子集团','资本和金融子集团']

const App: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [filter, setFilter] = useState<OrgFilter>({ orgs: [], depts: [] })
  const [orgTree, setOrgTree] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/dashboard/org-hierarchy').then(r => r.json()).then(setOrgTree).catch(() => {})
  }, [])

  const activeKey = '/' + (location.pathname.split('/')[1] || '')
  const tabMap: Record<string, string> = {
    '/': 'dashboard', '/dashboard': 'dashboard', '/orgboard': 'orgboard',
    '/profile': 'profile', '/search': 'search', '/compare': 'compare',
    '/match': 'match', '/ask': 'ask', '/alerts': 'alerts',
  }
  const activeTab = tabMap[activeKey] || 'dashboard'

  // 当选中多个子集团时，汇总所有业务板块
  const deptOptions = filter.orgs.length > 0
    ? filter.orgs.flatMap(org => {
        const node = orgTree.find((o: any) => o.org === org)
        return (node?.departments || []).map((d: any) => ({ value: d.name, label: `${d.name} (${org.slice(0,6)})` }))
      })
    : []

  return (
    <ConfigProvider theme={{
      token: { colorPrimary: '#002B5C', borderRadius: 6, fontFamily: '"PingFang SC","Microsoft YaHei",system-ui,sans-serif' },
    }}>
      <OrgFilterContext.Provider value={{ filter, setFilter, orgTree }}>
        <Layout style={{ minHeight: '100vh' }}>
          {/* ===== 顶部导航 ===== */}
          <Header style={{ padding: '0 16px', height: 'auto', lineHeight: 'normal' }}>
            {/* 第一行：品牌 + 标签 */}
            <div style={{ display: 'flex', alignItems: 'center', height: 44 }}>
              <span style={{
                color: '#fff', fontWeight: 700, fontSize: 18, letterSpacing: 1,
                marginRight: 16, whiteSpace: 'nowrap', flexShrink: 0,
              }}>
                🏛️ 干部智慧<span style={{ color: '#E3C566' }}>·</span>大数据
              </span>
              <Menu
                theme="dark"
                mode="horizontal"
                selectedKeys={[activeTab]}
                style={{ flex: 1, minWidth: 0, background: 'transparent', borderBottom: 'none', marginRight: 8 }}
                items={[
                  { key: 'dashboard', icon: <DashboardOutlined />, label: '总览大屏' },
                  { key: 'orgboard', icon: <BankOutlined />, label: '组织驾驶舱' },
                  { key: 'profile', icon: <UserOutlined />, label: '干部画像' },
                  { key: 'search', icon: <SearchOutlined />, label: '搜索及对比' },
                  { key: 'match', icon: <IdcardOutlined />, label: '人岗匹配' },
                  { key: 'ask', icon: <RobotOutlined />, label: '智能问数' },
                  { key: 'alerts', icon: <AlertOutlined />, label: '监督预警' },
                ]}
                onClick={({ key }) => {
                  const paths: Record<string, string> = {
                    dashboard: '/', orgboard: '/orgboard', profile: '/profile',
                    search: '/search', match: '/match', ask: '/ask', alerts: '/alerts',
                  }
                  navigate(paths[key] || '/')
                }}
              />
              <Space size={4} style={{ flexShrink: 0 }}>
                <Button type="text" size="small" onClick={() => window.print()}
                  style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>🖨️ 打印</Button>
                <Button type="text" size="small" onClick={() => { setFilter({ orgs: [], depts: [] }); navigate('/') }}
                  style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>🔄 重置</Button>
              </Space>
            </div>
            {/* 第二行：筛选器 */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 16, padding: '4px 0 6px',
              borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: 13,
            }}>
              <span style={{ color: 'rgba(255,255,255,0.6)', whiteSpace: 'nowrap' }}>子集团：</span>
              <Select allowClear mode="multiple" size="small" placeholder="全部（可多选对比）"
                style={{ minWidth: 220 }} value={filter.orgs}
                onChange={v => setFilter({ orgs: v, depts: [] })}
                options={ORGS.map(o => ({ value: o, label: o }))}
                maxTagCount={2} />
              <span style={{ color: 'rgba(255,255,255,0.6)', whiteSpace: 'nowrap' }}>业务板块：</span>
              <Select allowClear mode="multiple" size="small" placeholder="全部（可多选对比）"
                style={{ minWidth: 260 }} value={filter.depts}
                onChange={v => setFilter({ ...filter, depts: v })}
                options={deptOptions} disabled={filter.orgs.length !== 1}
                maxTagCount={3} />
              <span style={{ color: 'rgba(255,255,255,0.6)', whiteSpace: 'nowrap' }}>时间周期：</span>
              <Select size="small" defaultValue="3y" style={{ width: 110 }}
                options={[
                  { value: '1y', label: '近1年' },
                  { value: '3y', label: '近3年' },
                  { value: '5y', label: '近5年' },
                ]} />
              {filter.orgs.length > 0 && (
                <Tag color="#C9A227" closable onClose={() => setFilter({ orgs: [], depts: [] })}>
                  {filter.orgs.join(', ')}{filter.depts.length > 0 ? ` / ${filter.depts.join(', ')}` : ''}
                </Tag>
              )}
              <span style={{ marginLeft: 'auto', color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>
                📊 数据更新：2026-07-18
              </span>
            </div>
          </Header>

          {/* ===== 内容 ===== */}
          <Content style={{ padding: 16, background: '#F0F4F9', minHeight: 'calc(100vh - 60px)' }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/orgboard" element={<OrgBoard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/:id" element={<Profile />} />
              <Route path="/search" element={<Search />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/match" element={<Match />} />
              <Route path="/ask" element={<Ask />} />
              <Route path="/alerts" element={<AlertCenter />} />
            </Routes>
          </Content>
        </Layout>
      </OrgFilterContext.Provider>
    </ConfigProvider>
  )
}

export default App
