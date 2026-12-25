# mihome-override

基于 Mihomo（Clash Meta）内核的个人双端覆写脚本仓库，**不包含任何代理节点、订阅链接、密码或密钥**，仅动态覆写策略组、分流规则、DNS、嗅探及内核参数。

## 文件说明

| 文件 | 适用客户端 | 说明 |
| :--- | :--- | :--- |
| `sparkle-override.js` | **Sparkle（原 Mihomo Party）** / Clash Verge Rev / Clash Nyanpasu | JavaScript 覆写脚本（`function main(config)`） |
| `openclash-overwrite.sh` | **OpenClash（OpenWrt 软路由）** | 开发者选项自定义覆写脚本（Shell + Ruby） |
| `shadowrocket.conf` | **Shadowrocket（iOS 小火箭）** | 远程配置文件，内置 Apple Intelligence / Siri / ChatGPT 扩展分流与苹果下载直连 |

---

## 使用方法

### 1. Sparkle / Clash Verge Rev / Clash Nyanpasu

直接添加远程 JS 覆写链接（建议设置为全局覆写或绑定到指定订阅）：

```text
https://raw.githubusercontent.com/pr1smx/mihome-override/main/sparkle-override.js
```

> 如需代理加速拉取，可使用 jsDelivr：
> `https://testingcf.jsdelivr.net/gh/pr1smx/mihome-override@main/sparkle-override.js`

### 2. OpenClash（OpenWrt）

1. 进入 OpenClash → **覆写设置** → **开发者选项**，勾选启用自定义覆写脚本。
2. 将 `openclash-overwrite.sh` 的内容复制到脚本编辑框并保存应用；或在路由器 SSH 中直接拉取：

```sh
curl -fsSL https://raw.githubusercontent.com/pr1smx/mihome-override/main/openclash-overwrite.sh -o /etc/openclash/custom/openclash_custom_overwrite.sh
chmod +x /etc/openclash/custom/openclash_custom_overwrite.sh
```

### 3. Shadowrocket（iOS 小火箭）

在 Shadowrocket → **配置** → 右上角 `+` → 粘贴下方远程配置链接下载并启用：

```text
https://raw.githubusercontent.com/pr1smx/mihome-override/main/shadowrocket.conf
```

> 如需国内直连加速拉取，可使用 jsDelivr：
> `https://testingcf.jsdelivr.net/gh/pr1smx/mihome-override@main/shadowrocket.conf`

---

## 核心特性

- **零节点泄露**：不写死任何机场/自建节点、服务器域名或控制器密钥。
- **动态地区分组**：自动读取订阅中的 `proxies`，按名称归类为美国、日本、香港、台湾、狮城、韩国及其他节点（`url-test`，间隔 300s，容差 50ms）；无对应节点的地区不会创建空分组。
- **精简策略组设计**：
  - `🤖 AI服务` 汇总 OpenAI、Gemini、Antigravity（反重力）、Apple Intelligence（`category-ai-!cn` / `openai` / `antigravity` / `apple-intelligence`），并内置 ChatGPT iOS 登录与 Apple Intelligence 防回退规则（`stun.cloudflare.com`、`challenges.cloudflare.com`、`attester.gateway.icloud.com`、`mask-api.icloud.com`、`mask.icloud.com`、`apple-relay.cloudflare.com` 及 `gs-loc-cn` / `gspe35-ssl` / `configuration.ls` / `smp-device-content` / `guzzoni` / `smoot` / PCC / `siri` 等域名与关键字），优先避开香港地区节点；普通 Apple 下载更新与 iCloud 基础网关保持直连。
  - `🎥 流媒体` 统一合并 YouTube / AppleTV+ / Netflix / Disney+ / HBO / PrimeVideo / Emby / Spotify / Bahamut / TikTok / 国外媒体。
  - Apple APNs（含收窄后的 `push-apple.com.akadns.net` 与 9 条 IP 段）与苹果下载更新规则直接前置直连，不占用独立策略组；`🍎 苹果服务` 默认直连。
  - `🔀 非标端口` 默认直连，移除冗余的 `🐟 遵循规则` 中转组。
- **新版 MRS 二进制规则集**：全面升级为 Aethersailor 新版 `*_Domain.mrs` + `*_IP.mrs`（`no-resolve`）+ `Custom_Direct_Classical_Port.yaml`，其中 `Custom_Direct_Domain.mrs` 每 30 分钟自动更新，加载更快、占用内存更低；移除已弃用的 `google-cn` 与 `Copilot` 分流。
- **完善 Fake-IP 过滤**：内置完整 Fake-IP 黑名单过滤（含 `oc-cn-domain`），补全 Apple APNs / Passkey / AASA 的 CNAME 域名（如 `+.push-apple.com.akadns.net`、`+.courier-push-apple.com.akadns.net`、`+.apple.com.edgekey.net`、`init-p01md.apple.com`、`bag.itunes.apple.com`），避免设备离开 Wi-Fi 后推送连接卡在 Fake-IP 上；同时移除了 `proxy.golang.org`、`stun.l.google.com`、`+.nflxvideo.net`、`+.media.dssott.com` 等海外域名以免经国内 DNS 解析。
- **本地补充自建域名**：如需给个人自建/中转服务器域名加直连规则，请在本地客户端的规则或脚本顶部 `CUSTOM_DIRECT_RULES` / `rules` 自行追加，勿上传至公开仓库。
