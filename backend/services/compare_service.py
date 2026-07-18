"""干部比对分析服务"""
from sqlalchemy.orm import Session
from models import Cadre
from services.profile_service import get_five_dimension, calc_composite_score


def compare_cadres(db: Session, cadre_ids: list[int]):
    """多人多维度比对"""
    cadres = db.query(Cadre).filter(Cadre.id.in_(cadre_ids)).all()
    if len(cadres) < 2:
        return None

    items = []
    all_scores = {}
    for c in cadres:
        five = get_five_dimension(db, c.id)
        composite = calc_composite_score(five, c)
        all_scores[c.id] = five

        items.append({
            "cadre": c,
            "five_dimension": five,
            "composite_score": composite,
            "advantages": [],
            "weaknesses": [],
        })

    # 识别优劣势
    dim_keys = ["moral", "ability", "diligence", "performance", "integrity"]
    dim_labels = {
        "moral": "素质基础", "ability": "胜任能力", "diligence": "履职状态",
        "performance": "工作绩效", "integrity": "廉洁风险"
    }
    for item in items:
        for dk in dim_keys:
            score = item["five_dimension"].get(dk, 0)
            # 找该维度的最高分
            max_score = max(s.get(dk, 0) for s in all_scores.values())
            if score >= 85 and score >= max_score - 2:
                item["advantages"].append(dim_labels[dk])
            elif score < 70:
                item["weaknesses"].append(dim_labels[dk])

    # 按综合得分排序
    items.sort(key=lambda x: x["composite_score"], reverse=True)
    return items
