# FitLedger · AI Virtual Try-On API Prototype (虚拟试衣 API 原型)

> **English**: A Next.js backend API prototype for AI virtual try-on sessions, quota tracking, and user feedback powered by `clothsy-ai`.  
> **中文**：基于 Next.js 与 `clothsy-ai` 构建的 AI 虚拟试衣后端 API 原型，提供试衣会话、额度查询与反馈接口（注：当前前端页面仍为 Next.js 初始模板，核心实现在 `src/app/api/`）。

---

## 📂 Key Endpoints / 核心接口

| Endpoint | Description (EN) | 说明 (中文) |
| :--- | :--- | :--- |
| `POST /api/tryon` | Create an AI virtual try-on session with garment & model inputs | 创建 AI 虚拟试衣会话（支持上传人像与预设样衣） |
| `GET /api/tryon/[id]` | Poll try-on task status and result | 查询试衣任务状态与生成结果 |
| `GET /api/quota` | Check system/user try-on quota overview | 查询当前系统或用户的试衣额度 |
| `POST /api/feedback` | Submit user feedback on try-on results | 提交试衣效果反馈 |

## 🛠️ Tech Stack / 技术栈

- Next.js (App Router), TypeScript, `clothsy-ai`, Tailwind CSS, Recharts

## 🚀 Quick Start / 快速启动

```bash
cp .env.example .env.local   # Configure your Clothsy AI credentials / 配置环境变量
npm install
npm run dev
```
