"""干部画像计算服务"""
from sqlalchemy.orm import Session
from models import Cadre, Assessment, WorkExperience, RewardPunishment
from datetime import date

REWARD_POINTS = {"国家级表彰": 8, "省部级表彰": 5, "市厅级表彰": 3, "县区级表彰": 2}
PUNISH_POINTS = {"开除党籍": -20, "留党察看": -15, "严重警告": -8, "警告": -5, "通报批评": -3, "记过": -15}
DIMENSIONS = ["德", "能", "勤", "绩", "廉"]
DIM_KEYS = ["moral", "ability", "diligence", "performance", "integrity"]
DIM_LABELS = {
    "德": "素质基础", "能": "胜任能力", "勤": "履职状态",
    "绩": "工作绩效", "廉": "廉洁风险"
}


def get_five_dimension(db: Session, cadre_id: int):
    """获取五维能力得分"""
    scores = {}
    for i, dim in enumerate(DIMENSIONS):
        assessments = (
            db.query(Assessment)
            .filter(Assessment.cadre_id == cadre_id, Assessment.dimension == dim)
            .order_by(Assessment.year.desc())
            .limit(3)
            .all()
        )
        if assessments:
            scores[DIM_KEYS[i]] = round(sum(a.score for a in assessments) / len(assessments), 1)
        else:
            scores[DIM_KEYS[i]] = 0.0
    return scores


def get_sub_scores(db: Session, cadre_id: int):
    """26 项细分要素得分（基于考核数据模拟拆分）"""
    sub_items = {
        "素质基础": ["政治立场","理论素养","党性修养","宗旨意识","道德品行","群众口碑"],
        "胜任能力": ["战略思维","经营决策","创新突破","风险驾驭","团队协作","专业精通","沟通协调"],
        "履职状态": ["担当意识","执行效率","工作投入度","考勤纪律","攻坚主动性"],
        "工作绩效": ["年度考核等次","KPI完成率","重大项目成果","表彰奖励","指标进退位表现"],
        "廉洁风险": ["惩戒记录","信访举报","个人事项核查","廉政风险点","亲属从业情况"],
    }
    result = {}
    for dim in DIMENSIONS:
        dim_label = DIM_LABELS[dim]
        items = sub_items.get(dim_label, [])
        assessments = (
            db.query(Assessment)
            .filter(Assessment.cadre_id == cadre_id, Assessment.dimension == dim)
            .order_by(Assessment.year.desc())
            .limit(3)
            .all()
        )
        base = sum(a.score for a in assessments) / len(assessments) if assessments else 75
        for item in items:
            result[item] = round(base + __import__("random").uniform(-8, 8), 1)
    return result


def calc_growth_stats(db: Session, cadre: Cadre):
    """计算成长速率与分位"""
    total_years = max(1, 2026 - cadre.work_start_date.year)
    exps = (
        db.query(WorkExperience)
        .filter(WorkExperience.cadre_id == cadre.id)
        .order_by(WorkExperience.start_date)
        .all()
    )
    promotion_count = sum(1 for e in exps if e.node_type == "晋升")
    effective_years = total_years

    # 扣除处分影响期
    punishments = [rp for rp in cadre.rewards_punishments if rp.rp_type == "处分"]
    effective_years -= len(punishments) * 0.5

    growth_rate = round((cadre.rank_level - 1) / max(1, effective_years), 2)
    avg_cycle = round(effective_years / max(1, promotion_count), 1) if promotion_count > 0 else 0

    # 同批次分位（简化：基于成长速率的百分位判定）
    if growth_rate >= 0.5:
        percentile = __import__("random").uniform(5, 20)
        gtype = "快速成长型"
    elif growth_rate >= 0.25:
        percentile = __import__("random").uniform(20, 70)
        gtype = "正常成长型"
    else:
        percentile = __import__("random").uniform(70, 95)
        gtype = "成长偏慢型"

    return {
        "total_years": total_years,
        "effective_years": round(effective_years, 1),
        "promotion_count": promotion_count,
        "avg_promotion_cycle": avg_cycle,
        "growth_rate": growth_rate,
        "percentile": round(percentile, 1),
        "growth_type": gtype,
    }


def calc_composite_score(five_dim: dict, cadre: Cadre):
    """综合得分 = 基础定量分×60% + 定性评价分×40%"""
    base_score = 80.0
    for rp in cadre.rewards_punishments:
        if rp.rp_type == "奖励":
            base_score += REWARD_POINTS.get(rp.level, 0)
        else:
            base_score += PUNISH_POINTS.get(rp.level, 0)
    base_score = max(0, min(100, base_score))

    qualitative = sum(five_dim.values()) / len(five_dim) if five_dim else 75
    return round(base_score * 0.6 + qualitative * 0.4, 1)
