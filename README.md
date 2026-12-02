# mihome-override

基于 Mihomo（Clash Meta）内核的个人双端覆写脚本仓库，**不包含任何代理节点、订阅链接、密码或密钥**，仅动态覆写策略组、分流规则、DNS、嗅探及内核参数。

## 文件说明

| 文件 | 适用客户端 | 说明 |
| :--- | :--- | :--- |
| `sparkle-override.js` | **Sparkle（原 Mihomo Party）** / Clash Verge Rev / Clash Nyanpasu | JavaScript 覆写脚本（`function main(config)`） |
| `openclash-overwrite.sh` | **OpenClash（OpenWrt 软路由）** | 开发者选项自定义覆写脚本（Shell + Ruby） |

---

## 使用方法

### 1. Sparkle / Clash Verge Rev / Clash Nyanpasu

直接添加远程 JS 覆写链接（建议设置为全局覆写或绑定到指定订阅）：

```text
https://raw.githubusercontent.com/u83XtNuWpQcS/mihome-override/main/sparkle-override.js
```

> 如需代理加速拉取，可使用 jsDelivr：
> `https://testingcf.jsdelivr.net/gh/u83XtNuWpQcS/mihome-override@main/sparkle-override.js`

### 2. OpenClash（OpenWrt）

1. 进入 OpenClash → **覆写设置** → **开发者选项**，勾选启用自定义覆写脚本。
2. 将 `openclash-overwrite.sh` 的内容复制到脚本编辑框并保存应用；或在路由器 SSH 中直接拉取：

```sh
curl -fsSL https://raw.githubusercontent.com/u83XtNuWpQcS/mihome-override/main/openclash-overwrite.sh -o /etc/openclash/custom/openclash_custom_overwrite.sh
chmod +x /etc/openclash/custom/openclash_custom_overwrite.sh
```

---

## 核心特性

- **零节点泄露**：不写死任何机场/自建节点、服务器域名或控制器密钥。
- **动态地区分组**：自动读取订阅中的 `proxies`，按名称归类为美国、日本、香港、台湾、狮城、韩国及其他节点（`url-test`，间隔 300s，容差 50ms）；无对应节点的地区不会创建空分组。
- **AI / TikTok 避开香港**：`🤖 ChatGPT`、`🤖 Copilot`、`🤖 AI服务`、`🎶 TikTok`、`🤖 苹果AI服务` 策略组优先使用非香港地区节点。
- **Fake-IP + 规则分流**：内置完整 Fake-IP 黑名单过滤（含 `oc-cn-domain`）、Aethersailor 规则集、Apple APNs、流媒体/游戏/AI/社交媒体精细分流与域名嗅探。
- **本地补充自建域名**：如需给个人自建/中转服务器域名加直连规则，请在本地客户端的规则或脚本顶部 `CUSTOM_DIRECT_RULES` / `rules` 自行追加，勿上传至公开仓库。
