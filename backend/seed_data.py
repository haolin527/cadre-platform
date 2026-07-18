"""Mock 数据生成 — 中国石化集团 120名管理干部 + 丰富维度"""
import random, sys, os, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.path.insert(0, os.path.dirname(__file__))

from datetime import date, datetime, timedelta
from database import SessionLocal, engine, Base
from models import (
    Cadre, WorkExperience, Assessment, RewardPunishment,
    Relationship, SupervisionAlert, Position, PositionRequirement, MatchResult
)

random.seed(42)

# ============================================================
# 企业常量
# ============================================================
ORG_GROUP = "集团公司总部"
ORG_OIL = "油气和新能源子集团"
ORG_REFINING = "炼化销售和新材料子集团"
ORG_SERVICE = "支持和服务子集团"
ORG_FINANCE = "资本和金融子集团"

ORGS = [ORG_GROUP, ORG_OIL, ORG_REFINING, ORG_SERVICE, ORG_FINANCE]
ORG_ALIAS = {
    ORG_GROUP: "集团总部", ORG_OIL: "油气和新能源", ORG_REFINING: "炼化销售和新材料",
    ORG_SERVICE: "支持和服务", ORG_FINANCE: "资本和金融",
}
# 各子集团下设业务
ORG_BIZ = {
    ORG_OIL: ["油气和新能源业务","天然气销售分公司","海外油气业务","科研业务"],
    ORG_REFINING: ["A炼化业务","B销售业务","C新材料业务","D化工业务"],
    ORG_SERVICE: ["E工程技术","F信息技术","G物资采购","H后勤保障"],
    ORG_FINANCE: ["I资本运营","J金融业务","K投资管理","L风险管控"],
    ORG_GROUP: ["党委办公室","战略规划部","人力资源部","财务资产部"],
}

# 职级体系 (rank_level 1-7)
RANKS = [
    ("主管", 1), ("高级主管", 2), ("部门副经理", 3),
    ("部门经理", 4), ("副总经理", 5), ("总经理", 6), ("集团领导", 7),
]
RANK_NAMES = {lvl: name for name, lvl in RANKS}

# 部门（按组织）- 每个子集团严格4个业务板块
DEPT_MAP = {
    ORG_GROUP: ["党委办公室","战略规划部","人力资源部","财务资产部"],
    ORG_OIL: ["油气和新能源业务","天然气销售分公司","海外油气业务","科研业务"],
    ORG_REFINING: ["A炼化业务","B销售业务","C新材料业务","D化工业务"],
    ORG_SERVICE: ["E工程技术","F信息技术","G物资采购","H后勤保障"],
    ORG_FINANCE: ["I资本运营","J金融业务","K投资管理","L风险管控"],
}
# 各业务的领导职位
BIZ_LEADERS = {
    "油气和新能源业务": "总经理", "天然气销售分公司": "总经理",
    "海外油气业务": "总经理", "科研业务": "院长",
    "A炼化业务": "厂长", "B销售业务": "总经理", "C新材料业务": "总经理", "D化工业务": "厂长",
    "E工程技术": "总经理", "F信息技术": "总经理", "G物资采购": "总经理", "H后勤保障": "总经理",
    "I资本运营": "总经理", "J金融业务": "总经理", "K投资管理": "总经理", "L风险管控": "总经理",
    "党委办公室": "主任", "战略规划部": "总经理", "人力资源部": "总经理", "财务资产部": "总经理",
}

# 常见职位
POS_TITLES_BY_LEVEL = {
    1: ["主管","技术主管","业务主管","安全主管","质量主管"],
    2: ["高级主管","主任工程师","高级技术主管","高级业务主管"],
    3: ["部门副经理","副主任","副总监","项目部副经理"],
    4: ["部门经理","主任","总监","项目经理","厂长","党委书记"],
    5: ["副总经理","副总工程师","总会计师","党委副书记","安全总监"],
    6: ["总经理","党委书记","总工程师","总会计师","事业部总裁"],
    7: ["董事长","集团总经理","集团副总经理","党组副书记","首席科学家"],
}

# 姓名
SURNAMES = "张王李赵刘陈杨黄周吴徐孙马胡朱郭何罗高林郑梁谢唐许冯宋韩于董萧程曹袁邓"
GIVEN_M = ["建国","志强","伟民","文博","浩然","宇轩","子涵","明哲","思远","鸿飞","鹏程","志远","海峰","晓东","建华","国强","振华","旭东","泽宇","天磊","永康","学军","德才","向东","立新"]
GIVEN_F = ["秀英","慧芳","雪梅","静怡","雨桐","思颖","晓婷","雅文","若兰","诗涵","婉清","紫萱","心怡","梦瑶","玉兰","丽华","淑珍","桂英","瑞华"]

EDUCATIONS = ["博士研究生","硕士研究生","硕士研究生","大学本科","大学本科","大学本科","大学本科","大学专科"]
MAJORS = {
    "博士研究生": ["化学工程","地质资源与地质工程","石油与天然气工程","工商管理","金融学"],
    "硕士研究生": ["化学工艺","油气田开发","机械工程","企业管理","会计学","安全工程"],
    "大学本科": ["石油工程","化学工程与工艺","过程装备与控制","市场营销","财务管理","计算机科学"],
    "大学专科": ["石油化工技术","油气储运","工业分析","电气自动化"],
}
POLITICAL = [("中共党员",True),("中共党员",True),("中共党员",True),("中共党员",True),("无党派人士",False),("共青团员",False)]
ETHNICS = ["汉族","汉族","汉族","汉族","汉族","回族","蒙古族","满族","壮族"]
PROVINCES = ["北京市","天津市","山东省","辽宁省","广东省","江苏省","湖北省","四川省","陕西省","新疆维吾尔自治区"]

DIMS = ["德","能","勤","绩","廉"]
DIM_LABELS = {"德":"职业操守","能":"专业能力","勤":"工作态度","绩":"业绩表现","廉":"合规廉洁"}
NODE_TYPES = ["入职","晋升","平调","晋升","平调","挂职","培训","项目攻坚"]
ALERT_TYPES = ["安全生产","合规风险","经营风险","舆情风险","廉洁风险"]
RELATION_TYPES = ["亲属","同乡","同事","校友","业务关联"]

# 岗位（含核定编制数据，确保图表不空）
POSITIONS = [
    (ORG_GROUP,"战略规划部总经理",6,True,2,1), (ORG_GROUP,"人力资源部副总经理",5,True,2,1),
    (ORG_GROUP,"财务资产部总经理",6,True,1,1), (ORG_GROUP,"科技发展部副总经理",5,False,2,1),
    (ORG_GROUP,"安全环保部副总经理",5,True,2,1), (ORG_GROUP,"审计监察部部门经理",4,False,1,0),
    (ORG_OIL,"勘探开发部总经理",6,True,1,1), (ORG_OIL,"钻井工程部副总经理",5,True,2,1),
    (ORG_OIL,"采油管理部部门经理",4,True,3,2), (ORG_OIL,"地质研究院院长",4,True,1,1),
    (ORG_OIL,"海外油气业务总经理",6,True,1,1), (ORG_OIL,"天然气销售副总经理",5,True,2,1),
    (ORG_OIL,"科研业务部门经理",4,True,2,1), (ORG_OIL,"HSE管理部部门经理",4,True,2,1),
    (ORG_REFINING,"生产运行部总经理",6,True,1,1), (ORG_REFINING,"技术质量部副总经理",5,True,2,1),
    (ORG_REFINING,"A炼化业务部门经理",4,True,3,2), (ORG_REFINING,"B销售业务部门经理",4,False,2,1),
    (ORG_REFINING,"C新材料业务副总经理",5,True,1,1), (ORG_REFINING,"D化工业务部门经理",4,True,2,1),
    (ORG_SERVICE,"E工程技术总经理",6,True,1,1), (ORG_SERVICE,"F信息技术副总经理",5,True,2,1),
    (ORG_SERVICE,"G物资采购部门经理",4,False,2,1), (ORG_SERVICE,"H后勤保障部门经理",4,False,2,1),
    (ORG_SERVICE,"项目管理部部门经理",4,False,3,2), (ORG_SERVICE,"培训中心主任",4,False,1,1),
    (ORG_FINANCE,"I资本运营总经理",6,True,1,1), (ORG_FINANCE,"J金融业务副总经理",5,True,2,1),
    (ORG_FINANCE,"K投资管理部门经理",4,True,2,1), (ORG_FINANCE,"L风险管控部门经理",4,True,2,1),
    (ORG_FINANCE,"资产管理部副总经理",5,True,1,1), (ORG_FINANCE,"财务公司部门经理",4,True,2,1),
]


def rand_date(start_y, end_y):
    return date(random.randint(start_y,end_y), random.randint(1,12), random.randint(1,28))


def age_for_rank(rank_level):
    base = {1:26, 2:32, 3:38, 4:43, 5:48, 6:52, 7:55}[rank_level]
    return base + random.randint(-3, 4)


def generate_cadres(n=400):
    cadres, used = [], set()
    # 4子集团 × 4业务 × 20人 = 320人 + 集团总部4部门 × 20人 = 400人
    org_quota = {ORG_GROUP:80, ORG_OIL:80, ORG_REFINING:80, ORG_SERVICE:80, ORG_FINANCE:80}
    org_counts = {o:0 for o in ORGS}
    dept_counts = {}  # 跟踪每个业务部门已分配人数

    for i in range(n):
        gender = "男" if i < 96 else "女"
        surname = random.choice(SURNAMES)
        pool = GIVEN_M if gender == "男" else GIVEN_F
        name = surname + random.choice(pool)
        while name in used:
            name = surname + random.choice(pool)
        used.add(name)

        # 分配组织
        available = [o for o in ORGS if org_counts[o] < org_quota[o]]
        if not available: available = ORGS
        org = random.choice(available)
        org_counts[org] += 1

        # 分配业务部门（每个子集团4个业务，均匀分配）
        depts = DEPT_MAP.get(org, ["综合管理部"])
        # 按业务均匀分配：每个业务7人（28/4=7）
        dkey = f"{org}"
        if dkey not in dept_counts: dept_counts[dkey] = {}
        # 选当前人数最少的业务
        for d in depts:
            if d not in dept_counts[dkey]: dept_counts[dkey][d] = 0
        dept = min(depts, key=lambda d: dept_counts[dkey].get(d, 0))
        dept_counts[dkey][dept] = dept_counts[dkey].get(dept, 0) + 1

        # 职级分配：每个业务20人: 2高级领导 + 6中层 + 12基层
        cnt = dept_counts[dkey][dept]
        if cnt <= 2:
            # 前2人：高级领导（总经理/副总经理级）
            rank_level = random.choices([5,6], weights=[5,5])[0] if org != ORG_GROUP else random.choices([5,6,7], weights=[3,5,2])[0]
        elif cnt <= 8:
            # 第3-8人：中层（部门经理/高级主管级）
            rank_level = random.choices([3,4], weights=[5,5])[0]
        else:
            # 第9-20人：基层（主管/专员级）
            rank_level = random.choices([1,2], weights=[5,5])[0]
        rank_name = RANK_NAMES[rank_level]

        political, is_party = random.choice(POLITICAL)
        birth_year = 2026 - age_for_rank(rank_level)
        birth = rand_date(birth_year, birth_year)
        work_year = max(1, 2026 - birth_year - 22 + random.randint(-2,3))
        work_start = date(2026 - work_year, random.randint(6,9), 1)
        party_date = None
        if is_party:
            py = max(birth_year + 20, 2026 - random.randint(5,30))
            party_date = date(min(py, 2024), random.randint(5,9), 1)

        edu = random.choice(EDUCATIONS)
        major = random.choice(MAJORS.get(edu, ["工商管理"]))
        edu_str = f"{edu}（{major}）" if edu != "大学专科" else edu

        # 职位名称：根据业务和职级生成
        leader_title = BIZ_LEADERS.get(dept, "负责人")
        if rank_level >= 5:
            title = leader_title if cnt == 1 else f"副{leader_title}"
        elif rank_level >= 3:
            title = random.choice(["部门经理","主任","总监","高级经理"])
        else:
            title = random.choice(["主管","工程师","专员","业务经理","技术骨干"])

        position = f"{org} {dept} {title}"

        # 专业职称
        prof_titles = ["教授级高工","高级工程师","高级经济师","高级会计师","工程师","经济师","会计师","政工师","无"]
        prof = random.choice(prof_titles if rank_level >= 3 else prof_titles[4:])

        cadre = Cadre(
            name=name, gender=gender, birth_date=birth,
            ethnicity=random.choice(ETHNICS),
            native_place=random.choice(PROVINCES) + random.choice(["朝阳区","东城区","西城区","和平区","历下区","黄浦区","天河区"]),
            political_status=political, party_join_date=party_date,
            work_start_date=work_start,
            current_position=position, current_rank=rank_name, rank_level=rank_level,
            highest_education=edu_str, professional_title=prof,
            department=org, status="在职"
        )
        cadres.append(cadre)
    return cadres


def generate_experiences(cadres):
    exps = []
    for c in cadres:
        years = max(1, 2026 - c.work_start_date.year)
        n = min(8, max(2, years // 4 + random.randint(0,2)))
        cur = c.work_start_date
        available_orgs = [c.department] + random.sample([o for o in ORGS if o != c.department], min(2, len(ORGS)-1))

        for j in range(n):
            is_last = (j == n - 1)
            dur = random.randint(2,5) if not is_last else max(1, years - (cur.year - c.work_start_date.year))
            end = date(cur.year + dur, random.randint(1,12), 1) if not is_last else None
            org = random.choice(available_orgs) if j > 0 else c.department
            pos_level = min(j + 1, c.rank_level)
            pos_title = random.choice(POS_TITLES_BY_LEVEL.get(max(1, pos_level), ["主管"]))

            if j == 0: ntype = "入职"
            elif is_last and n > 1: ntype = random.choice(["晋升","平调"])
            else: ntype = random.choice(NODE_TYPES)

            # 根据业务生成具体的工作总结
            biz = c.department.split()[-1] if ' ' in c.department else c.department
            summaries = [
                f"负责{biz}相关业务管理，圆满完成年度经营目标，KPI达成率{random.randint(95,110)}%。",
                f"牵头推进{biz}数字化转型项目，系统上线后效率提升{random.randint(15,40)}%。",
                f"参与{biz}重大技术攻关，获得{random.choice(['集团级','省部级','行业级'])}表彰。",
                f"主持{biz}安全生产管理工作，连续{random.randint(2,5)}年零事故。",
                f"推动{biz}降本增效，年度节约成本约{random.randint(500,3000)}万元。",
                f"组织{biz}人才梯队建设，培养骨干{random.randint(3,8)}人。",
            ]
            exps.append(WorkExperience(
                cadre_id=c.id, unit_name=org, position_name=pos_title,
                start_date=cur, end_date=end, node_type=ntype,
                work_summary=random.choice(summaries), is_current=is_last
            ))
            cur = end if end else cur
    return exps


def generate_assessments(cadres):
    assessments = []
    for c in cadres:
        base = 78 + c.rank_level * 2 + random.gauss(0, 6)
        for year in [2022, 2023, 2024, 2025]:
            for dim in DIMS:
                adj = {"德":2,"能":3,"勤":-1,"绩":5,"廉":3}.get(dim, 0)
                score = round(min(100, max(40, base + adj + random.gauss(0, 5))), 1)
                if dim == "绩" and year == 2025: score = round(min(100, score + random.uniform(2,6)), 1)
                if score >= 90: level = "优秀"
                elif score >= 80: level = "称职"
                elif score >= 60: level = "基本称职"
                else: level = "不称职"

                comments = {
                    "德": ["政治素质过硬，职业操守良好","大局意识强，廉洁从业表现突出"],
                    "能": ["专业能力突出，管理经验丰富","善于攻坚克难，创新意识强"],
                    "勤": ["工作勤勉尽责，主动担当作为","加班加点，任劳任怨"],
                    "绩": ["圆满完成年度经营指标","超额完成KPI，业绩突出","安全环保零事故"],
                    "廉": ["廉洁自律，无违规违纪","严格遵守八项规定"],
                }
                assessments.append(Assessment(
                    cadre_id=c.id, year=year, dimension=dim,
                    score=score, level=level,
                    comment=random.choice(comments.get(dim, [""]))
                ))
    return assessments


def generate_rewards_punishments(cadres):
    records = []
    rewards_pool = [
        ("国家级",8,["国家科技进步奖","全国劳动模范","全国五一劳动奖章"]),
        ("省部级",5,["中国石化科技进步奖","省部级劳动模范","行业突出贡献奖"]),
        ("集团级",3,["集团优秀管理者","集团科技创新标兵","集团安全生产先进个人"]),
        ("公司级",2,["公司先进工作者","公司优秀共产党员","年度标兵"]),
    ]
    for c in cadres:
        if random.random() < 0.55:
            pool = rewards_pool[0] if c.rank_level >= 6 else rewards_pool[1] if c.rank_level >= 4 else rewards_pool[2] if c.rank_level >= 3 else rewards_pool[3]
            lvl, pts, titles = pool
            records.append(RewardPunishment(
                cadre_id=c.id, rp_type="奖励", level=lvl,
                title=random.choice(titles),
                rp_date=rand_date(2022,2025),
                description=f"在{lvl}评选中获此荣誉。",
                source="表彰决定"
            ))
        if random.random() < 0.06:
            records.append(RewardPunishment(
                cadre_id=c.id, rp_type="处分",
                level=random.choice(["通报批评","警告"]),
                title=random.choice(["安全生产责任事故追责","合规检查发现问题通报"]),
                rp_date=rand_date(2023,2025),
                description="依据公司相关管理规定予以处分。",
                source="监察通报"
            ))
    return records


def generate_relationships(cadres):
    rels = []
    cadres_by_org = {}
    for c in cadres:
        cadres_by_org.setdefault(c.department, []).append(c)

    for c in cadres:
        n = random.randint(2, 5)
        pool = [o for o in cadres if o.id != c.id]
        for other in random.sample(pool, min(n, len(pool))):
            if other.department == c.department:
                rtype = "同事"
                detail = f"同在{c.department}工作"
            elif other.native_place and c.native_place and other.native_place[:3] == c.native_place[:3]:
                rtype = "同乡"
                detail = f"同为{other.native_place[:3]}人"
            elif abs(c.work_start_date.year - other.work_start_date.year) <= 3:
                rtype = "校友" if random.random() < 0.5 else "业务关联"
                detail = "同期入职" if rtype == "同事" else "有业务往来"
            else:
                rtype = random.choice(["同事","校友","业务关联"])
                detail = "项目合作" if rtype == "同事" else "同校毕业" if rtype == "校友" else "上下游业务关系"

            risk = "需关注" if (rtype == "亲属" and random.random() < 0.15) else "无风险"
            rels.append(Relationship(
                cadre_id=c.id, related_cadre_id=other.id,
                relation_type=rtype, relation_detail=detail,
                risk_level=risk, need_avoidance=(risk=="需关注")
            ))
    return rels


def generate_alerts(cadres):
    alerts = []
    alert_descs = {
        "安全生产": ["装置运行异常指标超标","安全巡检发现隐患","承包商管理不规范"],
        "合规风险": ["采购流程合规性存疑","合同审批流程不完备"],
        "经营风险": ["成本费用超预算","投资回报率低于预期","应收账款周转天数上升"],
        "舆情风险": ["网络负面信息关注度上升","信访投诉量环比增加"],
        "廉洁风险": ["个人事项申报差异需说明","亲属经商办企业需核查"],
    }
    for c in cadres:
        if random.random() < 0.28:
            for _ in range(random.randint(1, 3)):
                at = random.choice(ALERT_TYPES)
                score = random.uniform(18, 78)
                lv = "红" if score >= 60 else "黄" if score >= 30 else "绿"
                alerts.append(SupervisionAlert(
                    cadre_id=c.id, alert_type=at, alert_level=lv,
                    risk_score=round(score,1),
                    description=random.choice(alert_descs[at]),
                    create_time=datetime.now() - timedelta(days=random.randint(1,400)),
                    status=random.choice(["未核实","核实中","已销号"])
                ))
    return alerts


def generate_positions():
    positions = []
    for item in POSITIONS:
        org, pos_name, rank, is_key = item[0], item[1], item[2], item[3]
        quota = item[4] if len(item) > 4 else random.randint(1,3)
        filled = item[5] if len(item) > 5 else min(quota, random.randint(0, quota))
        positions.append(Position(
            position_name=f"{org} {pos_name}", department=org, rank_level=rank,
            quota=quota, filled_count=filled,
            urgency="高" if quota-filled>1 else "中" if quota-filled>0 else "低",
            is_key_position=is_key,
            requirements_json={
                "学历": "大学本科及以上","专业": "石油化工、企业管理等相关专业",
                "经验": f"{rank}年以上相关管理经验","年龄": f"{35+rank*5}岁以下优先",
                "政治面貌": "中共党员优先"
            }
        ))
    return positions


def generate_position_requirements(positions):
    reqs = []
    dims = ["学历专业","管理经验","专业能力","领导力","经营业绩"]
    for pos in positions:
        w = {7:[10,25,25,15,25], 6:[10,25,25,15,25], 5:[15,25,25,15,20],
             4:[15,25,25,15,20], 3:[15,20,30,15,20], 2:[15,20,30,15,20],
             1:[15,20,30,15,20]}.get(pos.rank_level, [20]*5)
        for d, wt in zip(dims, w):
            reqs.append(PositionRequirement(
                position_id=pos.id, dimension=d,
                requirement_desc=f"符合{pos.position_name}的{d}要求",
                weight=wt/100, is_mandatory=(d=="管理经验" and pos.rank_level>=5)
            ))
    return reqs


def generate_match_results(cadres, positions):
    results = []
    for pos in positions[:15]:
        suitable = [c for c in cadres if abs(c.rank_level - pos.rank_level) <= 1]
        for c in random.sample(suitable, min(8, len(suitable))):
            dims = ["学历专业","管理经验","专业能力","领导力","经营业绩"]
            scores = {d: round(random.uniform(60,96), 1) for d in dims}
            scores["管理经验"] = round(scores["管理经验"] + c.rank_level * 2, 1)
            total = round(sum(scores.values()) / len(scores), 1)
            if total >= 85: lv, rec = "高度适配", f"强烈推荐作为{pos.position_name}候选。"
            elif total >= 70: lv, rec = "基本适配", f"基本符合，建议纳入备选。"
            else: lv, rec = "不足", "需进一步培养。"
            results.append(MatchResult(
                cadre_id=c.id, position_id=pos.id,
                total_score=total, dimension_scores_json=scores,
                match_level=lv, recommendation=rec
            ))
    return results


def main():
    print("=" * 50)
    print("  中国石化集团干部管理数据生成")
    print("=" * 50)
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        print("\n[1/8] 生成管理干部...")
        cadres = generate_cadres(400)
        db.add_all(cadres); db.flush()
        for c in cadres: db.refresh(c)
        print(f"  OK {len(cadres)} 人 | 集团{sum(1 for c in cadres if c.department==ORG_GROUP)} 油气{sum(1 for c in cadres if c.department==ORG_OIL)} 炼化{sum(1 for c in cadres if c.department==ORG_REFINING)} 服务{sum(1 for c in cadres if c.department==ORG_SERVICE)} 金融{sum(1 for c in cadres if c.department==ORG_FINANCE)}")

        print("[2/8] 生成工作履历...")
        exps = generate_experiences(cadres)
        db.add_all(exps); db.flush()
        print(f"  OK {len(exps)} 条")

        print("[3/8] 生成年度考核...")
        assessments = generate_assessments(cadres)
        db.add_all(assessments); db.flush()
        print(f"  OK {len(assessments)} 条")

        print("[4/8] 生成奖惩记录...")
        rps = generate_rewards_punishments(cadres)
        db.add_all(rps); db.flush()
        print(f"  OK {len(rps)} 条")

        print("[5/8] 生成关联关系...")
        rels = generate_relationships(cadres)
        db.add_all(rels); db.flush()
        print(f"  OK {len(rels)} 条")

        print("[6/8] 生成监督预警...")
        alerts = generate_alerts(cadres)
        db.add_all(alerts); db.flush()
        print(f"  OK {len(alerts)} 条")

        print("[7/8] 生成岗位数据...")
        positions = generate_positions()
        db.add_all(positions); db.flush()
        print(f"  OK {len(positions)} 个岗位")

        print("[8/8] 生成岗位要求与匹配...")
        reqs = generate_position_requirements(positions)
        db.add_all(reqs); db.flush()
        matches = generate_match_results(cadres, positions)
        db.add_all(matches)
        db.commit()

        total = len(exps)+len(assessments)+len(rps)+len(rels)+len(alerts)+len(matches)
        print(f"\n  数据生成完成！总计 {len(cadres)}+{total} = {len(cadres)+total} 条记录")
        print(f"  组织: 集团总部+5个子集团 | 职级: 主管→集团领导(7级)")
    except Exception as e:
        db.rollback()
        print(f"\n  错误: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
