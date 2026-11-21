# Life Atlas｜人生图鉴 — 阿里云 2核2G ECS 备案与上线指南

本目录提供专为 **2核2G 阿里云 ECS** 打造的零依赖极轻生产服务端（内存仅约 40MB，无需安装 `node_modules`，直接复用全部 21 表 SQLite 业务、微信一键登录、免费内容安全校验与情侣 2 人 / 家人 6 人共同编辑）。

---

## 第一阶段：在阿里云免费完成个人 ICP 备案（约 7~15 天）

> 前提：你的阿里云 ECS 剩余有效期需不少于 3 个月（到明年 10 月完全满足）。

1. **购买域名并实名认证**
   - 在阿里云「域名注册」购买一个普通域名（推荐 `.cn` 或 `.com`，首年约 20~40 元）。
   - 立即在域名控制台提交**个人身份证实名认证**（约 1~2 天通过；实名满 3 天后即可提交备案）。
2. **领取免费备案服务号**
   - 登录阿里云控制台 → 搜索 **「ICP 备案」** → 申请备案服务号 → 绑定你这台 2核2G ECS。
3. **手机「阿里云 App」提交个人备案**
   - 上传身份证正反面、完成人脸核验。
   - **填写建议（避开驳回）**：
     - 网站/服务名称：写朴素的个人记录工具名（如 `人生生活记录`、`个人日常手账`），**不要**包含 `中国/官方/社交/社区/平台/论坛/商城` 等词汇；
     - 备注说明：`个人微信小程序后端接口及个人与家庭生活记录工具，不涉及经营与公开社交`。
4. **接听初审电话 + 工信部短信核验**
   - 阿里云初审电话通常 1 个工作日内打来；
   - 收到工信部核验短信后，**24 小时内**点击短信内链接完成核验；
   - 审核期间请**不要**让该域名解析出可打开的网页，耐心等待 5~12 个工作日下号。

---

## 第二阶段：备案下号后 5 分钟部署到阿里云 ECS（Ubuntu / Debian 示例）

### 第 1 步：放行阿里云安全组端口
在阿里云 ECS 控制台 → **安全组 → 入方向规则**，放行：
- `TCP 80`（Caddy 自动申请免费 HTTPS 证书校验用）
- `TCP 443`（微信小程序 HTTPS 正式接口用）

### 第 2 步：在域名解析里指向你的 ECS 公网 IP
去阿里云「云解析 DNS」为你的域名添加一条 **A 记录**：
- 主机记录：`api`（形成 `api.你的域名.com`）
- 记录值：你的阿里云 ECS 公网 IP

### 第 3 步：在 ECS 安装 Node.js 22+ 与 Caddy（自动免费 HTTPS）
SSH 登录到你的阿里云 ECS 后执行：

```bash
# 1. 安装 Node.js 22 LTS（内置 node:sqlite，零外部依赖）
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. 安装 Caddy（自动免费申请并续签 HTTPS 证书）
sudo apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update && sudo apt-get install -y caddy
```

### 第 4 步：上传精简后端代码到 `/opt/life-atlas`
只需要把项目里的 **3 个文件** 上传到 ECS（用 `scp`、WinSCP 或 FinalShell 均可）：
- `/opt/life-atlas/cloudflare/mp-api.mjs`
- `/opt/life-atlas/cloudflare/d1-schema-v2.sql`
- `/opt/life-atlas/deploy/aliyun/server.mjs`
- `/opt/life-atlas/deploy/aliyun/.env.example`

### 第 5 步：填入你的微信小程序 AppSecret 并启动开机自启
```bash
cd /opt/life-atlas
cp deploy/aliyun/.env.example deploy/aliyun/.env
nano deploy/aliyun/.env
# 把 WECHAT_APP_SECRET 替换为你自己的真实 AppSecret 后保存退出

# 安装 systemd 守护进程（开机自启 + 崩溃自动重启）
sudo cp deploy/aliyun/life-atlas.service /etc/systemd/system/life-atlas.service
sudo systemctl daemon-reload
sudo systemctl enable --now life-atlas

# 验证本地后端是否已启动
curl http://127.0.0.1:3080/health
```

### 第 6 步：配置 Caddy 一键启用免费 HTTPS
```bash
# 把下面命令中的 api.你的域名.com 换成你的真实备案子域名
sudo tee /etc/caddy/Caddyfile > /dev/null <<'EOF'
api.你的域名.com {
    encode gzip
    reverse_proxy 127.0.0.1:3080
}
EOF

sudo systemctl reload caddy

# 用电脑或手机浏览器打开验证（看到 {"ok":true,...} 即大功告成！）
curl https://api.你的域名.com/health
```

---

## 第三阶段：微信小程序后台配置与正式提审

1. 登录 **微信公众平台**（AppID：`wx84f05125d80772ea`）→ **开发管理 → 开发设置 → 服务器域名**：
   - `request合法域名`：`https://api.你的域名.com`
   - `uploadFile合法域名`：`https://api.你的域名.com`
2. 前往 **设置 → 服务内容声明 → 用户隐私保护指引**，如实勾选补充：
   - 收集你选中的照片或视频信息（用于记录个人与家庭经历照片）
   - 访问你的相册（仅写入权限，用于保存人生记忆卡片到手机相册）
   - 读取/写入剪切板（用于复制共同清单邀请码与导出个人备份）
3. 修改本地 [miniprogram/services/config.ts](file:///d:/project/手表/miniprogram/services/config.ts) 中的 `API_BASE_URL`：
   ```ts
   export const API_BASE_URL = "https://api.你的域名.com";
   ```
   然后运行 `npm run build:mp`，在微信开发者工具中点击右上角 **「上传」**，到微信公众平台提交审核即可！

---

## 日常数据备份（一条命令）
所有用户数据、清单、回忆与上传照片都在单个 SQLite 文件 `/opt/life-atlas/data/life-atlas-mp.sqlite` 中。定期备份只需：
```bash
cp /opt/life-atlas/data/life-atlas-mp.sqlite /opt/life-atlas/backup-$(date +%F).sqlite
```
