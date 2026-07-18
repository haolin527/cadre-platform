"""人岗匹配算法服务"""
import math
from sqlalchemy.orm import Session
from models import Cadre, Position, PositionRequirement, Assessment


def calc_match(db: Session, position_id: int, cadre_ids: list[int] = None,
               weight_adj: dict = None):
    """
    人岗匹配计算 — 五步流程：
    1. 一票否决前置校验
    2. 指标归一化
    3. 加权求和
    4. 动态权重校准
    5. 等级判定
    """
    if weight_adj is None:
        weight_adj = {}

    position = db.query(Position).filter(Position.id == position_id).first()
    if not position:
        return None

    reqs = db.query(PositionRequirement).filter(
        PositionRequirement.position_id == position_id
    ).all()

    if not reqs:
        return None

    # 默认权重
    dims = [r.dimension for r in reqs]
    weights = {r.dimension: r.weight for r in reqs}

    if cadre_ids is None:
        cadre_ids = [c.id for c in db.query(Cadre).filter(Cadre.status == "在职").all()]

    results = []
    all_cadres = db.query(Cadre).filter(Cadre.id.in_(cadre_ids)).all()

    for cadre in all_cadres:
        # Step 1: 一票否决
        has_major_punish = False
        for rp in cadre.rewards_punishments:
            if rp.rp_type == "处分" and rp.level in ("开除党籍", "留党察看"):
                has_major_punish = True
                break
        if has_major_punish:
            continue

        # Step 2: 指标归一化得分
        scores = {}
        for dim in dims:
            scores[dim] = _calc_dimension_score(db, cadre, dim)
            scores[dim] = min(100, max(0, scores[dim]))

        # Step 3: 基础匹配度
        base_match = sum(scores.get(dim, 0) * weights.get(dim, 0.2) for dim in dims)
        base_match = round(base_match, 1)

        # Step 4: 动态权重校准（简化版）
        adj_total = 0
        for dim in dims:
            adj = weight_adj.get(dim, 1.0)
            adj_total += weights.get(dim, 0.2) * adj
        adj_total = max(0.01, adj_total)

        final_match = 0
        for dim in dims:
            adj = weight_adj.get(dim, 1.0)
            w = (weights.get(dim, 0.2) * adj) / adj_total
            final_match += scores.get(dim, 0) * w
        final_match = round(final_match, 1)

        # Step 5: 等级判定
        if final_match >= 85:
            level = "高度适配"
            rec = f"该同志综合素质优秀，各维度匹配度高，强烈推荐作为{position.position_name}候选人。"
        elif final_match >= 70:
            level = "基本适配"
            rec = f"该同志基本符合{position.position_name}要求，部分维度存在提升空间，建议纳入备选。"
        else:
            level = "不足"
            rec = f"暂不推荐进入本轮选任，建议针对性培养后再评估。"

        results.append({
            "cadre": cadre,
            "total_score": final_match,
            "dimension_scores": scores,
            "match_level": level,
            "recommendation": rec,
        })

    results.sort(key=lambda x: x["total_score"], reverse=True)
    return results


def _calc_dimension_score(db: Session, cadre: Cadre, dim: str) -> float:
    """计算单个维度的归一化得分"""
    dim_map = {
        "学历专业": _score_education,
        "任职经历": _score_experience,
        "能力素质": _score_ability,
        "性格特质": _score_personality,
        "工作绩效": _score_performance,
    }
    fn = dim_map.get(dim, lambda db, c: 75.0)
    return fn(db, cadre)


def _score_education(db: Session, cadre: Cadre) -> float:
    edu_scores = {"博士研究生": 95, "硕士研究生": 85, "大学本科": 70, "大学专科": 55}
    return edu_scores.get(cadre.highest_education, 60)


def _score_experience(db: Session, cadre: Cadre) -> float:
    years = 2026 - cadre.work_start_date.year
    return min(100, 50 + years * 3)


def _score_ability(db: Session, cadre: Cadre) -> float:
    assessments = (
        db.query(Assessment)
        .filter(Assessment.cadre_id == cadre.id, Assessment.dimension == "能")
        .order_by(Assessment.year.desc())
        .limit(3)
        .all()
    )
    if not assessments:
        return 65 + cadre.rank_level * 5
    return sum(a.score for a in assessments) / len(assessments)


def _score_personality(db: Session, cadre: Cadre) -> float:
    return 70 + cadre.rank_level * 4 + (5 if cadre.gender == "女" else 0)


def _score_performance(db: Session, cadre: Cadre) -> float:
    assessments = (
        db.query(Assessment)
        .filter(Assessment.cadre_id == cadre.id, Assessment.dimension == "绩")
        .order_by(Assessment.year.desc())
        .limit(3)
        .all()
    )
    if not assessments:
        return 70
    return sum(a.score for a in assessments) / len(assessments)
