# YueLearn 粤语斩

> 专业的粤语高频词汇学习工具，采用间隔重复算法助你高效掌握粤语。

## 功能特点

- **5500+ 高频词汇** - 基于汉语高频词表精选
- **三选一测验模式** - 轻松有趣的答题体验
- **间隔重复学习** - 根据记忆曲线智能安排复习
- **多音字词例提示** - 帮助区分不同发音
- **复习挑战模式** - 巩固已掌握词汇，答错自动重置
- **词库管理系统** - 支持增删改查、批量操作

## 技术栈

- **前端框架**: Next.js 16 (App Router)
- **UI 组件**: shadcn/ui + Tailwind CSS
- **数据库**: SQLite + Prisma ORM
- **部署**: Docker + Docker Compose

## 快速开始

### 本地开发

```bash
# 安装依赖
npm install

# 初始化数据库
npx prisma generate
npx prisma db push
node scripts/import-data.js  # 导入5500+词汇

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000

### Docker 部署

```bash
# 打包部署文件（Windows）
.\bundle.ps1

# 上传 deploy.zip 到服务器后
unzip deploy.zip
mkdir -p data

# 首次运行需导入数据
docker compose -f docker-compose.prod.yml run --rm yueyuzhan npx prisma db push
docker compose -f docker-compose.prod.yml run --rm yueyuzhan node scripts/import-data.js

# 启动服务
docker compose -f docker-compose.prod.yml up -d --build
```

服务运行在 http://服务器IP:3001

## 项目结构

```
yueyuzhan/
├── src/
│   ├── app/              # Next.js App Router
│   │   ├── page.tsx      # 首页（数据统计）
│   │   ├── learn/        # 学习模式
│   │   ├── review/       # 复习挑战
│   │   ├── admin/        # 词库管理
│   │   ├── actions/      # Server Actions
│   │   └── api/          # API Routes
│   ├── components/       # React 组件
│   └── lib/             # 工具函数
├── prisma/              # 数据库 Schema
├── Dockerfile           # Docker 构建配置
├── docker-compose.prod.yml  # 生产环境配置
└── bundle.ps1           # 打包脚本
```

## 学习流程

1. **开始学习** - 系统随机抽取待学习词汇
2. **三选一答题** - 选择正确的粤拼发音
3. **即时反馈** - 答对标记为「已掌握」，答错标记为「学习中」
4. **复习挑战** - 测试已掌握词汇，巩固记忆

## 词库管理

访问 `/admin` 进行词库管理：

- 添加/编辑/删除词汇
- 按状态筛选（待学习/学习中/已掌握）
- 批量重置已掌握词汇
- 搜索和分页浏览

## 数据字段说明

| 字段 | 说明 |
|------|------|
| character | 汉字 |
| jyutping | 粤拼发音 |
| homophones | 同音字 |
| collocations | 配搭点（常用搭配） |
| examples | 词例 |
| rank | 频率排名 |
| status | 学习状态 (NEW/LEARNING/MASTERED) |

## 版权信息

© 2025 [王吉成律师](https://wangjichenglawyer.cn) | 江西吉泰律师事务所

YueLearn 粤语斩 v1.0

## 许可证

MIT License
