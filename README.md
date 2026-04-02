# VoiceMemo Summary

> 隐私优先的浏览器端音频转录与 AI 摘要工具

## v0.1 功能 (Week 1)

- 🎙️ 录音转写（Web Speech API，浏览器原生，无需付费）
- 🌐 多语言支持（中文 / 英文 / 日语）
- ⏱️ 录音计时
- 💾 本地存储（IndexedDB + Dexie.js，刷新不丢失）
- 📜 历史记录列表（可查看 / 删除）
- 🔒 **隐私核心**：音频永不上传，全部本地处理

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite |
| 样式 | Tailwind CSS v4 |
| 本地存储 | IndexedDB + Dexie.js |
| 语音转写 | Web Speech API（浏览器原生） |
| AI 摘要 | Cloudflare Workers AI（后续版本接入） |
| 部署 | Cloudflare Pages（待接入） |

## 开发

```bash
npm install
npm run dev      # 开发模式
npm run build    # 生产构建
```

## 路线图

| 版本 | 功能 |
|------|------|
| v0.1 | 录音+转写+本地保存 ✅ (本周) |
| v0.2 | 文件上传+AI摘要 |
| v0.3 | 历史记录+多语言 |
| v1.0 | 登录+分享+深色模式 |

## 注意

- Web Speech API 在 Safari 上支持较差，MVP 阶段建议使用 Chrome/Edge
- 音频文件**永不离开用户设备**
- 仅文字内容在用户主动触发摘要时上传至 Cloudflare Worker
