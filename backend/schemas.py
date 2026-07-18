"""Pydantic 请求/响应模型"""
from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, Field


# ============ 干部相关 ============
class CadreBrief(BaseModel):
    """干部简要信息（列表用）"""
    id: int
    name: str
    gender: str
    birth_date: date
    political_status: str
    current_position: str
    current_rank: str
    rank_level: int
    highest_education: str
    department: str

    class Config:
        from_attributes = True
        json_encoders = {date: lambda v: v.isoformat()}


class CadreDetail(CadreBrief):
    """干部详细信息"""
    ethnicity: str = ""
    native_place: str = ""
    party_join_date: Optional[date] = None
    work_start_date: date
    professional_title: Optional[str] = None
    status: str = "在职"

    class Config:
        from_attributes = True
        json_encoders = {date: lambda v: v.isoformat()}


class WorkExperienceOut(BaseModel):
    id: int
    unit_name: str
    position_name: str
    start_date: date
    end_date: Optional[date] = None
    node_type: str
    work_summary: Optional[str] = None
    is_current: bool = False

    class Config:
        from_attributes = True
        json_encoders = {date: lambda v: v.isoformat()}


class AssessmentOut(BaseModel):
    id: int
    year: int
    dimension: str
    score: float
    level: str
    comment: Optional[str] = None

    class Config:
        from_attributes = True


class RewardPunishmentOut(BaseModel):
    id: int
    rp_type: str
    level: str
    title: str
    rp_date: date
    description: Optional[str] = None

    class Config:
        from_attributes = True
        json_encoders = {date: lambda v: v.isoformat()}


class RelationshipOut(BaseModel):
    id: int
    cadre_id: int
    related_cadre_id: int
    related_cadre_name: str = ""
    relation_type: str
    relation_detail: Optional[str] = None
    risk_level: str
    need_avoidance: bool

    class Config:
        from_attributes = True


class SupervisionAlertOut(BaseModel):
    id: int
    alert_type: str
    alert_level: str
    risk_score: float
    description: Optional[str] = None
    create_time: datetime
    status: str

    class Config:
        from_attributes = True
        json_encoders = {datetime: lambda v: v.isoformat()}


# ============ 画像聚合 ============
class FiveDimensionScore(BaseModel):
    """五维能力得分"""
    moral: float = 0       # 德-素质基础
    ability: float = 0     # 能-胜任能力
    diligence: float = 0   # 勤-履职状态
    performance: float = 0 # 绩-工作绩效
    integrity: float = 0   # 廉-廉洁风险


class GrowthStats(BaseModel):
    """成长统计"""
    total_years: float = 0          # 累计任职年限
    effective_years: float = 0      # 有效任职年限
    promotion_count: int = 0        # 晋升次数
    avg_promotion_cycle: float = 0  # 平均晋升周期(年)
    growth_rate: float = 0          # 成长速率
    percentile: float = 0           # 同批次分位
    growth_type: str = ""           # 快速成长型/正常成长型/成长偏慢型


class RiskSummary(BaseModel):
    """风险摘要"""
    overall_level: str = "绿"
    overall_score: float = 0
    petition_score: float = 0       # 信访举报
    discipline_score: float = 0     # 惩戒记录
    declaration_score: float = 0    # 个人事项
    sentiment_score: float = 0      # 舆情表现


class ProfileResponse(BaseModel):
    """干部全景画像"""
    cadre: CadreDetail
    five_dimension: FiveDimensionScore
    sub_scores: dict = {}           # 26 项细分要素得分
    growth: GrowthStats
    recent_assessments: list[AssessmentOut] = []
    experiences: list[WorkExperienceOut] = []
    rewards_punishments: list[RewardPunishmentOut] = []
    relationships: list[RelationshipOut] = []
    alerts: list[SupervisionAlertOut] = []
    risk: RiskSummary


# ============ 比对相关 ============
class CompareRequest(BaseModel):
    cadre_ids: list[int] = Field(..., min_length=2, max_length=5)


class CompareItem(BaseModel):
    cadre: CadreBrief
    five_dimension: FiveDimensionScore
    composite_score: float = 0
    advantages: list[str] = []
    weaknesses: list[str] = []


class CompareResponse(BaseModel):
    items: list[CompareItem]


# ============ 匹配相关 ============
class MatchRequest(BaseModel):
    position_id: int
    cadre_ids: Optional[list[int]] = None  # 不传则匹配所有干部
    # 动态权重调整系数
    weight_experience: float = 1.0
    weight_ability: float = 1.0
    weight_education: float = 1.0
    weight_personality: float = 1.0
    weight_performance: float = 1.0


class MatchItem(BaseModel):
    cadre: CadreBrief
    total_score: float
    dimension_scores: dict = {}
    match_level: str
    recommendation: str = ""


class MatchResponse(BaseModel):
    position_id: int
    position_name: str = ""
    results: list[MatchItem]


# ============ 搜索相关 ============
class SearchRequest(BaseModel):
    keyword: str = ""
    department: Optional[str] = None
    min_rank: Optional[int] = None
    max_rank: Optional[int] = None
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    education: Optional[str] = None


class SearchResponse(BaseModel):
    total: int
    avg_match_score: float = 0
    results: list[CadreBrief]
    dimension_distribution: dict = {}


# ============ 驾驶舱 ============
class DashboardStats(BaseModel):
    total_cadres: int = 0
    total_positions: int = 0
    avg_age: float = 0
    gender_ratio: dict = {}
    rank_distribution: dict = {}
    party_member_ratio: float = 0
    education_distribution: dict = {}
    age_structure: dict = {}
    dept_distribution: dict = {}
    alert_summary: dict = {}
    recent_trends: list[dict] = []


# ============ 智能问数 ============
class AskRequest(BaseModel):
    question: str
    session_id: str = "default"


class AskResponse(BaseModel):
    question: str
    answer_type: str  # text / table / chart
    answer_text: str = ""
    chart_type: Optional[str] = None
    chart_data: Optional[dict] = None
    table_data: Optional[list] = None
    source: str = ""
