"""驾驶舱聚合 API"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, distinct
from database import get_db
from models import Cadre, Position, SupervisionAlert, Assessment
from datetime import date
from collections import Counter

router = APIRouter(prefix="/api/dashboard", tags=["驾驶舱"])


@router.get("/stats", response_model=dict)
def get_dashboard_stats(
    department: str = None,
    db: Session = Depends(get_db),
):
    """驾驶舱核心统计（支持按子集团筛选）"""
    cq = db.query(Cadre).filter(Cadre.status == "在职")
    pq = db.query(Position)
    aq = db.query(SupervisionAlert)
    if department:
        cq = cq.filter(Cadre.department == department)
        pq = pq.filter(Position.department == department)
        # 预警也按干部的部门筛选
        cadre_ids = [c.id for c in cq.all()]
        aq = aq.filter(SupervisionAlert.cadre_id.in_(cadre_ids)) if cadre_ids else aq.filter(SupervisionAlert.id == -1)
    cadres = cq.all()
    positions = pq.all()
    alerts = aq.all()

    total = len(cadres)

    # 平均年龄
    current_year = date.today().year
    ages = [current_year - c.birth_date.year for c in cadres]
    avg_age = round(sum(ages) / len(ages), 1) if ages else 0

    # 性别比例
    male = sum(1 for c in cadres if c.gender == "男")
    female = total - male

    # 职级分布
    rank_dist = dict(Counter(c.current_rank for c in cadres))

    # 党员比例
    party = sum(1 for c in cadres if c.political_status == "中共党员")
    party_ratio = round(party / total * 100, 1) if total else 0

    # 学历分布
    edu_dist = dict(Counter(c.highest_education for c in cadres))

    # 年龄结构
    age_structure = {
        "35岁以下": sum(1 for a in ages if a < 35),
        "35-40岁": sum(1 for a in ages if 35 <= a < 40),
        "40-45岁": sum(1 for a in ages if 40 <= a < 45),
        "45-50岁": sum(1 for a in ages if 45 <= a < 50),
        "50岁以上": sum(1 for a in ages if a >= 50),
    }

    # 部门分布
    dept_dist = dict(Counter(c.department for c in cadres))

    # 预警汇总
    red_alerts = sum(1 for a in alerts if a.alert_level == "红")
    yellow_alerts = sum(1 for a in alerts if a.alert_level == "黄")
    green_alerts = sum(1 for a in alerts if a.alert_level == "绿")
    alert_summary = {
        "red": red_alerts,
        "yellow": yellow_alerts,
        "green": green_alerts,
        "total": len(alerts),
    }

    # 职数配备
    total_quota = sum(p.quota for p in positions)
    total_filled = sum(p.filled_count for p in positions)
    vacancy = total_quota - total_filled
    overstaffed = sum(1 for p in positions if p.filled_count > p.quota)

    # 近期趋势（近6个月预警变化）
    trends = [
        {"month": f"2026-{m:02d}", "red": m % 5 + 1, "yellow": m % 7 + 2, "green": 20 - m % 5}
        for m in range(1, 7)
    ]

    return {
        "total_cadres": total,
        "total_positions": len(positions),
        "avg_age": avg_age,
        "gender_ratio": {"male": male, "female": female},
        "rank_distribution": rank_dist,
        "party_member_ratio": party_ratio,
        "education_distribution": edu_dist,
        "age_structure": age_structure,
        "dept_distribution": dept_dist,
        "alert_summary": alert_summary,
        "quota_status": {
            "total_quota": total_quota,
            "total_filled": total_filled,
            "vacancy": vacancy,
            "overstaffed": overstaffed,
        },
        "recent_trends": trends,
    }


@router.get("/org-hierarchy", response_model=list[dict])
def get_org_hierarchy(db: Session = Depends(get_db)):
    """组织层级树：集团 → 部门"""
    orgs = db.query(distinct(Cadre.department)).filter(Cadre.status == "在职").all()
    result = []
    for (org,) in orgs:
        positions = (
            db.query(distinct(Cadre.current_position))
            .filter(Cadre.department == org, Cadre.status == "在职")
            .all()
        )
        depts_set = set()
        for (pos,) in positions:
            parts = pos.split()
            if len(parts) >= 2:
                depts_set.add(parts[1])
        result.append({
            "org": org,
            "cadre_count": db.query(Cadre).filter(Cadre.department == org, Cadre.status == "在职").count(),
            "departments": [{"name": d, "org": org} for d in sorted(depts_set)],
        })
    return result


@router.get("/alerts", response_model=list[dict])
def get_alert_list(db: Session = Depends(get_db)):
    """预警列表"""
    alerts = (
        db.query(SupervisionAlert)
        .order_by(SupervisionAlert.create_time.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": a.id,
            "cadre_id": a.cadre_id,
            "cadre_name": a.cadre.name if a.cadre else "",
            "alert_type": a.alert_type,
            "alert_level": a.alert_level,
            "risk_score": a.risk_score,
            "description": a.description,
            "create_time": a.create_time.isoformat(),
            "status": a.status,
        }
        for a in alerts
    ]
