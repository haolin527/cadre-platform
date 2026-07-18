"""风险预警计算服务"""
from sqlalchemy.orm import Session
from models import Cadre, SupervisionAlert, RewardPunishment


def calc_risk_summary(db: Session, cadre: Cadre):
    """计算综合风险指数"""
    # 信访举报得分
    alerts = db.query(SupervisionAlert).filter(
        SupervisionAlert.cadre_id == cadre.id
    ).all()
    petition_alerts = [a for a in alerts if a.alert_type == "廉政风险"]
    petition_score = min(40, len(petition_alerts) * 10)

    # 惩戒记录得分
    discipline_score = 0.0
    for rp in cadre.rewards_punishments:
        if rp.rp_type == "处分":
            level_scores = {"警告": 20, "严重警告": 35, "记过": 60}
            discipline_score = max(discipline_score, level_scores.get(rp.level, 0))
    discipline_score = min(60, discipline_score)

    # 个人事项（模拟）
    declaration_score = 0.0
    from random import Random
    rng = Random(cadre.id)
    if rng.random() < 0.15:
        declaration_score = rng.choice([15, 30])

    # 舆情表现
    sentiment_alerts = [a for a in alerts if a.alert_type == "舆情表现"]
    sentiment_score = min(30, len(sentiment_alerts) * 10)

    # 综合风险指数
    risk_index = round(
        petition_score * 0.3 +
        discipline_score * 0.4 +
        declaration_score * 0.2 +
        sentiment_score * 0.1, 1
    )

    # 三色预警
    if risk_index >= 60:
        level = "红"
    elif risk_index >= 30:
        level = "黄"
    else:
        level = "绿"

    return {
        "overall_level": level,
        "overall_score": risk_index,
        "petition_score": petition_score,
        "discipline_score": discipline_score,
        "declaration_score": declaration_score,
        "sentiment_score": sentiment_score,
    }
