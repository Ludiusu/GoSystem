# 文章网站（前后端分离）

## 项目结构

- `frontend/`：React + Vite 前端
- `backend/`：Golang + SQLite 后端

## 功能

- 用户注册、登录（JWT）
- 发表文章（上传 `.txt/.md` 或手动编辑）
- 点赞/收藏文章
- 按关键词搜索文章（FTS 全文搜索）
- 浏览记录、收藏夹
- 设置页（昵称、密码、头像）

## 启动（推荐一键）

```powershell
cd f:\GoSystem
powershell -ExecutionPolicy Bypass -File .\run.ps1 -ForceRestart
```

前端：`http://127.0.0.1:5173`
后端健康检查：`http://127.0.0.1:8080/api/health`
