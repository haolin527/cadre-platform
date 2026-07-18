"""人岗匹配 API"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Position, MatchResult, Cadre
from schemas import (
    MatchRequest, MatchResponse, MatchItem, CadreBrief
)
from services.match_service import calc_match

router = APIRouter(prefix="/api/match", tags=["人岗匹配"])


@router.get("/positions", response_model=list[dict])
def list_positions(db: Session = Depends(get_db)):
    """岗位列表"""
    positions = db.query(Position).all()
    return [
        {
            "id": p.id,
            "position_name": p.position_name,
            "department": p.department,
            "rank_level": p.rank_level,
            "quota": p.quota,
            "filled_count": p.filled_count,
            "urgency": p.urgency,
            "is_key_position": p.is_key_position,
        }
        for p in positions
    ]


@router.post("", response_model=MatchResponse)
def match_cadre_to_position(request: MatchRequest, db: Session = Depends(get_db)):
    """人岗匹配计算"""
    position = db.query(Position).filter(Position.id == request.position_id).first()
    if not position:
        return MatchResponse(position_id=0, position_name="", results=[])

    weight_adj = {
        "学历专业": request.weight_education,
        "任职经历": request.weight_experience,
        "能力素质": request.weight_ability,
        "性格特质": request.weight_personality,
        "工作绩效": request.weight_performance,
    }

    results = calc_match(
        db, request.position_id,
        cadre_ids=request.cadre_ids,
        weight_adj=weight_adj
    )

    if not results:
        return MatchResponse(
            position_id=position.id,
            position_name=position.position_name,
            results=[]
        )

    match_items = []
    for r in results:
        c = r["cadre"]
        match_items.append(MatchItem(
            cadre=CadreBrief.model_validate(c),
            total_score=r["total_score"],
            dimension_scores=r["dimension_scores"],
            match_level=r["match_level"],
            recommendation=r["recommendation"],
        ))

    return MatchResponse(
        position_id=position.id,
        position_name=position.position_name,
        results=match_items
    )


@router.get("/history/{cadre_id}", response_model=list[dict])
def get_match_history(cadre_id: int, db: Session = Depends(get_db)):
    """干部匹配历史"""
    results = (
        db.query(MatchResult)
        .filter(MatchResult.cadre_id == cadre_id)
        .order_by(MatchResult.total_score.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "position_id": r.position_id,
            "position_name": r.position.position_name if r.position else "",
            "total_score": r.total_score,
            "dimension_scores": r.dimension_scores_json,
            "match_level": r.match_level,
            "recommendation": r.recommendation,
        }
        for r in results
    ]
