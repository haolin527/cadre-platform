# ===== 阶段 1: 构建前端 =====
FROM node:20-alpine AS frontend-builder

COPY frontend/ /app/frontend/
WORKDIR /app/frontend
RUN npm install --registry=https://registry.npmmirror.com && npm run build

# ===== 阶段 2: 运行环境 =====
FROM python:3.11-slim

# 安装运行所需的最小依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 复制后端代码
COPY backend/ /app/backend/

# 复制构建好的前端产物
COPY --from=frontend-builder /app/frontend/dist/ /app/frontend/dist/

# 安装 Python 依赖（使用国内镜像加速）
RUN pip install --no-cache-dir -r backend/requirements.txt \
    -i https://mirrors.aliyun.com/pypi/simple/ \
    --trusted-host mirrors.aliyun.com

# 健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:8000/api || exit 1

EXPOSE 8000

# 启动命令
CMD ["python", "-m", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
