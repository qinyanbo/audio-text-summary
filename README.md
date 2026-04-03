# VoiceMemo Summary

> 隐私优先的浏览器端音频转录与 AI 摘要工具

## v0.3 功能

- 🎙️ 录音转写（Web Speech API，浏览器原生，无需付费）
- 📁 **文件上传** - 支持 mp3/wav/m4a/webm/ogg 音频上传
- 🧠 **AI 摘要生成** - 基于 Cloudflare Workers AI (Llama 3.1)
- 🌐 多语言支持（中文 / 英文 / 日语）
- ⏱️ 录音计时
- 💾 本地存储（IndexedDB + Dexie.js，刷新不丢失）
- 📜 历史记录列表（可查看 / 删除 / 生成摘要）
- 🔍 **历史搜索** - 支持按关键词搜索转写内容和摘要
- 📤 **导出功能** - 支持导出为 TXT 和 Markdown 格式
- 🌙 **深色模式** - 支持跟随系统或手动切换
- 🔒 **隐私核心**：音频永不上传，全部本地处理

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite |
| 样式 | Tailwind CSS v4 |
| 本地存储 | IndexedDB + Dexie.js |
| 语音转写 | Web Speech API（浏览器原生） |
| AI 摘要 | Cloudflare Workers AI（Llama 3.1 8B） |

## 开发

```bash
npm install
npm run dev      # 开发模式（带 mock API）
npm run build    # 生产构建
```

## 部署

### 前端部署 (Cloudflare Pages)

1. 在 Cloudflare Dashboard 创建 Pages 项目
2. 连接 GitHub 仓库 `qinyanbo/audio-text-summary`
3. 构建命令: `npm run build`
4. 输出目录: `dist`

### AI 摘要 API 部署 (Cloudflare Worker)

```bash
cd worker
npm install
npx wrangler deploy
```

部署后，Worker URL 为: `https://audio-text-summary-api.<your-subdomain>.workers.dev/api/summary`

需要在 Cloudflare Worker 设置中启用 **Workers AI** binding。

## 路线图

| 版本 | 功能 | 状态 |
|------|------|------|
| v0.1 | 录音+转写+本地保存 | ✅ |
| v0.2 | 文件上传+AI摘要 | ✅ |
| v0.3 | 历史搜索+导出+深色模式 | ✅ |
| v1.0 | 登录+分享 | - |

## 注意

- Web Speech API 在 Safari 上支持较差，MVP 阶段建议使用 Chrome/Edge
- 音频文件**永不离开用户设备**
- 仅转写文本在用户主动触发摘要时上传至 Cloudflare Worker
- 本地开发环境使用 mock API 模拟摘要生成
