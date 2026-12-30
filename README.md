# 马里奥大冒险 · Mario Adventure

> 仓库地址：https://github.com/FQM-0/culiu-Evan-wu-mario

## 项目简介

一款 Canvas 2D 的横版马里奥平台跳跃游戏，含关卡推进、星星收集、生命与分数系统，以及一个「单挑对战 / 当 BOSS / 当玩家」的联机房间玩法。账号系统在本地，联机部分由外部 Flask 服务提供（见「已知限制」）。

## 主要功能

- **横版关卡**：`1-1 草原启程` 起，逐关推进，含「跳过本关」与新手辅助模式
- **收集与反馈**：3 星收集、金币、分数、生命（♥），音效可开关
- **联机对战**：`⚔ 单挑对战 · ONLINE DUEL`——房间列表、创建房间、当 BOSS 或当玩家加入、胜负结算与再来一局
- **本地账号**：登录 / 注册，用于保存进度
- **其他小游戏**与设置页
- 保留原始未拆分文件 `static/original.html`（467 KB），便于对照

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | Python 3.13 + Flask 3.1（静态托管与 `/healthz`） |
| 渲染 | Canvas 2D（手写渲染循环与碰撞） |
| 前端 | 原生 HTML + CSS + JS，无框架、无构建 |
| 联机 | 前端按 `http://<host>:5001/duel/*`、`/lobby/*` 调用独立后端 |
| 线上运行 | gunicorn（`gunicorn app:app`） |

## 项目架构

```
马里奥/
├── app.py                  Flask 入口：/ 与 /healthz
├── requirements.txt        flask / werkzeug / gunicorn（版本已锁定）
├── check.py                deploy-kit-v1 部署自检（12 项）
├── static/
│   ├── index.html          单页骨架：标题页、关卡 HUD、联机大厅、设置
│   ├── original.html       原始未拆分文件（467 KB，保留作对照）
│   ├── style.css           全站样式（71 KB）
│   └── script.js           游戏逻辑（473 KB）：关卡、物理、渲染、联机客户端
└── data/                   运行时目录（自动创建，已被 .gitignore 忽略）
```

## 已知限制

联机对战依赖学员本地另起的 `flask-Mario` 后端（默认 `:5001` 的 `/duel/*`、`/lobby/*`）。该后端**不在本项目目录内**，因此部署后单机关卡可正常游玩，联机大厅会连接失败（浏览器控制台出现一次 `ERR_CONNECTION_REFUSED`）。如需联机，需要补齐该后端或把接口并入 `app.py`。

## 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `DATA_DIR` | 项目根目录下的 `data/` | 运行时目录；单机模式不落库 |

## 本地运行 / 部署

```bash
pip install -r requirements.txt

# 本地调试
flask --app app run --port 5000 --host 0.0.0.0

# 线上
gunicorn app:app
```

## 自检

```bash
python check.py
```

预期输出「全部 12 项通过，可以提交到 GitHub 了」。
