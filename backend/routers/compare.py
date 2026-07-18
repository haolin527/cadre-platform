"""干部比对 API"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from schemas import CompareRequest, CompareResponse, CompareItem, CadreBrief, FiveDimensionScore
from services.compare_service import compare_cadres

router = APIRouter(prefix="/api/compare", tags=["干部比对"])


@router.post("", response_model=CompareResponse)
def compare(request: CompareRequest, db: Session = Depends(get_db)):
    """多人多维度比对"""
    items = compare_cadres(db, request.cadre_ids)
    if not items:
        return CompareResponse(items=[])

    result = []
    for item in items:
        c = item["cadre"]
        result.append(CompareItem(
            cadre=CadreBrief.model_validate(c),
            five_dimension=FiveDimensionScore(**item["five_dimension"]),
            composite_score=item["composite_score"],
            advantages=item["advantages"],
            weaknesses=item["weaknesses"],
        ))
    return CompareResponse(items=result)
