# kmarket（酷码集市）

线上小程序与源码卡密交付平台，基于 **Bun + Hono + SQLite** 与 **React 19 + Vite + Tailwind CSS v4** 构建，界面遵循 UISpecs 市集交易套件（`Goofish` × `marketplace-feed-grid` × `commerce-detail-stage`），支付链路接入 [`zhifufm-sdk`](https://github.com/hey-yx/zhifufm-sdk)。

## 功能

- **市集首页**：亮黄检索顶栏、首屏导购卡（类目索引 + 2×2 频道推广卡）、横向胶囊筛选与 4 列/移动端 2 列响应式商品卡片流。
- **独立商品详情页（`/#product/<id>`）**：左栏粘性竖排缩略图 + 大图轮播（含双环选中态与切换过渡），右栏售价、交付说明、可折叠工程目录、联系方式与支付渠道，支持双拼行动钮。
- **卡密式交付与隐私查单（`/#orders`）**：支付后自动签发卡密与 `.md` 交付清单；查单接口仅按完整联系方式或订单号精确匹配返回。
- **管理后台（`/#admin`）**：不暴露在公开顶栏；通过 `.env` 的 `ADMIN_PASSCODE` 登录（HMAC-SHA256 `HttpOnly` Cookie），支持商品上下架/增删改、订单重置卡密/退款与预设克隆导入。
- **支付对接**：内置 `zhifufm-sdk`，支持 `wxpay` / `alipay` / `unionpay` 下单、`POST/GET /api/pay/notify` 异步验签回调及 `GET /api/orders/:id/status` 主动查单兜底；未配置真实密钥时自动降级为本地演示模式。

## 环境变量

复制 `.env.example` 为 `.env` 后按需填写：

```bash
cp .env.example .env
```

| 变量 | 说明 |
|---|---|
| `PORT` | 服务监听端口，默认 `3710` |
| `PUBLIC_BASE_URL` | 对外访问根地址（如 `https://hey-yx.com/kmarket`） |
| `ADMIN_PASSCODE` | 管理后台登录口令（未设置时管理接口返回 `503`） |
| `ZHIFU_BASE_URL` | 支付FM V2 API 地址 |
| `ZHIFU_MCH_NUM` | 商户号 |
| `ZHIFU_PRIVATE_KEY` | 商户 RSA2 私钥 |
| `ZHIFU_PLATFORM_PUBLIC_KEY` | 平台 RSA2 公钥兜底值（可选） |
| `ZHIFU_NOTIFY_URL` | 异步回调地址（`<PUBLIC_BASE_URL>/api/pay/notify`） |
| `ZHIFU_RETURN_URL` | 同步回跳地址（可选） |
| `ZHIFU_PAY_DURATION` | 订单有效期（分钟，1–15） |

## 本地运行

```bash
pnpm install
bun run dev
```

## Docker 部署

```bash
docker compose up -d --build
```

默认构建子路径 `VITE_BASE=/kmarket/`，监听 `127.0.0.1:20500` -> 容器 `3710`，数据库持久化于 `./data/coolmart.db`。
