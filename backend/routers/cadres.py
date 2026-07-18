"""干部 CRUD + 画像 API"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import distinct
from database import get_db
from models import Cadre, WorkExperience, Assessment, RewardPunishment, Relationship, SupervisionAlert
from schemas import (
    CadreBrief, CadreDetail, WorkExperienceOut, AssessmentOut,
    RewardPunishmentOut, RelationshipOut, SupervisionAlertOut,
    ProfileResponse, FiveDimensionScore, GrowthStats, RiskSummary,
)
from services.profile_service import (
    get_five_dimension, get_sub_scores, calc_growth_stats, calc_composite_score
)
from services.risk_service import calc_risk_summary

router = APIRouter(prefix="/api/cadres", tags=["干部管理"])


@router.get("", response_model=list[CadreBrief])
def list_cadres(
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=1, le=500),
    department: str = Query(None),
    min_rank: int = Query(None, description="最低职级层级"),
    max_rank: int = Query(None, description="最高职级层级"),
    keyword: str = Query(None),
    db: Session = Depends(get_db),
):
    """干部列表（分页+筛选）"""
    q = db.query(Cadre).filter(Cadre.status == "在职")
    if department:
        q = q.filter(Cadre.department == department)
    if min_rank is not None:
        q = q.filter(Cadre.rank_level >= min_rank)
    if max_rank is not None:
        q = q.filter(Cadre.rank_level <= max_rank)
    if keyword:
        q = q.filter(
            Cadre.name.contains(keyword) |
            Cadre.current_position.contains(keyword) |
            Cadre.department.contains(keyword)
        )
    return q.offset((page - 1) * page_size).limit(page_size).all()


@router.get("/{cadre_id}", response_model=CadreDetail)
def get_cadre(cadre_id: int, db: Session = Depends(get_db)):
    """干部详情"""
    return db.query(Cadre).filter(Cadre.id == cadre_id).first()


@router.get("/{cadre_id}/profile", response_model=ProfileResponse)
def get_profile(cadre_id: int, db: Session = Depends(get_db)):
    """干部全景画像"""
    cadre = db.query(Cadre).filter(Cadre.id == cadre_id).first()
    if not cadre:
        return None

    five = get_five_dimension(db, cadre_id)
    sub = get_sub_scores(db, cadre_id)
    growth = calc_growth_stats(db, cadre)
    risk = calc_risk_summary(db, cadre)

    # 近期考核
    assessments = (
        db.query(Assessment)
        .filter(Assessment.cadre_id == cadre_id)
        .order_by(Assessment.year.desc())
        .limit(15)
        .all()
    )

    # 履历
    experiences = (
        db.query(WorkExperience)
        .filter(WorkExperience.cadre_id == cadre_id)
        .order_by(WorkExperience.start_date.desc())
        .all()
    )

    # 奖惩
    rps = (
        db.query(RewardPunishment)
        .filter(RewardPunishment.cadre_id == cadre_id)
        .order_by(RewardPunishment.rp_date.desc())
        .all()
    )

    # 关系
    rels = db.query(Relationship).filter(Relationship.cadre_id == cadre_id).all()
    rel_outs = []
    for r in rels:
        related = db.query(Cadre).filter(Cadre.id == r.related_cadre_id).first()
        rel_outs.append(RelationshipOut(
            id=r.id,
            cadre_id=r.cadre_id,
            related_cadre_id=r.related_cadre_id,
            related_cadre_name=related.name if related else "",
            relation_type=r.relation_type,
            relation_detail=r.relation_detail,
            risk_level=r.risk_level,
            need_avoidance=r.need_avoidance,
        ))

    # 预警
    alerts = (
        db.query(SupervisionAlert)
        .filter(SupervisionAlert.cadre_id == cadre_id)
        .order_by(SupervisionAlert.create_time.desc())
        .all()
    )

    return ProfileResponse(
        cadre=CadreDetail.model_validate(cadre),
        five_dimension=FiveDimensionScore(**five),
        sub_scores=sub,
        growth=GrowthStats(**growth),
        recent_assessments=[AssessmentOut.model_validate(a) for a in assessments],
        experiences=[WorkExperienceOut.model_validate(e) for e in experiences],
        rewards_punishments=[RewardPunishmentOut.model_validate(r) for r in rps],
        relationships=rel_outs,
        alerts=[SupervisionAlertOut.model_validate(a) for a in alerts],
        risk=RiskSummary(**risk),
    )


@router.get("/{cadre_id}/timeline", response_model=list[WorkExperienceOut])
def get_timeline(cadre_id: int, db: Session = Depends(get_db)):
    """职业成长轨迹"""
    exps = (
        db.query(WorkExperience)
        .filter(WorkExperience.cadre_id == cadre_id)
        .order_by(WorkExperience.start_date)
        .all()
    )
    return [WorkExperienceOut.model_validate(e) for e in exps]


