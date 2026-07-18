"""DeepSeek LLM 服务 — NL2SQL + 自然语言生成（稳健版）"""
import json
import re
from openai import OpenAI
from config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL

# ============================================================
# 数据库 Schema — 强调 SQLite 语法
# ============================================================
DB_SCHEMA = """
你是中国石化集团管理干部数据库的 SQL 查询助手。以下是数据库 schema（SQLite，当前年份 2026）：

【表: cadres - 管理干部基本信息】
  id INTEGER, name TEXT(姓名), gender TEXT(男/女), birth_date TEXT(YYYY-MM-DD),
  ethnicity TEXT, native_place TEXT(籍贯), political_status TEXT(中共党员/无党派人士/共青团员),
  party_join_date TEXT, work_start_date TEXT,
  current_position TEXT(现任职务), current_rank TEXT(主管/高级主管/部门副经理/部门经理/副总经理/总经理/集团领导),
  rank_level INTEGER(1主管2高级主管3部门副经理4部门经理5副总经理6总经理7集团领导),
  highest_education TEXT(含专业方向), professional_title TEXT(教授级高工/高级工程师/高级经济师等),
  department TEXT(集团公司总部/油气和新能源子集团/炼化销售和新材料子集团/支持和服务子集团/资本和金融子集团),
  status TEXT(在职/退休/调离)

【表: work_experiences - 工作履历】
  id, cadre_id, unit_name TEXT, position_name TEXT,
  start_date TEXT, end_date TEXT, node_type TEXT(入职/晋升/平调/挂职/培训/项目攻坚),
  is_current INTEGER(0/1), work_summary TEXT

【表: assessments - 年度考核】
  id, cadre_id, year INTEGER, dimension TEXT(德/能/勤/绩/廉),
  score REAL(0-100), level TEXT(优秀/称职/基本称职/不称职), comment TEXT
  德=职业操守, 能=专业能力, 勤=工作态度, 绩=业绩表现, 廉=合规廉洁

【表: rewards_punishments - 奖惩记录】
  id, cadre_id, rp_type TEXT(奖励/处分), level TEXT(国家级/省部级/集团级/公司级),
  title TEXT, rp_date TEXT, description TEXT

【表: relationships - 关联关系】
  id, cadre_id, related_cadre_id, relation_type TEXT(亲属/同乡/同事/校友/业务关联),
  relation_detail TEXT, risk_level TEXT(无风险/需关注), need_avoidance INTEGER(0/1)

【表: supervision_alerts - 监督预警】
  id, cadre_id, alert_type TEXT(安全生产/合规风险/经营风险/舆情风险/廉洁风险),
  alert_level TEXT(红/黄/绿), risk_score REAL, description TEXT,
  create_time TEXT, status TEXT(未核实/核实中/已销号)

【表: positions - 岗位信息】
  id, position_name TEXT, department TEXT, rank_level INTEGER,
  quota INTEGER(编制), filled_count INTEGER(已配), urgency TEXT(高/中/低), is_key_position INTEGER

【表: match_results - 人岗匹配】
  id, cadre_id, position_id, total_score REAL, dimension_scores_json TEXT,
  match_level TEXT(高度适配/基本适配/不足)

【SQLite 语法提示】
- 日期 TEXT 格式 'YYYY-MM-DD'，计算年龄：2026 - CAST(substr(birth_date,1,4) AS INTEGER)
- 模糊搜索：LIKE '%关键词%'
- 在职条件：WHERE status = '在职'
"""

# ============================================================
# Step 0: 意图识别 Prompt
# ============================================================
INTENT_PROMPT = """你是一个查询意图分类器。根据用户问题，判断意图类型。

类型定义：
- list_people: 用户想要具体的人员名单。关键词："有哪些人"、"谁是"、"列出"、"找出来"、"XX岁人员有哪些"、"哪些干部"、"查出"
- statistics: 用户想要统计数据/分布/比例。关键词："分布"、"结构"、"比例"、"占比"、"统计"、"排名"、"趋势"
- single_value: 用户只想要一个数字或简单事实。关键词："有多少"、"总数"、"平均"、"几个"、"多少人"
- chat: 闲聊、问候、感谢等非查询类问题

规则：
1. 如果问题中包含"有哪些"、"是谁"、"哪些人"、"列出"、"找出" → list_people
2. 如果问题中包含"分布"、"结构"、"比例"、"占比" → statistics
3. 如果问题单纯问数量/总数/平均值 → single_value
4. 只返回意图类型单词，不要任何其他文字

用户问题："""


# ============================================================
# Step 1 的 Prompt: 只生成 SQL
# ============================================================
SQL_PROMPT_TEMPLATE = """{schema}

你的任务：根据用户问题及其意图类型，生成一条可直接在 SQLite 执行的 SELECT 语句。

查询意图与 SQL 生成规则：
- 意图为 list_people（列出具体人员）：
  → SELECT name, department, current_rank, highest_education, birth_date, current_position FROM cadres WHERE ...
  → 必须包含人员姓名等身份字段，方便用户识别
  → 返回多条记录，用 LIMIT 限制

- 意图为 statistics（统计分布）：
  → SELECT 分组字段, COUNT(*) FROM cadres WHERE ... GROUP BY ...
  → 用于图表展示

- 意图为 single_value（单一数字/事实）：
  → SELECT COUNT(*) 或 SELECT AVG(...) 等聚合
  → 只返回一个值

通用要求：
- 只返回 SQL 语句本身，不要加任何解释、代码块标记
- 查询在职干部时务必加 WHERE status = '在职'
- 模糊搜索用 LIKE
- SQL 中不要包含注释
- 如果问题无法用 SQL 回答，返回：SKIP

用户意图：{intent}
用户问题：{question}"""

# ============================================================
# Step 3 的 Prompt: 基于结果生成回答 + 图表建议
# ============================================================
SUMMARY_PROMPT = """你是干部数据分析助手。根据用户问题和查询结果，生成简洁回答。

要求：返回 JSON（不要任何其他文字）：
{{"answer_text":"用2-3句话回答问题，专业简洁","chart_type":"bar","chart_title":"图表标题","x_key":"","y_key":""}}

chart_type 可选: bar, pie, line, none
x_key 是图表X轴（类别）对应的字段名
y_key 是图表Y轴（数值）对应的字段名
如果不适合做图，chart_type 填 "none"

用户问题：{question}
SQL: {sql}
查询结果：{results}"""


def get_client() -> OpenAI | None:
    if not DEEPSEEK_API_KEY or DEEPSEEK_API_KEY.startswith("sk-your"):
        print("[LLM] API Key 未配置")
        return None
    print(f"[LLM] 初始化客户端: model={DEEPSEEK_MODEL}, base_url={DEEPSEEK_BASE_URL}")
    return OpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)


def ask_llm(question: str) -> dict:
    """
    三步稳健流程：
    1. LLM 生成纯 SQL 文本 → 好解析
    2. 执行 SQL → 拿到真实数据
    3. LLM 基于数据生成回答 + 图表建议
    """
    client = get_client()
    if client is None:
        return {"sql": "", "answer_text": "请先配置 DeepSeek API Key", "chart_type": "none"}

    # ==== Step 1: 生成 SQL ====
    sql = _generate_sql(client, question)

    return {
        "sql": sql,
        "answer_text": "",   # Step 3 填充
        "chart_type": "none",
    }


def _recognize_intent(client: OpenAI, question: str) -> str:
    """Step 0: 识别用户查询意图"""
    try:
        response = client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=[{"role": "user", "content": INTENT_PROMPT + question}],
            temperature=0.0,
            max_tokens=20,
        )
        content = response.choices[0].message.content
        if content is None:
            return "statistics"
        intent = content.strip().lower()
        print(f"[LLM Step0] 意图识别: {intent}")
        if intent in ("list_people", "statistics", "single_value", "chat"):
            return intent
        return "statistics"
    except Exception as e:
        print(f"[LLM Step0] 意图识别失败: {e}")
        return "statistics"


def _generate_sql(client: OpenAI, question: str, retry_error: str = "", history: str = "", intent: str = "statistics") -> str:
    """生成 SQL，支持错误重试和对话历史"""
    prompt = SQL_PROMPT_TEMPLATE.format(schema=DB_SCHEMA, intent=intent, question=question)
    if history:
        prompt = prompt.rstrip() + f"\n\n【对话历史】\n{history}\n"
    if retry_error:
        prompt += f"\n\n【上一次 SQL 执行报错】\n{retry_error}\n请修正后重新生成 SQL，仍然只返回 SQL 语句："

    print(f"[LLM Step1] 请求 SQL 生成... intent={intent} question='{question[:80]}' retry={bool(retry_error)} history={bool(history)}")
    try:
        response = client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.05,
            max_tokens=1000,
        )
        content = response.choices[0].message.content
        if content is None:
            print("[LLM Step1] 返回为空")
            return ""
        content = content.strip()
        print(f"[LLM Step1] 原始返回 ({len(content)} chars): {content[:200]}")

        # 清洗：去掉可能的 markdown 代码块
        content = re.sub(r'^```(?:sql)?\s*\n?', '', content)
        content = re.sub(r'\n?```\s*$', '', content)
        content = content.strip()

        if content.upper() == "SKIP":
            print("[LLM Step1] 模型返回 SKIP")
            return ""
        if content.upper().startswith("SELECT"):
            return content

        # 尝试从文本中提取 SQL
        match = re.search(r'(SELECT\s+.+)', content, re.IGNORECASE | re.DOTALL)
        if match:
            sql = match.group(1).strip()
            print(f"[LLM Step1] 提取到 SQL: {sql[:150]}")
            return sql

        print(f"[LLM Step1] 未能提取 SQL")
        return ""
    except Exception as e:
        print(f"[LLM Step1] 异常: {type(e).__name__}: {e}")
        return ""


def generate_summary(sql: str, results: list, question: str) -> dict:
    """基于真实查询结果，让 LLM 生成回答 + 图表建议"""
    client = get_client()
    if client is None:
        return {"answer_text": "", "chart_type": "none"}

    data_str = json.dumps(results[:30], ensure_ascii=False, indent=0)
    prompt = SUMMARY_PROMPT.format(question=question, sql=sql, results=data_str)

    print(f"[LLM Step3] 请求摘要生成... results_count={len(results)}")
    try:
        response = client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=800,
        )
        content = response.choices[0].message.content
        if content is None:
            print("[LLM Step3] 返回为空")
            return {"answer_text": "", "chart_type": "none"}

        content = content.strip()
        print(f"[LLM Step3] 原始返回 ({len(content)} chars): {content[:200]}")
        content = re.sub(r'^```(?:json)?\s*\n?', '', content)
        content = re.sub(r'\n?```\s*$', '', content)

        result = json.loads(content)
        print(f"[LLM Step3] 解析成功: {result}")
        return result
    except json.JSONDecodeError as e:
        print(f"[LLM Step3] JSON 解析失败: {e}, content={content[:300]}")
        return {"answer_text": content[:300] if content else "", "chart_type": "none"}
    except Exception as e:
        print(f"[LLM Step3] 异常: {type(e).__name__}: {e}")
        return {"answer_text": "", "chart_type": "none"}


def generate_sql_with_retry(client: OpenAI, question: str) -> str:
    """生成 SQL，如果执行失败则重试一次"""
    sql = _generate_sql(client, question)
    if not sql or not sql.upper().startswith("SELECT"):
        return ""
    return sql
