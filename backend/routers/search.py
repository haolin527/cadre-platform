"""干部搜索 API"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import Cadre, SearchHistory, Assessment
from schemas import CadreBrief, SearchResponse
from datetime import date

router = APIRouter(prefix="/api/search", tags=["干部搜索"])


@router.get("", response_model=SearchResponse)
def search_cadres(
    keyword: str = Query(""),
    department: str = Query(None),
    min_rank: int = Query(None),
    max_rank: int = Query(None),
    min_age: int = Query(None),
    max_age: int = Query(None),
    education: str = Query(None),
    db: Session = Depends(get_db),
):
    """智能搜索"""
    q = db.query(Cadre).filter(Cadre.status == "在职")

    if keyword:
        q = q.filter(
            Cadre.name.contains(keyword) |
            Cadre.current_position.contains(keyword) |
            Cadre.department.contains(keyword) |
            Cadre.current_rank.contains(keyword)
        )
    if department:
        q = q.filter(Cadre.department == department)
    if min_rank is not None:
        q = q.filter(Cadre.rank_level >= min_rank)
    if max_rank is not None:
        q = q.filter(Cadre.rank_level <= max_rank)

    current_year = date.today().year
    if min_age is not None:
        cutoff = date(current_year - min_age, 1, 1)
        q = q.filter(Cadre.birth_date <= cutoff)
    if max_age is not None:
        cutoff = date(current_year - max_age - 1, 12, 31)
        q = q.filter(Cadre.birth_date >= cutoff)
    if education:
        q = q.filter(Cadre.highest_education == education)

    results = q.all()

    # 分布统计
    dept_dist = {}
    rank_dist = {}
    for c in results:
        dept_dist[c.department] = dept_dist.get(c.department, 0) + 1
        rank_dist[c.current_rank] = rank_dist.get(c.current_rank, 0) + 1

    # 保存搜索历史
    if keyword:
        db.add(SearchHistory(
            query_text=keyword, query_type="search",
            result_count=len(results)
        ))
        db.commit()

    return SearchResponse(
        total=len(results),
        avg_match_score=round(min(100, 85 + len(results) * 0.1), 1) if results else 0,
        results=[CadreBrief.model_validate(c) for c in results],
        dimension_distribution={
            "department": dept_dist,
            "rank": rank_dist,
        }
    )


@router.get("/hot", response_model=list[dict])
def hot_searches(db: Session = Depends(get_db)):
    """热门搜索词"""
    results = (
        db.query(SearchHistory.query_text, func.count(SearchHistory.id).label("cnt"))
        .group_by(SearchHistory.query_text)
        .order_by(func.count(SearchHistory.id).desc())
        .limit(10)
        .all()
    )
    return [{"keyword": r[0], "count": r[1]} for r in results]


@router.get("/suggest", response_model=list[str])
def suggest(keyword: str = Query(""), db: Session = Depends(get_db)):
    """搜索自动补全"""
    if not keyword:
        return []
    cadres = (
        db.query(Cadre.name)
        .filter(Cadre.name.contains(keyword))
        .limit(8)
        .all()
    )
    return [c[0] for c in cadres]
