"""数据模型定义 — 10 张核心表"""
from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, String, Float, Date, DateTime, Text, ForeignKey, JSON, Boolean
)
from sqlalchemy.orm import relationship
from database import Base


class Cadre(Base):
    """干部基本信息"""
    __tablename__ = "cadres"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(50), nullable=False, index=True)
    gender = Column(String(4), nullable=False)                    # 男/女
    birth_date = Column(Date, nullable=False)
    ethnicity = Column(String(20), default="汉族")
    native_place = Column(String(50))                             # 籍贯
    political_status = Column(String(20))                         # 政治面貌
    party_join_date = Column(Date, nullable=True)
    work_start_date = Column(Date, nullable=False)
    current_position = Column(String(100))                        # 现任职务
    current_rank = Column(String(20))                             # 职级
    rank_level = Column(Integer, default=1)                       # 职级层级数值 1-5
    highest_education = Column(String(30))                        # 最高学历
    professional_title = Column(String(50), nullable=True)        # 专业技术职称
    department = Column(String(50))                               # 所属部门
    status = Column(String(10), default="在职")                    # 在职/退休/调离

    # 关系
    experiences = relationship("WorkExperience", back_populates="cadre", order_by="WorkExperience.start_date.desc()")
    assessments = relationship("Assessment", back_populates="cadre")
    rewards_punishments = relationship("RewardPunishment", back_populates="cadre")
    alerts = relationship("SupervisionAlert", back_populates="cadre")
    relationships_from = relationship("Relationship", foreign_keys="Relationship.cadre_id", back_populates="cadre")
    match_results = relationship("MatchResult", back_populates="cadre")


class WorkExperience(Base):
    """工作履历"""
    __tablename__ = "work_experiences"

    id = Column(Integer, primary_key=True, autoincrement=True)
    cadre_id = Column(Integer, ForeignKey("cadres.id"), nullable=False)
    unit_name = Column(String(100), nullable=False)
    position_name = Column(String(100), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)
    node_type = Column(String(10), default="平调")                # 晋升/平调/挂职/培训/处分/入职
    work_summary = Column(Text, nullable=True)
    is_current = Column(Boolean, default=False)

    cadre = relationship("Cadre", back_populates="experiences")


class Assessment(Base):
    """年度考核"""
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    cadre_id = Column(Integer, ForeignKey("cadres.id"), nullable=False)
    year = Column(Integer, nullable=False)
    dimension = Column(String(10), nullable=False)                # 德/能/勤/绩/廉
    score = Column(Float, nullable=False)
    level = Column(String(10))                                    # 优秀/称职/基本称职/不称职
    comment = Column(Text, nullable=True)

    cadre = relationship("Cadre", back_populates="assessments")


class RewardPunishment(Base):
    """奖惩记录"""
    __tablename__ = "rewards_punishments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    cadre_id = Column(Integer, ForeignKey("cadres.id"), nullable=False)
    rp_type = Column(String(10), nullable=False)                  # 奖励/处分
    level = Column(String(20))                                    # 级别
    title = Column(String(100), nullable=False)
    rp_date = Column(Date, nullable=False)
    description = Column(Text, nullable=True)
    source = Column(String(50), nullable=True)

    cadre = relationship("Cadre", back_populates="rewards_punishments")


class Relationship(Base):
    """五缘关系"""
    __tablename__ = "relationships"

    id = Column(Integer, primary_key=True, autoincrement=True)
    cadre_id = Column(Integer, ForeignKey("cadres.id"), nullable=False, index=True)
    related_cadre_id = Column(Integer, ForeignKey("cadres.id"), nullable=False)
    relation_type = Column(String(10), nullable=False)            # 亲属/地缘/业缘/学缘/廉政
    relation_detail = Column(String(100), nullable=True)
    risk_level = Column(String(10), default="无风险")              # 无风险/需关注/需回避
    need_avoidance = Column(Boolean, default=False)

    cadre = relationship("Cadre", foreign_keys=[cadre_id], back_populates="relationships_from")
    related_cadre = relationship("Cadre", foreign_keys=[related_cadre_id])


class SupervisionAlert(Base):
    """监督预警"""
    __tablename__ = "supervision_alerts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    cadre_id = Column(Integer, ForeignKey("cadres.id"), nullable=False)
    alert_type = Column(String(10), nullable=False)               # 政治素质/履职能力/廉政风险/舆情表现
    alert_level = Column(String(4), nullable=False)               # 红/黄/绿
    risk_score = Column(Float, default=0)
    description = Column(Text, nullable=True)
    create_time = Column(DateTime, default=datetime.now)
    status = Column(String(10), default="未核实")                  # 未核实/核实中/已销号

    cadre = relationship("Cadre", back_populates="alerts")


class Position(Base):
    """岗位信息"""
    __tablename__ = "positions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    position_name = Column(String(100), nullable=False)
    department = Column(String(50))
    rank_level = Column(Integer)                                  # 对应职级层级
    quota = Column(Integer, default=1)                            # 核定编制
    filled_count = Column(Integer, default=0)                     # 已配人数
    urgency = Column(String(4), default="低")                     # 高/中/低
    is_key_position = Column(Boolean, default=False)
    requirements_json = Column(JSON, nullable=True)               # 岗位要求 JSON

    requirements = relationship("PositionRequirement", back_populates="position")
    match_results = relationship("MatchResult", back_populates="position")


class PositionRequirement(Base):
    """岗位胜任力要求"""
    __tablename__ = "position_requirements"

    id = Column(Integer, primary_key=True, autoincrement=True)
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=False)
    dimension = Column(String(20), nullable=False)                # 学历专业/任职经历/能力素质/性格特质/工作绩效
    requirement_desc = Column(String(200), nullable=True)
    weight = Column(Float, default=0.2)
    is_mandatory = Column(Boolean, default=False)

    position = relationship("Position", back_populates="requirements")


class MatchResult(Base):
    """人岗匹配结果"""
    __tablename__ = "match_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    cadre_id = Column(Integer, ForeignKey("cadres.id"), nullable=False)
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=False)
    total_score = Column(Float, nullable=False)
    dimension_scores_json = Column(JSON, nullable=True)
    match_level = Column(String(10))                              # 高度适配/基本适配/不足
    recommendation = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.now)

    cadre = relationship("Cadre", back_populates="match_results")
    position = relationship("Position", back_populates="match_results")


class SearchHistory(Base):
    """搜索历史"""
    __tablename__ = "search_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    query_text = Column(String(200), nullable=False)
    query_type = Column(String(20))
    result_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.now)
