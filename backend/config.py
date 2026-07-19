"""配置文件 — 在这里填写 DeepSeek API Key"""
import os

# ============================================================
# 🔑 DeepSeek API Key — 两种方式配置：
#    方式1: 设置环境变量 DEEPSEEK_API_KEY
#    方式2: 直接修改下方字符串
#    获取地址: https://platform.deepseek.com/api_keys
# ============================================================
DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "sk-your-key-here")

# DeepSeek API 地址（兼容 OpenAI SDK）
DEEPSEEK_BASE_URL = "https://api.deepseek.com/v1"

# 使用的模型
DEEPSEEK_MODEL = "deepseek-chat"

