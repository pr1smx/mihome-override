/**
 * Mihomo (Clash Meta) 全局/单订阅覆写脚本
 * 适用客户端：Sparkle（原 Mihomo Party）、Clash Verge Rev、Clash Nyanpasu
 *
 * 说明：
 * - 仅覆写策略组、分流规则、DNS、嗅探及内核优化参数，不包含任何个人代理节点或敏感信息。
 * - 自动读取订阅中的 proxies，并按地区动态生成测速分组（无节点的地区自动隐藏，避免空分组报错）。
 * - 未命中常见地区关键词的自建/自定义节点，会自动归入「🌍 其他节点」，同时保留在手动选择与自动选择中。
 */

const URL_TEST_URL = "https://www.gstatic.com/generate_204";
const URL_TEST_INTERVAL = 300;
const URL_TEST_TOLERANCE = 50;

// 过滤订阅中常见的信息类伪节点（如果过滤后无节点，则自动回退保留全部节点）
const EXCLUDE_INFO_REGEX =
  /剩余流量|套餐到期|过期时间|官网|重置流量|距离下次重置|流量重置|Traffic|Expire|Website/i;

// 地区分组定义（按匹配优先级）
const REGION_DEFS = [
  {
    name: "🇺🇸 美国节点",
    regex:
      /美国|美國|美西|美东|US|USA|United\s?States|洛杉矶|圣何塞|硅谷|西雅图|芝加哥|纽约|达拉斯|凤凰城|波特兰|亚特兰大|迈阿密|拉斯维加斯|丹佛|华盛顿|弗吉尼亚|俄勒冈|加州|Los\s?Angeles|San\s?Jose|Seattle|New\s?York|Dallas|Chicago|Silicon/i,
  },
  {
    name: "🇯🇵 日本节点",
    regex: /日本|JP|Japan|东京|大阪|埼玉|福冈|名古屋|Tokyo|Osaka|Saitama/i,
  },
  {
    name: "🇭🇰 香港节点",
    regex: /香港|HK|Hong\s?Kong|九龙|新界|深港|沪港|广港/i,
  },
  {
    name: "🇹🇼 台湾节点",
    regex: /台湾|台灣|TW|Taiwan|台北|新北|彰化|高雄|台中|Taipei/i,
  },
  {
    name: "🇸🇬 狮城节点",
    regex: /新加坡|狮城|獅城|SG|Singapore/i,
  },
  {
    name: "🇰🇷 韩国节点",
    regex: /韩国|韓國|KR|Korea|首尔|春川|釜山|Seoul/i,
  },
];

// 自定义前置直连域名（如需放行自己的中转/自建域名，可在此追加）
const CUSTOM_DIRECT_RULES = [
  "DOMAIN,cable.auth.com,DIRECT",
  "DOMAIN-SUFFIX,app-site-association.cdn-apple.com,DIRECT",
  "DOMAIN-SUFFIX,app-site-association.networking.apple,DIRECT",
  "DOMAIN-SUFFIX,anydesk.com,DIRECT",
  "DOMAIN-SUFFIX,anydesk.com.cn,DIRECT",
  "DOMAIN-SUFFIX,ljsy111.com,DIRECT",
  "DOMAIN-SUFFIX,mzf.mapay.cc,DIRECT",
  "DOMAIN-SUFFIX,v4.plex.tv,DIRECT",
  "DOMAIN-SUFFIX,plex.direct,DIRECT",
];

// 分流规则
const RULES = [
  ...CUSTOM_DIRECT_RULES,
  "GEOSITE,private,🎯 全球直连",
  "GEOIP,private,🎯 全球直连,no-resolve",
  "RULE-SET,Custom_Direct_Domain,🎯 全球直连",
  "RULE-SET,Custom_Direct_IP,🎯 全球直连,no-resolve",
  "RULE-SET,Custom_Direct_Port,🎯 全球直连",
  "RULE-SET,Custom_Proxy_Domain,🚀 手动选择",
  "RULE-SET,Custom_Proxy_IP,🚀 手动选择,no-resolve",
  "GEOSITE,category-games@cn,🎯 全球直连",
  "RULE-SET,Steam_CDN_Domain,🎯 全球直连",
  "RULE-SET,Steam_CDN_IP,🎯 全球直连,no-resolve",
  "GEOSITE,category-game-platforms-download,🎯 全球直连",
  "GEOSITE,category-public-tracker,🎯 全球直连",
  "GEOSITE,category-communication,🚀 手动选择",
  "GEOSITE,category-social-media-!cn,🚀 手动选择",
  "GEOSITE,github,🚀 手动选择",
  "GEOSITE,openai,🤖 AI服务",
  "DOMAIN,stun.cloudflare.com,🤖 AI服务",
  "DOMAIN-SUFFIX,challenges.cloudflare.com,🤖 AI服务",
  "DOMAIN,attester.gateway.icloud.com,🤖 AI服务",
  "DOMAIN,mask-api.icloud.com,🤖 AI服务",
  "DOMAIN,mask.icloud.com,🤖 AI服务",
  "DOMAIN,apple-relay.cloudflare.com,🤖 AI服务",
  "DOMAIN,gs-loc-cn.apple.com,🤖 AI服务",
  "DOMAIN,gspe35-ssl.ls.apple.com,🤖 AI服务",
  "DOMAIN,configuration.ls.apple.com,🤖 AI服务",
  "DOMAIN,smp-device-content.apple.com,🤖 AI服务",
  "DOMAIN,guzzoni.apple.com,🤖 AI服务",
  "DOMAIN-SUFFIX,smoot.apple.com,🤖 AI服务",
  "DOMAIN-SUFFIX,apple-cloudcompute.com,🤖 AI服务",
  "DOMAIN,privatecloudcompute.apple.com,🤖 AI服务",
  "DOMAIN,pcc-configurations.apple.com,🤖 AI服务",
  "DOMAIN,pcc-gateway.icloud.com,🤖 AI服务",
  "DOMAIN-KEYWORD,apple-intelligence,🤖 AI服务",
  "DOMAIN-KEYWORD,apple-relay,🤖 AI服务",
  "DOMAIN-KEYWORD,siri,🤖 AI服务",
  "DOMAIN-SUFFIX,smoot.apple.cn,🤖 AI服务",
  "DOMAIN-SUFFIX,ls.apple.com,🤖 AI服务",
  "DOMAIN,gateway.icloud.com,🤖 AI服务",
  "DOMAIN,setup.icloud.com,🤖 AI服务",
  "DOMAIN-KEYWORD,acsegateway,🤖 AI服务",
  "DOMAIN,inference.issuer.apple.com,🤖 AI服务",
  "DOMAIN,waitlist.issuer.apple.com,🤖 AI服务",
  "DOMAIN,pcc-gateway.apple.com,🤖 AI服务",
  "DOMAIN,ropes.apple.com,🤖 AI服务",
  "DOMAIN,cp4.cloudflare.com,🤖 AI服务",
  "DOMAIN-KEYWORD,antigravity,🤖 AI服务",
  "GEOSITE,category-ai-!cn,🤖 AI服务",
  "GEOSITE,apple-intelligence,🤖 AI服务",
  "GEOSITE,category-speedtest,🚀 测速工具",
  "GEOSITE,steam,🎮 游戏平台",
  "GEOSITE,youtube,🎥 流媒体",
  "GEOSITE,apple-tvplus,🎥 流媒体",
  "GEOSITE,tiktok,🎥 流媒体",
  "GEOSITE,netflix,🎥 流媒体",
  "GEOSITE,disney,🎥 流媒体",
  "GEOSITE,hbo,🎥 流媒体",
  "GEOSITE,primevideo,🎥 流媒体",
  "GEOSITE,category-emby,🎥 流媒体",
  "GEOSITE,spotify,🎥 流媒体",
  "GEOSITE,bahamut,🎥 流媒体",
  "GEOSITE,category-entertainment,🎥 流媒体",
  "DOMAIN-SUFFIX,push.apple.com,🎯 全球直连",
  "DOMAIN-SUFFIX,push-apple.com.akadns.net,🎯 全球直连",
  "DOMAIN-KEYWORD,apple.com.edgekey.net,🎯 全球直连",
  "IP-CIDR,17.249.0.0/16,🎯 全球直连,no-resolve",
  "IP-CIDR,17.252.0.0/16,🎯 全球直连,no-resolve",
  "IP-CIDR,17.57.144.0/22,🎯 全球直连,no-resolve",
  "IP-CIDR,17.188.128.0/18,🎯 全球直连,no-resolve",
  "IP-CIDR,17.188.20.0/23,🎯 全球直连,no-resolve",
  "IP-CIDR6,2620:149:a44::/48,🎯 全球直连,no-resolve",
  "IP-CIDR6,2403:300:a42::/48,🎯 全球直连,no-resolve",
  "IP-CIDR6,2403:300:a51::/48,🎯 全球直连,no-resolve",
  "IP-CIDR6,2a01:b740:a42::/48,🎯 全球直连,no-resolve",
  "DOMAIN-SUFFIX,iosapps.itunes.apple.com,🎯 全球直连",
  "DOMAIN-SUFFIX,osxapps.itunes.apple.com,🎯 全球直连",
  "DOMAIN,downloaddispatch.itunes.apple.com,🎯 全球直连",
  "DOMAIN-SUFFIX,mzstatic.com,🎯 全球直连",
  "DOMAIN,updates.cdn-apple.com,🎯 全球直连",
  "DOMAIN,updates-http.cdn-apple.com,🎯 全球直连",
  "DOMAIN,swcdn.apple.com,🎯 全球直连",
  "DOMAIN,swdist.apple.com,🎯 全球直连",
  "DOMAIN,swdownload.apple.com,🎯 全球直连",
  "DOMAIN,swscan.apple.com,🎯 全球直连",
  "DOMAIN,swquery.apple.com,🎯 全球直连",
  "DOMAIN,mesu.apple.com,🎯 全球直连",
  "DOMAIN,appldnld.apple.com,🎯 全球直连",
  "DOMAIN,appldnld.g.aaplimg.com,🎯 全球直连",
  "DOMAIN-SUFFIX,safebrowsing.apple,🚀 手动选择",
  "GEOSITE,apple,🍎 苹果服务",
  "GEOSITE,microsoft,Ⓜ️ 微软服务",
  "GEOSITE,googlefcm,🚀 手动选择",
  "GEOSITE,google,🚀 手动选择",
  "GEOSITE,category-games,🎮 游戏平台",
  "GEOSITE,category-ecommerce,🚀 手动选择",
  "GEOSITE,gfw,🚀 手动选择",
  "GEOIP,telegram,🚀 手动选择,no-resolve",
  "GEOIP,twitter,🚀 手动选择,no-resolve",
  "GEOIP,facebook,🚀 手动选择,no-resolve",
  "GEOIP,google,🚀 手动选择,no-resolve",
  "GEOIP,netflix,🎥 流媒体,no-resolve",
  "GEOSITE,cn,🎯 全球直连",
  "GEOIP,cn,🎯 全球直连,no-resolve",
  "RULE-SET,Custom_Port_Direct,🔀 非标端口",
  "MATCH,🐟 漏网之鱼",
];

// 外部规则集（优先使用 Aethersailor 新版 MRS 二进制格式）
const RULE_PROVIDERS = {
  Custom_Direct_Domain: {
    type: "http",
    behavior: "domain",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_Domain.mrs",
    path: "./ruleset/Custom_Direct_Domain.mrs",
    interval: 1800,
  },
  Custom_Direct_IP: {
    type: "http",
    behavior: "ipcidr",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_IP.mrs",
    path: "./ruleset/Custom_Direct_IP.mrs",
    interval: 28800,
  },
  Custom_Direct_Port: {
    type: "http",
    behavior: "classical",
    format: "yaml",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_Classical_Port.yaml",
    path: "./ruleset/Custom_Direct_Classical_Port.yaml",
    interval: 28800,
  },
  Custom_Proxy_Domain: {
    type: "http",
    behavior: "domain",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Proxy_Domain.mrs",
    path: "./ruleset/Custom_Proxy_Domain.mrs",
    interval: 28800,
  },
  Custom_Proxy_IP: {
    type: "http",
    behavior: "ipcidr",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Proxy_IP.mrs",
    path: "./ruleset/Custom_Proxy_IP.mrs",
    interval: 28800,
  },
  Steam_CDN_Domain: {
    type: "http",
    behavior: "domain",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Steam_CDN_Domain.mrs",
    path: "./ruleset/Steam_CDN_Domain.mrs",
    interval: 28800,
  },
  Steam_CDN_IP: {
    type: "http",
    behavior: "ipcidr",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Steam_CDN_IP.mrs",
    path: "./ruleset/Steam_CDN_IP.mrs",
    interval: 28800,
  },
  Custom_Port_Direct: {
    type: "http",
    behavior: "classical",
    format: "yaml",
    url: "https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Port_Direct.yaml",
    path: "./ruleset/Custom_Port_Direct.yaml",
    interval: 28800,
  },
  "oc-cn-domain": {
    type: "http",
    behavior: "domain",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/cn.mrs",
    path: "./ruleset/oc-cn-domain.mrs",
    interval: 43200,
  },
};

// Fake-IP 过滤列表
const FAKE_IP_FILTER = [
  "*.lan",
  "*.localdomain",
  "*.example",
  "*.invalid",
  "*.localhost",
  "*.test",
  "*.local",
  "*.home.arpa",
  "*.direct",
  "cable.auth.com",
  "network-test.debian.org",
  "detectportal.firefox.com",
  "resolver1.opendns.com",
  "global.turn.twilio.com",
  "global.stun.twilio.com",
  "app.yinxiang.com",
  "injections.adguard.org",
  "localhost.*.weixin.qq.com",
  "*.blzstatic.cn",
  "*.cmpassport.com",
  "id6.me",
  "open.e.189.cn",
  "opencloud.wostore.cn",
  "id.mail.wo.cn",
  "mdn.open.wo.cn",
  "hmrz.wo.cn",
  "nishub1.10010.com",
  "enrichgw.10010.com",
  "*.wosms.cn",
  "*.jegotrip.com.cn",
  "*.icitymobile.mobi",
  "*.pingan.com.cn",
  "*.cmbchina.com",
  "*.10099.com.cn",
  "*.microdone.cn",
  "PDC._msDCS.*.*",
  "DC._msDCS.*.*",
  "GC._msDCS.*.*",
  "time.*.com",
  "time.*.gov",
  "time.*.edu.cn",
  "time.*.apple.com",
  "time-ios.apple.com",
  "time1.*.com",
  "time2.*.com",
  "time3.*.com",
  "time4.*.com",
  "time5.*.com",
  "time6.*.com",
  "time7.*.com",
  "ntp.*.com",
  "ntp1.*.com",
  "ntp2.*.com",
  "ntp3.*.com",
  "ntp4.*.com",
  "ntp5.*.com",
  "ntp6.*.com",
  "ntp7.*.com",
  "*.time.edu.cn",
  "*.ntp.org.cn",
  "+.pool.ntp.org",
  "time1.cloud.tencent.com",
  "music.163.com",
  "*.music.163.com",
  "*.126.net",
  "musicapi.taihe.com",
  "music.taihe.com",
  "songsearch.kugou.com",
  "trackercdn.kugou.com",
  "*.kuwo.cn",
  "api-jooxtt.sanook.com",
  "api.joox.com",
  "joox.com",
  "y.qq.com",
  "*.y.qq.com",
  "streamoc.music.tc.qq.com",
  "mobileoc.music.tc.qq.com",
  "isure.stream.qqmusic.qq.com",
  "dl.stream.qqmusic.qq.com",
  "aqqmusic.tc.qq.com",
  "amobile.music.tc.qq.com",
  "*.xiami.com",
  "*.music.migu.cn",
  "music.migu.cn",
  "+.msftconnecttest.com",
  "+.msftncsi.com",
  "localhost.ptlogin2.qq.com",
  "localhost.sec.qq.com",
  "+.qq.com",
  "+.tencent.com",
  "+.srv.nintendo.net",
  "*.n.n.srv.nintendo.net",
  "+.cdn.nintendo.net",
  "+.stun.playstation.net",
  "xbox.*.*.microsoft.com",
  "*.*.xboxlive.com",
  "xbox.*.microsoft.com",
  "xnotify.xboxlive.com",
  "+.battle.net",
  "+.battlenet.com.cn",
  "+.wotgame.cn",
  "+.wggames.cn",
  "+.wowsgame.cn",
  "+.wargaming.net",
  "stun.*.*",
  "stun.*.*.*",
  "+.stun.*.*",
  "+.stun.*.*.*",
  "+.stun.*.*.*.*",
  "+.stun.*.*.*.*.*",
  "heartbeat.belkin.com",
  "*.linksys.com",
  "*.linksyssmartwifi.com",
  "*.router.asus.com",
  "mesu.apple.com",
  "swscan.apple.com",
  "swquery.apple.com",
  "swdownload.apple.com",
  "swcdn.apple.com",
  "swdist.apple.com",
  "lens.l.google.com",
  "na.b.g-tun.com",
  "*.square-enix.com",
  "*.finalfantasyxiv.com",
  "*.ffxiv.com",
  "*.ff14.sdo.com",
  "ff.dorado.sdo.com",
  "*.mcdn.bilivideo.cn",
  "shark007.net",
  "Mijia Cloud",
  "+.cmbchina.com",
  "+.cmbimg.com",
  "local.adguard.org",
  "+.sandai.net",
  "+.n0808.com",
  "+.uu.163.com",
  "ps.res.netease.com",
  "+.pub.3gppnetwork.org",
  "app-site-association.cdn-apple.com",
  "app-site-association.networking.apple",
  "+.push.apple.com",
  "+.push-apple.com.akadns.net",
  "+.courier-push-apple.com.akadns.net",
  "+.apple.com.edgekey.net",
  "init-p01md.apple.com",
  "bag.itunes.apple.com",
  "+.icloud.com",
  "idmsa.apple.com",
  "gsa.apple.com",
  "appleid.apple.com",
  "rule-set:oc-cn-domain",
];

// 域名嗅探
const SNIFFER_CONFIG = {
  enable: true,
  "override-destination": true,
  "parse-pure-ip": true,
  "force-dns-mapping": true,
  sniff: {
    QUIC: { ports: [443] },
    TLS: { ports: [443, 8443] },
    HTTP: { ports: [80, "8080-8880"], "override-destination": true },
  },
  "force-domain": [
    "+.netflix.com",
    "+.nflxvideo.net",
    "+.amazonaws.com",
    "+.media.dssott.com",
  ],
  "skip-domain": [
    "Mijia Cloud",
    "dlg.io.mi.com",
    "+.oray.com",
    "+.sunlogin.net",
    "+.push.apple.com",
  ],
};

function uniq(arr) {
  return [...new Set(arr.filter(Boolean))];
}

function buildUrlTestGroup(name, proxies) {
  return {
    name,
    type: "url-test",
    url: URL_TEST_URL,
    interval: URL_TEST_INTERVAL,
    tolerance: URL_TEST_TOLERANCE,
    proxies,
  };
}

function buildSelectGroup(name, proxies) {
  const list = uniq(proxies);
  return {
    name,
    type: "select",
    proxies: list.length > 0 ? list : ["DIRECT"],
  };
}

function main(config, profileName) {
  if (!config || typeof config !== "object") {
    return config;
  }

  // 1. 提取订阅节点（保留原 proxies，不写入任何写死的个人节点）
  const rawProxies = Array.isArray(config.proxies) ? config.proxies : [];
  const rawNames = rawProxies
    .map((p) => (p && typeof p.name === "string" ? p.name.trim() : ""))
    .filter(Boolean);

  const filteredNames = rawNames.filter((n) => !EXCLUDE_INFO_REGEX.test(n));
  const allProxyNames = filteredNames.length > 0 ? filteredNames : rawNames;
  const providerNames =
    config["proxy-providers"] && typeof config["proxy-providers"] === "object"
      ? Object.keys(config["proxy-providers"])
      : [];

  // 2. 按地区动态归类节点
  const regionGroups = [];
  const matchedSet = new Set();

  for (const def of REGION_DEFS) {
    const matched = allProxyNames.filter((name) => def.regex.test(name));
    if (matched.length > 0) {
      matched.forEach((n) => matchedSet.add(n));
      regionGroups.push(buildUrlTestGroup(def.name, matched));
    }
  }

  const otherNodes = allProxyNames.filter((name) => !matchedSet.has(name));
  if (otherNodes.length > 0) {
    regionGroups.push(buildUrlTestGroup("🌍 其他节点", otherNodes));
  }

  const regionNames = regionGroups.map((g) => g.name);
  const nonHkRegionNames = regionNames.filter((n) => n !== "🇭🇰 香港节点");
  const aiRegionNames =
    nonHkRegionNames.length > 0 ? nonHkRegionNames : regionNames;

  // 3. 构建策略组（精简版，若订阅仅使用 proxy-providers 无内联 proxies，则自动挂载 use）
  const hasInlineProxies = allProxyNames.length > 0;
  const autoGroup = buildUrlTestGroup(
    "♻️ 自动选择",
    hasInlineProxies ? allProxyNames : ["DIRECT"]
  );
  const manualGroup = buildSelectGroup("🚀 手动选择", [
    "♻️ 自动选择",
    ...regionNames,
    ...allProxyNames,
  ]);

  if (!hasInlineProxies && providerNames.length > 0) {
    delete autoGroup.proxies;
    autoGroup.use = providerNames;
    manualGroup.use = providerNames;
  }

  const proxyGroups = [
    manualGroup,
    autoGroup,
    buildSelectGroup("🤖 AI服务", [
      "🚀 手动选择",
      ...aiRegionNames,
      "♻️ 自动选择",
      "🎯 全球直连",
      ...allProxyNames,
    ]),
    buildSelectGroup("🎥 流媒体", [
      "🚀 手动选择",
      ...regionNames,
      "♻️ 自动选择",
      "🎯 全球直连",
      ...allProxyNames,
    ]),
    buildSelectGroup("🍎 苹果服务", [
      "🎯 全球直连",
      "🚀 手动选择",
      ...regionNames,
      "♻️ 自动选择",
    ]),
    buildSelectGroup("Ⓜ️ 微软服务", [
      "🎯 全球直连",
      "🚀 手动选择",
      ...regionNames,
      "♻️ 自动选择",
    ]),
    buildSelectGroup("🎮 游戏平台", [
      "🎯 全球直连",
      "🚀 手动选择",
      ...regionNames,
      "♻️ 自动选择",
      ...allProxyNames,
    ]),
    buildSelectGroup("🚀 测速工具", [
      "🎯 全球直连",
      "🚀 手动选择",
      ...regionNames,
      "♻️ 自动选择",
      ...allProxyNames,
    ]),
    buildSelectGroup("🐟 漏网之鱼", [
      "🚀 手动选择",
      ...regionNames,
      "♻️ 自动选择",
      "🎯 全球直连",
      ...allProxyNames,
    ]),
    buildSelectGroup("🔀 非标端口", ["🎯 全球直连", "🐟 漏网之鱼"]),
    ...regionGroups,
    buildSelectGroup("🎯 全球直连", ["DIRECT"]),
  ];

  // 4. 覆写内核通用优化参数（保留客户端管理的端口与控制器配置）
  config.mode = "rule";
  config.ipv6 = true;
  config["geodata-mode"] = true;
  config["tcp-concurrent"] = true;
  config["unified-delay"] = true;
  config["keep-alive-interval"] = 15;
  config["keep-alive-idle"] = 600;
  config.profile = {
    ...(config.profile || {}),
    "store-selected": true,
    "store-fake-ip": true,
  };
  config.ntp = {
    enable: true,
    server: "time.apple.com",
    port: 123,
    interval: 30,
    "write-to-system": false,
  };

  // 5. 覆写 DNS（保留原 listen，避免与桌面端冲突）
  const prevListen = config.dns && config.dns.listen;
  config.dns = {
    enable: true,
    ipv6: true,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-range6": "2001:2::1/64",
    "respect-rules": false,
    "fake-ip-filter-mode": "blacklist",
    "fake-ip-filter": FAKE_IP_FILTER,
    nameserver: [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query",
    ],
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
  };
  if (prevListen) {
    config.dns.listen = prevListen;
  }

  // 6. 覆写嗅探、规则集、策略组、分流规则
  config.sniffer = SNIFFER_CONFIG;
  config["rule-providers"] = {
    ...(config["rule-providers"] || {}),
    ...RULE_PROVIDERS,
  };
  config["proxy-groups"] = proxyGroups;
  config.rules = RULES;

  return config;
}
