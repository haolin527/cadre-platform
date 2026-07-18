# 中国石化 · 干部智慧管理大数据平台

> 基于 React + FastAPI + ECharts 的央企干部管理全栈 Demo，覆盖干部画像、搜索、比对、匹配、智能问数、监督预警七大模块。

---

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | React 18 + TypeScript + Ant Design 5 | SPA 单页应用 |
| 图表 | ECharts 5 + echarts-for-react | 饼图/柱状图/雷达/热力图/桑基图/仪表盘 |
| 后端 | Python FastAPI + SQLAlchemy | RESTful API |
| 数据库 | SQLite | 零配置即开即用 |
| AI | DeepSeek API | NL2SQL 智能问数 |
| 构建 | Vite 6 | 极速开发体验 |

## 项目结构

```
cadre-platform/
├── backend/
│   ├── main.py              # FastAPI 入口
│   ├── database.py          # SQLAlchemy 引擎
│   ├── models.py            # 10 张数据表
│   ├── schemas.py           # Pydantic 模型
│   ├── seed_data.py         # Mock 数据生成（400人/12000+条）
│   ├── config.py            # DeepSeek API Key 配置
│   ├── routers/             # 6 个 API 路由模块
│   └── services/            # 画像/匹配/比对/风险/LLM 服务
├── frontend/
│   └── src/
│       ├── App.tsx          # 7 模块导航 + 组织筛选器
│       ├── pages/           # 7 个页面模块
│       │   ├── Dashboard/   # 总览大屏
│       │   ├── OrgBoard/    # 组织驾驶舱
│       │   ├── Profile/     # 干部画像
│       │   ├── Search/      # 搜索及对比
│       │   ├── Match/       # 人岗匹配
│       │   ├── Ask/         # 智能问数
│       │   └── AlertCenter/ # 监督预警
│       └── components/      # 共享组件
└── README.md
```

## 快速启动

### 1. 克隆项目

```bash
git clone <repo-url>
cd cadre-platform
```

### 2. 安装依赖

```bash
# 后端
cd backend
pip install -r requirements.txt

# 前端
cd ../frontend
npm install
```

### 3. 生成数据

```bash
cd backend
python seed_data.py
```

### 4. 配置 DeepSeek API Key（可选）

编辑 `backend/config.py`，填入你的 API Key：

```python
DEEPSEEK_API_KEY = "sk-your-key-here"
```

> 不配置也可正常使用，智能问数模块会降级为提示模式。

### 5. 启动服务

```bash
# 终端 1: 启动后端
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8002

# 终端 2: 启动前端
cd frontend
npm run dev
```

浏览器打开 `http://localhost:5173`

## 七大模块

| 模块 | 功能 | 亮点 |
|------|------|------|
| 📊 总览大屏 | 干部分布/效能/热力/词云/桑基图 | 多子集团横向对比 |
| 🏢 组织驾驶舱 | 年龄结构/专业覆盖/职数配备/效能排名 | 业务板块对比+诊断 |
| 👤 干部画像 | 五维雷达/成长轨迹/五缘关系/风险监督 | 一键导出/智能分析 |
| 🔍 搜索及对比 | 语义搜索+多维筛选+雷达叠加对比 | API 对接后端数据 |
| 🎯 人岗匹配 | 动态权重+匹配排名+继任梯队 | 一票否决+加权算法 |
| 💬 智能问数 | NL2SQL+图表自动生成+五因素归因 | DeepSeek 大模型驱动 |
| 🛡️ 监督预警 | 四维监测+预警趋势+明细下钻 | 红黄绿三色预警 |

## 数据规模

- **管理干部**: 400 人
- **组织架构**: 集团总部 + 4 个子集团 × 4 业务板块
- **职级体系**: 7 级（主管→集团领导）
- **总记录**: 12,000+ 条（含履历/考核/奖惩/关系/预警）

## API 文档

启动后端后访问 `http://localhost:8002/docs` 查看 Swagger 文档。
