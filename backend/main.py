"""干部智慧管理大数据平台 — FastAPI 入口"""
import sys
import os as _os
sys.path.insert(0, _os.path.dirname(__file__))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from database import init_db, get_db
from routers import cadres, search, compare, match, dashboard, ask

FRONTEND_DIR = _os.path.join(_os.path.dirname(__file__), "..", "frontend", "dist")
SERVE_STATIC = _os.path.exists(FRONTEND_DIR)

app = FastAPI(
    title="干部智慧管理大数据平台",
    description="涵盖干部画像、干部搜索、干部比对、干部匹配、智能问数五大模块",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cadres.router)
app.include_router(search.router)
app.include_router(compare.router)
app.include_router(match.router)
app.include_router(dashboard.router)
app.include_router(ask.router)


@app.on_event("startup")
def startup():
    init_db()
    print("✅ 数据库初始化完成")

    # 自动种子数据（Render 等容器环境首次启动时）
    from models import Cadre
    db = next(get_db())
    try:
        if db.query(Cadre).count() == 0:
            print("⏳ 数据库为空，开始生成种子数据...")
            db.close()
            import seed_data
            seed_data.main()
            print("✅ 种子数据生成完成")
        else:
            db.close()
    except Exception as e:
        db.close()
        print(f"⚠️ 种子数据检查/生成失败: {e}")


@app.get("/api")
def root():
    return {"name": "干部智慧管理大数据平台 API", "version": "1.1.0"}


# 生产模式：前端静态文件由后端统一托管
if SERVE_STATIC:
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """SPA fallback: 所有非 API 路径返回 index.html"""
        path = _os.path.join(FRONTEND_DIR, full_path)
        if _os.path.isfile(path):
            return FileResponse(path)
        return FileResponse(_os.path.join(FRONTEND_DIR, "index.html"))

    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="static")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
