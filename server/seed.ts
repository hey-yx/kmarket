export interface SeedProduct {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: '商业系统' | 'AI 模块' | '沟通客服' | '插件工具';
  delivery_type: '小程序+源码' | '服务端插件' | '桌面端源码';
  price: number;
  original_price: number;
  sold_count: number;
  version: string;
  updated_at: string;
  status: 'on_sale' | 'draft' | 'archived';
  tech_stack: string[];
  platforms: string[];
  bonus_modules: string[];
  features: string[];
  repo_tree: string;
  deploy_cmd: string;
  repo_url: string;
  demo_url: string;
  source_ref: string;
  is_featured: number;
}

export const INITIAL_PRODUCTS: SeedProduct[] = [
  {
    id: 'CM-MALL-01',
    slug: 'cool-mall-complete',
    title: '完整商城项目（小程序 / H5 / APP）',
    subtitle: '基于 cool-admin + cool-uni 的多端电商闭环源码，含商品、SKU、购物车、订单物流与退款。',
    category: '商业系统',
    delivery_type: '小程序+源码',
    price: 799,
    original_price: 999,
    sold_count: 342,
    version: 'v3.4.2',
    updated_at: '2026-12-18',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', 'cool-uni', 'Vue 3', 'TypeScript', 'MySQL'],
    platforms: ['微信小程序', 'H5', 'iOS / Android APP', 'PC 管理后台'],
    bonus_modules: ['客服聊天模块（价值 ¥199）', '消息通知模块（价值 ¥99）'],
    features: [
      '多级商品分类、SPU/SKU 规格矩阵与库存锁单',
      '购物车、合并结算、微信/支付宝统一支付回调',
      '订单全生命周期：待付款 / 待发货 / 物流追踪 / 退款售后',
      '优惠券、满减活动、积分签到与分销邀请码',
      '无缝接入 AI 智能模块升级为导购与售后机器人',
    ],
    repo_tree: `cool-mall-pro/
├── mall-admin/          # Vue3 + Element Plus 管理后台
├── mall-server/         # Midway / NestJS + TypeORM 服务端
│   └── src/modules/
│       ├── goods/       # 商品、分类、SKU、评价
│       ├── order/       # 订单、支付、物流、退款
│       ├── market/      # 优惠券、活动与会员
│       └── cs/          # 在线客服会话
├── mall-uni/            # cool-uni 跨端（微信小程序 / H5 / APP）
├── docker-compose.yml   # 一键部署 MySQL + Redis + API
└── DELIVERABLE.md       # 商业授权与打包发布说明`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/cool-mall-pro.git
cd cool-mall-pro && pnpm install
cp .env.example .env && docker compose up -d
pnpm --filter mall-uni build:mp-weixin`,
    repo_url: 'https://git.coolmart.local/releases/cool-mall-pro.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · 完整商城项目',
    is_featured: 1,
  },
  {
    id: 'CM-DRAMA-02',
    slug: 'kushi-short-drama',
    title: '酷视短剧系统',
    subtitle: '短视频与短剧合集分发平台，内置金币充值、会员订阅与分集解锁策略。',
    category: '商业系统',
    delivery_type: '小程序+源码',
    price: 499,
    original_price: 899,
    sold_count: 218,
    version: 'v2.6.0',
    updated_at: '2026-12-14',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', 'cool-uni', 'HLS 视频流', 'Redis'],
    platforms: ['微信小程序', 'H5', 'APP'],
    bonus_modules: ['AI 智能模块（价值 ¥299）', '消息通知模块（价值 ¥99）'],
    features: [
      '短剧合集管理、剧集批量导入与试看集数配置',
      '金币充值档位、连续包月 VIP 会员与激励视频解锁',
      '点赞、收藏、追剧记录与完播率数据看板',
      '多清晰度播放与 CDN 防盗链签名下发',
    ],
    repo_tree: `kushi-drama/
├── admin-web/           # 剧集排期、收益与用户后台
├── server-api/          # 鉴权、分集解锁、充值回调
│   └── src/modules/drama/
├── uni-client/          # 沉浸式上下滑播放器（小程序/H5）
└── scripts/seed.ts      # 演示剧单初始化脚本`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/kushi-drama.git
cd kushi-drama && bun install && bun run db:migrate
bun --filter uni-client build:mp-weixin`,
    repo_url: 'https://git.coolmart.local/releases/kushi-drama.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · 酷视短剧系统',
    is_featured: 1,
  },
  {
    id: 'CM-EDU-03',
    slug: 'paid-knowledge-ai',
    title: '知识付费系统（带 AI 客服）',
    subtitle: '面向课程、专栏与训练营的交付方案，内嵌 AI 知识库问答与课程伴学助手。',
    category: '商业系统',
    delivery_type: '小程序+源码',
    price: 499,
    original_price: 699,
    sold_count: 187,
    version: 'v2.9.1',
    updated_at: '2026-12-12',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', 'cool-uni', 'RAG 向量检索', 'Vue 3'],
    platforms: ['微信小程序', 'H5', 'PC 管理后台'],
    bonus_modules: ['AI 智能模块（价值 ¥299）', '客服聊天模块（价值 ¥199）', '消息通知模块（价值 ¥99）'],
    features: [
      '视频/音频/图文混排课程，支持试听章节与打卡进度',
      '基于课程讲义自动构建 AI 问答知识库，24h 答疑',
      '兑换码批量发卡、机构渠道分账与学习证书导出',
      '学员笔记、章节评论与订单发票申请',
    ],
    repo_tree: `knowledge-ai/
├── edu-admin/           # 课程编排、知识库切片管理
├── edu-server/          # 订单、学习进度、AI 问答接口
├── edu-uni/             # 移动端播放器与 AI 伴学抽屉
└── deploy/nginx.conf`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/knowledge-ai.git
cd knowledge-ai && pnpm install && pnpm build`,
    repo_url: 'https://git.coolmart.local/releases/knowledge-ai.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · 知识付费系统',
    is_featured: 1,
  },
  {
    id: 'CM-USED-04',
    slug: 'secondhand-market',
    title: '二手交易系统（闲置流转）',
    subtitle: '同城闲置发布、在线议价、担保交易与自提核销的一体化多端交易源码。',
    category: '商业系统',
    delivery_type: '小程序+源码',
    price: 599,
    original_price: 899,
    sold_count: 129,
    version: 'v1.8.4',
    updated_at: '2026-12-09',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', 'cool-uni', 'WebSocket', 'LBS 定位'],
    platforms: ['微信小程序', 'H5', 'APP'],
    bonus_modules: ['实名认证插件', '聊天单聊模块'],
    features: [
      '多图发布、成色标签、同城距离排序与关键词检索',
      '买家卖家实时私聊议价，发送商品卡片快捷下单',
      '平台担保收款、确认收货放款与纠纷仲裁工单',
      '违规内容审核队列与用户信用分体系',
    ],
    repo_tree: `secondhand-market/
├── market-admin/        # 商品审核、仲裁工单、资金对账
├── market-server/       # 担保订单、LBS、IM 网关
└── market-uni/          # 瀑布流首页、发布器、聊天气泡`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/secondhand-market.git
cd secondhand-market && pnpm install && docker compose up -d`,
    repo_url: 'https://git.coolmart.local/releases/secondhand-market.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · 二手交易系统',
    is_featured: 0,
  },
  {
    id: 'CM-FOOD-05',
    slug: 'takeout-ordering',
    title: '外卖点餐系统（堂食 + 配送）',
    subtitle: '扫码点餐、外卖配送与多规格加料 SKU，支持云小票机自动打印与骑手状态流转。',
    category: '商业系统',
    delivery_type: '小程序+源码',
    price: 499,
    original_price: 799,
    sold_count: 156,
    version: 'v2.2.0',
    updated_at: '2026-12-05',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', 'cool-uni', '易联云打印', 'MySQL'],
    platforms: ['微信小程序', 'H5'],
    bonus_modules: ['小票打印适配器', '桌码批量生成器'],
    features: [
      '堂食扫码、预约自提、同城外卖三种就餐模式切换',
      '左右联动点餐菜单、多规格温度/甜度/加料配置',
      '下单后自动触发后厨云小票打印与语音播报',
      '营业时间排班、配送费阶梯与门店打烊切换',
    ],
    repo_tree: `takeout-ordering/
├── pos-admin/           # 门店菜品、桌台与营业报表
├── pos-server/          # 接单、打印回调、配送状态
└── pos-uni/             # 微信小程序点餐客户端`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/takeout-ordering.git
cd takeout-ordering && pnpm install && pnpm dev`,
    repo_url: 'https://git.coolmart.local/releases/takeout-ordering.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · 外卖点餐系统',
    is_featured: 0,
  },
  {
    id: 'CM-AI-06',
    slug: 'ai-flow-knowledge-graph',
    title: 'AI 流程编排 + 知识库 + 知识图谱',
    subtitle: '可视化节点工作流编排引擎，集成文档切片向量库、知识图谱检索与多模型路由。',
    category: 'AI 模块',
    delivery_type: '服务端插件',
    price: 399,
    original_price: 599,
    sold_count: 274,
    version: 'v1.9.3',
    updated_at: '2026-12-20',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', 'Vue Flow', 'pgvector', 'OpenAI SDK'],
    platforms: ['PC 管理后台', 'REST / SSE API'],
    bonus_modules: ['Prompt 调试面板', '常用工作流 JSON 模板 12 套'],
    features: [
      '拖拽式节点编排：LLM、知识库检索、条件分支、HTTP 请求',
      'PDF / Markdown / 网页自动切片入库并支持混合召回',
      '实体关系抽取与轻量知识图谱可视化浏览',
      '统一兼容 OpenAI / DeepSeek / 通义 / 本地 Ollama 模型',
    ],
    repo_tree: `ai-flow-kg/
├── src/modules/ai-flow/ # 节点执行器与流式 SSE 控制器
├── src/modules/kb/      # 文档解析、向量索引、图谱抽取
└── web/flow-editor/     # Vue3 可视化工作流画布`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/ai-flow-kg.git
cd ai-flow-kg && pnpm install && pnpm run plugin:link`,
    repo_url: 'https://git.coolmart.local/releases/ai-flow-kg.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · AI 流程编排',
    is_featured: 1,
  },
  {
    id: 'CM-IM-07',
    slug: 'chat-im-module',
    title: '聊天系统（单聊 / 群聊 IM）',
    subtitle: '高并发 WebSocket 即时通讯模块，开箱支持单聊、群聊、已读回执与历史消息漫游。',
    category: '沟通客服',
    delivery_type: '小程序+源码',
    price: 299,
    original_price: 499,
    sold_count: 204,
    version: 'v2.4.0',
    updated_at: '2026-12-10',
    status: 'on_sale',
    tech_stack: ['Socket.IO', 'Redis Pub/Sub', 'cool-uni', 'TypeScript'],
    platforms: ['微信小程序', 'H5', 'APP', 'Web 后台'],
    bonus_modules: ['表情包资源包', '离线推送适配层'],
    features: [
      '断线自动重连、消息 ACK 去重与未读角标同步',
      '支持文本、图片、语音、商品卡片与引用回复',
      '群聊禁言、撤回消息、成员备注与@提醒',
      '基于 Redis 适配器支持多实例横向扩容',
    ],
    repo_tree: `cool-chat-im/
├── im-server/           # WebSocket 网关与会话持久化
├── im-uni/              # 跨端聊天会话列表与消息流
└── im-admin/            # 敏感词过滤与会话审计`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/cool-chat-im.git
cd cool-chat-im && pnpm install && pnpm start`,
    repo_url: 'https://git.coolmart.local/releases/cool-chat-im.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · 聊天系统',
    is_featured: 0,
  },
  {
    id: 'CM-CS-08',
    slug: 'wechat-ai-support',
    title: '微信智能客服模块',
    subtitle: '一键打通微信公众号与小程序客服消息，支持知识库自动应答与平滑转接人工坐席。',
    category: '沟通客服',
    delivery_type: '服务端插件',
    price: 199,
    original_price: 299,
    sold_count: 311,
    version: 'v1.5.2',
    updated_at: '2026-12-03',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', '微信开放平台', 'SSE'],
    platforms: ['微信公众号', '微信小程序', 'Web 坐席台'],
    bonus_modules: ['常见问题 FAQ 模板库'],
    features: [
      '微信客服消息加解密校验与 5 秒超时异步响应',
      '低置信度自动触发人工接管，坐席端弹窗提醒',
      '会话标签归档、客户来源追踪与接待时长统计',
    ],
    repo_tree: `wechat-ai-cs/
├── src/controller/wx.ts # 微信回调签名与消息分发
├── src/service/reply.ts # RAG 回复与人工转接状态机
└── web/seat-panel/      # 坐席接待工作台`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/wechat-ai-cs.git
cd wechat-ai-cs && pnpm install && pnpm build`,
    repo_url: 'https://git.coolmart.local/releases/wechat-ai-cs.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · 微信智能客服',
    is_featured: 0,
  },
  {
    id: 'CM-WALL-09',
    slug: 'ai-wallpaper-community',
    title: 'AI 壁纸社区（内容付费小程序）',
    subtitle: '竖屏图集瀑布流、创作者入驻审核、激励广告解锁原图与 VIP 下载权益源码。',
    category: 'AI 模块',
    delivery_type: '小程序+源码',
    price: 299,
    original_price: 499,
    sold_count: 143,
    version: 'v1.4.0',
    updated_at: '2026-11-28',
    status: 'on_sale',
    tech_stack: ['cool-admin-node', 'cool-uni', 'OSS 对象存储'],
    platforms: ['微信小程序', 'H5'],
    bonus_modules: ['图片水印与缩略图批处理脚本'],
    features: [
      '按手机/桌面/平板分辨率分类，支持标签聚合检索',
      '激励视频广告解锁原图下载，内置每日额度控制',
      '创作者分成结算、壁纸投稿审核与热门榜单',
    ],
    repo_tree: `ai-wallpaper/
├── wall-admin/          # 审核流、广告位与结算台
├── wall-server/         # 图集接口与签名原图下发
└── wall-uni/            # 双列瀑布流与预览下载器`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/ai-wallpaper.git
cd ai-wallpaper && pnpm install && pnpm dev`,
    repo_url: 'https://git.coolmart.local/releases/ai-wallpaper.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · AI 壁纸社区',
    is_featured: 0,
  },
  {
    id: 'CM-DESK-10',
    slug: 'cool-admin-desktop',
    title: 'COOL ADMIN 桌面端（多应用平台）',
    subtitle: '基于 Electron + Vue 3 的跨平台桌面工作台，支持多后台聚合挂载、本地插件与自动更新。',
    category: '插件工具',
    delivery_type: '桌面端源码',
    price: 399,
    original_price: 599,
    sold_count: 96,
    version: 'v1.2.1',
    updated_at: '2026-11-22',
    status: 'on_sale',
    tech_stack: ['Electron', 'Vue 3', 'TypeScript', 'electron-builder'],
    platforms: ['macOS (Apple Silicon / Intel)', 'Windows 10/11'],
    bonus_modules: ['自动更新服务端配置', '签名打包 CI 脚本'],
    features: [
      '单窗口多标签切换不同客户或环境的后台站点',
      '系统托盘常驻、原生消息通知与快捷键唤起',
      '内置 GitHub Releases / OSS 自动热更新链路',
    ],
    repo_tree: `cool-desktop/
├── electron/main/       # 主进程、托盘与自动更新
├── renderer/            # Vue3 应用市场与多标签壳
└── .github/workflows/   # macOS / Windows 自动构建`,
    deploy_cmd: `git clone https://git.coolmart.local/releases/cool-desktop.git
cd cool-desktop && pnpm install && pnpm build:mac`,
    repo_url: 'https://git.coolmart.local/releases/cool-desktop.git',
    demo_url: 'https://cool-admin.com/plugin',
    source_ref: 'cool-admin 插件市场 · COOL ADMIN 桌面端',
    is_featured: 0,
  },
];

export const CLONE_PRESETS = [
  {
    key: 'cool-work-ai',
    title: 'CoolWork 智能 AI 工作助手',
    subtitle: '面向团队的本地与云端 AI 办公助理，支持快捷指令、纪要生成与插件工具调用。',
    category: 'AI 模块' as const,
    delivery_type: '桌面端源码' as const,
    price: 349,
    original_price: 549,
    version: 'v1.1.0',
    tech_stack: ['Electron', 'cool-admin-node', 'MCP 工具协议'],
    platforms: ['macOS', 'Windows', 'Web'],
    source_ref: 'cool-admin 插件市场 · CoolWork',
  },
  {
    key: 'cool-msg-notify',
    title: '消息通知中心模块',
    subtitle: '聚合短信、邮件、微信模板消息、飞书与钉钉机器人通知的统一投递插件。',
    category: '插件工具' as const,
    delivery_type: '服务端插件' as const,
    price: 99,
    original_price: 199,
    version: 'v2.0.4',
    tech_stack: ['cool-admin-node', 'BullMQ', 'Redis'],
    platforms: ['服务端插件', 'PC 管理后台'],
    source_ref: 'cool-admin 插件市场 · 消息通知模块',
  },
  {
    key: 'cool-local-coder',
    title: 'AI 极速编码本地版',
    subtitle: '结合 cool-admin CRUD 规范的本地代码生成辅助模块，自动输出实体、控制器与前端表格。',
    category: '插件工具' as const,
    delivery_type: '服务端插件' as const,
    price: 259,
    original_price: 399,
    version: 'v1.3.2',
    tech_stack: ['cool-admin-node', 'AST 生成器', 'TypeScript'],
    platforms: ['CLI', 'PC 管理后台'],
    source_ref: 'cool-admin 插件市场 · AI 极速编码',
  },
];
