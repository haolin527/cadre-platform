"""干部智慧管理大数据平台 — FastAPI 入口"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers import cadres, search, compare, match, dashboard, ask

app = FastAPI(
    title="干部智慧管理大数据平台",
    description="涵盖干部画像、干部搜索、干部比对、干部匹配、智能问数五大模块",
    version="1.0.0-demo",
)

# CORS 允许前端调用
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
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


@app.get("/")
def root():
    return {
        "name": "干部智慧管理大数据平台 API",
        "version": "1.0.0-demo",
        "docs": "/docs",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
