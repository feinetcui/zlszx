# 张老师教育咨询 - AI对话界面

基于张老师思维框架的AI对话系统，使用 DeepSeek API 驱动。

## 功能特点

- 🎯 张老师视角：用东北大哥的语气回答教育咨询问题
- 🤖 AI驱动：DeepSeek API，成本低、中文强
- 💬 对话记忆：支持多轮对话
- 📱 响应式设计：支持手机、平板、电脑

## 快速开始

### 1. 本地预览

直接用浏览器打开 `index.html` 即可预览前端界面。

### 2. 配置 API Key

你需要一个 DeepSeek API Key：
1. 访问 [DeepSeek 开放平台](https://platform.deepseek.com/)
2. 注册并创建 API Key

### 3. 本地开发（带API）

```bash
# 安装 wrangler
npm install -g wrangler

# 登录 Cloudflare
wrangler login

# 设置 DeepSeek API Key（本地开发）
wrangler secret put DEEPSEEK_API_KEY --dev

# 启动开发服务器
npm run dev
```

## 部署到 Cloudflare

### 方式一：Cloudflare Pages（推荐前端）+ Workers（API）

#### 步骤 1：部署 Workers（后端API）

```bash
# 登录
wrangler login

# 部署 Worker
wrangler deploy

# 设置 API Key（生产环境）
wrangler secret put DEEPSEEK_API_KEY
```

部署后会得到一个 Worker URL，如 `https://zhangxuefeng-web.你的账号.workers.dev`

#### 步骤 2：修改前端 API 地址

编辑 `app.js`，将 `fetch('/api/chat', ...)` 改为你的 Worker 地址：

```javascript
const response = await fetch('https://你的worker地址/api/chat', {
    // ...
});
```

#### 步骤 3：部署 Pages（前端）

```bash
# 方式A：命令行部署
wrangler pages deploy . --project-name=zhangxuefeng-web

# 方式B：GitHub 自动部署
# 1. 将代码推送到 GitHub
# 2. 在 Cloudflare Dashboard 创建 Pages 项目
# 3. 连接 GitHub 仓库
```

### 方式二：纯 Pages Functions

如果你不想用单独的 Workers，可以直接用 Pages Functions：

1. 创建 `functions/api/chat.js` 文件
2. 将 `worker.js` 内容复制过去
3. 部署 Pages 即可

## 项目结构

```
zhangxuefeng-web/
├── index.html      # 前端页面
├── style.css       # 样式
├── app.js          # 前端逻辑
├── skill.js        # Skill内容（供参考）
├── worker.js       # Cloudflare Worker 后端
├── wrangler.toml   # Cloudflare 配置
├── package.json    # 项目配置
└── README.md       # 说明文档
```

## 成本估算

| 服务 | 费用 |
|------|------|
| Cloudflare Workers | 免费：10万次/天 |
| Cloudflare Pages | 免费 |
| DeepSeek API | 约 ¥1-2/百万tokens |

**预估**：每天100人使用，每人3个问题，月成本约 ¥30-50

## 环境变量

| 变量名 | 说明 | 必须 |
|--------|------|------|
| DEEPSEEK_API_KEY | DeepSeek API密钥 | ✅ |

## 注意事项

1. **API Key 安全**：不要将 API Key 提交到 GitHub
2. **CORS 配置**：已配置允许跨域，生产环境可限制域名
3. **内容审核**：AI生成内容仅供学习参考

## 技术栈

- 前端：原生 HTML/CSS/JS
- 后端：Cloudflare Workers
- AI：DeepSeek API（OpenAI兼容格式）

## License

MIT
