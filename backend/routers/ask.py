"""智能问数 API — 接入 DeepSeek 大模型实现 NL2SQL（三步稳健版 + 会话记忆）"""
import re
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import get_db
from schemas import AskRequest, AskResponse
from services.llm_service import (
    get_client, _generate_sql, generate_summary, _recognize_intent
)
from config import DEEPSEEK_API_KEY

router = APIRouter(prefix="/api/ask", tags=["智能问数"])

FORBIDDEN_SQL = ["DROP", "DELETE", "UPDATE", "INSERT", "ALTER", "CREATE", "TRUNCATE", "REPLACE"]

# ============================================================
# 会话记忆存储（内存中，重启丢失）
# ============================================================
conversations: dict[str, list[dict]] = {}
MAX_HISTORY = 10  # 每个会话最多保留最近 10 轮对话


def _get_history(session_id: str) -> str:
    """组装对话历史文本"""
    msgs = conversations.get(session_id, [])
    if not msgs:
        return ""
    lines = []
    for m in msgs[-MAX_HISTORY:]:
        role = "用户" if m["role"] == "user" else "系统"
        lines.append(f"{role}: {m['content'][:200]}")
    return "\n".join(lines)


def _save_turn(session_id: str, question: str, answer: str):
    """保存一轮对话"""
    if session_id not in conversations:
        conversations[session_id] = []
    conversations[session_id].append({"role": "user", "content": question})
    conversations[session_id].append({"role": "assistant", "content": answer})
    # 只保留最近 N 轮
    if len(conversations[session_id]) > MAX_HISTORY * 2:
        conversations[session_id] = conversations[session_id][-MAX_HISTORY * 2:]


def _is_safe_sql(sql: str) -> bool:
    upper = sql.strip().upper()
    for kw in FORBIDDEN_SQL:
        if re.search(rf'\b{kw}\b', upper):
            return False
    return upper.startswith("SELECT")


def _execute_sql(db: Session, sql: str) -> tuple[list[dict], str | None]:
    if not sql or not _is_safe_sql(sql):
        return [], "SQL 为空或包含危险操作"
    try:
        result = db.execute(text(sql))
        columns = list(result.keys())
        rows = result.fetchall()
        return [dict(zip(columns, row)) for row in rows], None
    except Exception as e:
        return [], str(e)


def _infer_chart_data(rows: list[dict], chart_info: dict) -> dict | None:
    chart_type = chart_info.get("chart_type", "none")
    if chart_type == "none" or not rows:
        return None
    x_key = chart_info.get("x_key", "")
    y_key = chart_info.get("y_key", "")
    if not x_key or x_key not in rows[0]:
        for k, v in rows[0].items():
            if isinstance(v, str):
                x_key = k
                break
    if not y_key or y_key not in rows[0]:
        for k, v in rows[0].items():
            if isinstance(v, (int, float)) and k != x_key:
                y_key = k
                break
    if not x_key or not y_key:
        return None
    return {
        "title": chart_info.get("chart_title", "查询结果"),
        "categories": [str(r.get(x_key, "")) for r in rows],
        "values": [r.get(y_key, 0) if isinstance(r.get(y_key), (int, float)) else 0 for r in rows],
        "name": y_key,
    }


@router.post("", response_model=AskResponse)
def ask_question(request: AskRequest, db: Session = Depends(get_db)):
    question = request.question.strip()
    session_id = request.session_id or "default"

    # ── 检查 API Key ──
    if not DEEPSEEK_API_KEY or DEEPSEEK_API_KEY.startswith("sk-your"):
        return AskResponse(
            question=question, answer_type="text",
            answer_text="⚠️ 请先在 backend/config.py 中配置 DEEPSEEK_API_KEY",
            source="系统提示"
        )

    client = get_client()
    if client is None:
        return AskResponse(
            question=question, answer_type="text",
            answer_text="⚠️ DeepSeek 客户端初始化失败",
            source="系统提示"
        )

    # ── 获取对话历史 ──
    history = _get_history(session_id)

    # ── Step 0: 意图识别 ──
    intent = _recognize_intent(client, question)

    # ── Step 1: LLM 生成 SQL（传入意图+历史） ──
    print(f"\n{'='*60}")
    print(f"[Ask] session={session_id[:12]}... intent={intent} question='{question[:100]}' history_msgs={len(conversations.get(session_id,[]))}")
    sql = _generate_sql(client, question, history=history, intent=intent)
    print(f"[Ask] SQL: {(sql or '(空)')[:200]}")

    if not sql:
        return AskResponse(
            question=question, answer_type="text",
            answer_text="抱歉，我无法将您的问题转化为数据库查询。请尝试换一种问法，例如：\n• 全市共有多少在职干部？\n• 各学历层次干部分布如何？\n• 当前红色预警有多少条？",
            source="DeepSeek NL2SQL"
        )

    # ── Step 2: 执行 SQL + 失败重试 ──
    rows, error = _execute_sql(db, sql)
    print(f"[Ask] 执行结果: {len(rows)} rows, error={error}")

    if error and rows == []:
        retry_sql = _generate_sql(client, question, retry_error=error, history=history, intent=intent)
        if retry_sql and retry_sql != sql:
            print(f"[Ask] 重试 SQL: {retry_sql[:150]}")
            rows, error2 = _execute_sql(db, retry_sql)
            if error2 is None:
                sql = retry_sql
                error = None
            else:
                print(f"[Ask] 重试也失败: {error2}")

    if error and rows == []:
        _save_turn(session_id, question, f"SQL 执行失败: {error}")
        return AskResponse(
            question=question, answer_type="text",
            answer_text=f"SQL 执行失败：{error}\n\n```sql\n{sql}\n```",
            source="DeepSeek NL2SQL"
        )

    # ── Step 3: LLM 基于数据生成摘要 ──
    summary = generate_summary(sql, rows, question)
    answer_text = summary.get("answer_text", "")
    chart_info = summary if summary else {"chart_type": "none"}

    if not answer_text:
        answer_text = f"查询完成，共返回 {len(rows)} 条结果。"

    # ── 构造响应（意图驱动输出格式）──
    chart_data = _infer_chart_data(rows, chart_info)
    chart_type = chart_info.get("chart_type", "none")

    # 意图决定默认输出格式
    if intent == "list_people":
        answer_type = "table"          # 找人 → 表格列出
        chart_data = None              # 不画图
    elif intent == "single_value":
        answer_type = "text"           # 单个数字 → 纯文本
        chart_data = None
    elif intent == "statistics":
        if chart_data:
            answer_type = "chart"      # 统计 → 优先图表
        else:
            answer_type = "table"
    else:
        if rows and chart_data:
            answer_type = "chart"
        elif rows:
            answer_type = "table"
        else:
            answer_type = "text"

    # ── 保存对话历史 ──
    _save_turn(session_id, question, answer_text)

    return AskResponse(
        question=question,
        answer_type=answer_type,
        answer_text=answer_text,
        chart_type=chart_type if chart_data else "none",
        chart_data=chart_data,
        table_data=rows[:30] if rows and answer_type == "table" else None,
        source="DeepSeek 大模型 NL2SQL"
    )
