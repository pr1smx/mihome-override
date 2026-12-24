#!/bin/sh
# OpenClash 开发者选项自定义覆写脚本 (/etc/openclash/custom/openclash_custom_overwrite.sh)
# 与 sparkle-override.js 保持同一套策略组、分流规则、DNS、嗅探及 Mihomo 内核参数。
# 说明：不包含任何个人代理节点、密码或控制器密钥，仅基于订阅已有 proxies 动态构建策略组。

. /usr/share/openclash/ruby.sh 2>/dev/null
. /usr/share/openclash/log.sh 2>/dev/null

CONFIG_FILE="$1"

if [ -z "$CONFIG_FILE" ] || [ ! -f "$CONFIG_FILE" ]; then
  exit 0
fi

LOG_OUT "Tip: Running custom overwrite script (openclash-overwrite.sh)..." 2>/dev/null

ruby -ryaml -E UTF-8 - "$CONFIG_FILE" <<'RUBY'
config_file = ARGV[0]

begin
  value = YAML.load_file(config_file)
rescue Exception => e
  warn "Error: Load File Failed: #{e.message}"
  exit 0
end

exit 0 unless value.is_a?(Hash)

URL_TEST_URL = 'https://www.gstatic.com/generate_204'
URL_TEST_INTERVAL = 300
URL_TEST_TOLERANCE = 50

EXCLUDE_INFO_REGEX = /剩余流量|套餐到期|过期时间|官网|重置流量|距离下次重置|流量重置|Traffic|Expire|Website/i

REGION_DEFS = [
  {
    name: '🇺🇸 美国节点',
    regex: /美国|美國|美西|美东|US|USA|United\s?States|洛杉矶|圣何塞|硅谷|西雅图|芝加哥|纽约|达拉斯|凤凰城|波特兰|亚特兰大|迈阿密|拉斯维加斯|丹佛|华盛顿|弗吉尼亚|俄勒冈|加州|Los\s?Angeles|San\s?Jose|Seattle|New\s?York|Dallas|Chicago|Silicon/i
  },
  {
    name: '🇯🇵 日本节点',
    regex: /日本|JP|Japan|东京|大阪|埼玉|福冈|名古屋|Tokyo|Osaka|Saitama/i
  },
  {
    name: '🇭🇰 香港节点',
    regex: /香港|HK|Hong\s?Kong|九龙|新界|深港|沪港|广港/i
  },
  {
    name: '🇹🇼 台湾节点',
    regex: /台湾|台灣|TW|Taiwan|台北|新北|彰化|高雄|台中|Taipei/i
  },
  {
    name: '🇸🇬 狮城节点',
    regex: /新加坡|狮城|獅城|SG|Singapore/i
  },
  {
    name: '🇰🇷 韩国节点',
    regex: /韩国|韓國|KR|Korea|首尔|春川|釜山|Seoul/i
  }
]

def build_url_test(name, proxies)
  {
    'name' => name,
    'type' => 'url-test',
    'url' => URL_TEST_URL,
    'interval' => URL_TEST_INTERVAL,
    'tolerance' => URL_TEST_TOLERANCE,
    'proxies' => proxies
  }
end

def build_select(name, proxies)
  list = proxies.compact.reject(&:empty?).uniq
  {
    'name' => name,
    'type' => 'select',
    'proxies' => list.empty? ? ['DIRECT'] : list
  }
end

# 1. 提取订阅节点（不写死任何个人节点）
raw_proxies = value['proxies'].is_a?(Array) ? value['proxies'] : []
raw_names = raw_proxies.map { |p| p.is_a?(Hash) ? p['name'].to_s.strip : '' }.reject(&:empty?)
filtered_names = raw_names.reject { |n| n.match?(EXCLUDE_INFO_REGEX) }
all_proxy_names = filtered_names.empty? ? raw_names : filtered_names
provider_names = value['proxy-providers'].is_a?(Hash) ? value['proxy-providers'].keys : []

# 2. 动态按地区归类节点
region_groups = []
matched_names = {}

REGION_DEFS.each do |rdef|
  matched = all_proxy_names.select { |n| n.match?(rdef[:regex]) }
  unless matched.empty?
    matched.each { |n| matched_names[n] = true }
    region_groups << build_url_test(rdef[:name], matched)
  end
end

other_nodes = all_proxy_names.reject { |n| matched_names[n] }
region_groups << build_url_test('🌍 其他节点', other_nodes) unless other_nodes.empty?

region_names = region_groups.map { |g| g['name'] }
non_hk_regions = region_names.reject { |n| n == '🇭🇰 香港节点' }
ai_regions = non_hk_regions.empty? ? region_names : non_hk_regions

# 3. 构建策略组（精简版）
has_inline = !all_proxy_names.empty?
auto_group = build_url_test('♻️ 自动选择', has_inline ? all_proxy_names : ['DIRECT'])
manual_group = build_select('🚀 手动选择', ['♻️ 自动选择'] + region_names + all_proxy_names)

if !has_inline && !provider_names.empty?
  auto_group.delete('proxies')
  auto_group['use'] = provider_names
  manual_group['use'] = provider_names
end

proxy_groups = [
  manual_group,
  auto_group,
  build_select('🤖 AI服务', ['🚀 手动选择'] + ai_regions + ['♻️ 自动选择', '🎯 全球直连'] + all_proxy_names),
  build_select('🎥 流媒体', ['🚀 手动选择'] + region_names + ['♻️ 自动选择', '🎯 全球直连'] + all_proxy_names),
  build_select('🍎 苹果服务', ['🎯 全球直连', '🚀 手动选择'] + region_names + ['♻️ 自动选择']),
  build_select('Ⓜ️ 微软服务', ['🎯 全球直连', '🚀 手动选择'] + region_names + ['♻️ 自动选择']),
  build_select('🎮 游戏平台', ['🎯 全球直连', '🚀 手动选择'] + region_names + ['♻️ 自动选择'] + all_proxy_names),
  build_select('🚀 测速工具', ['🎯 全球直连', '🚀 手动选择'] + region_names + ['♻️ 自动选择'] + all_proxy_names),
  build_select('🐟 漏网之鱼', ['🚀 手动选择'] + region_names + ['♻️ 自动选择', '🎯 全球直连'] + all_proxy_names),
  build_select('🔀 非标端口', ['🎯 全球直连', '🐟 漏网之鱼'])
] + region_groups + [
  build_select('🎯 全球直连', ['DIRECT'])
]

# 4. 分流规则（如需放行自己的中转/自建域名，可在此列表顶部追加）
rules = [
  'DOMAIN,cable.auth.com,DIRECT',
  'DOMAIN-SUFFIX,app-site-association.cdn-apple.com,DIRECT',
  'DOMAIN-SUFFIX,app-site-association.networking.apple,DIRECT',
  'DOMAIN-SUFFIX,anydesk.com,DIRECT',
  'DOMAIN-SUFFIX,anydesk.com.cn,DIRECT',
  'DOMAIN-SUFFIX,ljsy111.com,DIRECT',
  'DOMAIN-SUFFIX,mzf.mapay.cc,DIRECT',
  'DOMAIN-SUFFIX,v4.plex.tv,DIRECT',
  'DOMAIN-SUFFIX,plex.direct,DIRECT',
  'GEOSITE,private,🎯 全球直连',
  'GEOIP,private,🎯 全球直连,no-resolve',
  'RULE-SET,Custom_Direct_Domain,🎯 全球直连',
  'RULE-SET,Custom_Direct_IP,🎯 全球直连,no-resolve',
  'RULE-SET,Custom_Direct_Port,🎯 全球直连',
  'RULE-SET,Custom_Proxy_Domain,🚀 手动选择',
  'RULE-SET,Custom_Proxy_IP,🚀 手动选择,no-resolve',
  'GEOSITE,category-games@cn,🎯 全球直连',
  'RULE-SET,Steam_CDN_Domain,🎯 全球直连',
  'RULE-SET,Steam_CDN_IP,🎯 全球直连,no-resolve',
  'GEOSITE,category-game-platforms-download,🎯 全球直连',
  'GEOSITE,category-public-tracker,🎯 全球直连',
  'GEOSITE,category-communication,🚀 手动选择',
  'GEOSITE,category-social-media-!cn,🚀 手动选择',
  'GEOSITE,github,🚀 手动选择',
  'GEOSITE,openai,🤖 AI服务',
  'DOMAIN,stun.cloudflare.com,🤖 AI服务',
  'DOMAIN-SUFFIX,challenges.cloudflare.com,🤖 AI服务',
  'DOMAIN,attester.gateway.icloud.com,🤖 AI服务',
  'DOMAIN,mask-api.icloud.com,🤖 AI服务',
  'DOMAIN,mask.icloud.com,🤖 AI服务',
  'DOMAIN,apple-relay.cloudflare.com,🤖 AI服务',
  'DOMAIN,gs-loc-cn.apple.com,🤖 AI服务',
  'DOMAIN,gspe35-ssl.ls.apple.com,🤖 AI服务',
  'DOMAIN,configuration.ls.apple.com,🤖 AI服务',
  'DOMAIN,smp-device-content.apple.com,🤖 AI服务',
  'DOMAIN,guzzoni.apple.com,🤖 AI服务',
  'DOMAIN-SUFFIX,smoot.apple.com,🤖 AI服务',
  'DOMAIN-SUFFIX,apple-cloudcompute.com,🤖 AI服务',
  'DOMAIN,privatecloudcompute.apple.com,🤖 AI服务',
  'DOMAIN,pcc-configurations.apple.com,🤖 AI服务',
  'DOMAIN,pcc-gateway.icloud.com,🤖 AI服务',
  'DOMAIN-KEYWORD,apple-intelligence,🤖 AI服务',
  'DOMAIN-KEYWORD,apple-relay,🤖 AI服务',
  'DOMAIN-KEYWORD,siri,🤖 AI服务',
  'DOMAIN-SUFFIX,smoot.apple.cn,🤖 AI服务',
  'DOMAIN-SUFFIX,ls.apple.com,🤖 AI服务',
  'DOMAIN,gateway.icloud.com,🤖 AI服务',
  'DOMAIN,setup.icloud.com,🤖 AI服务',
  'DOMAIN-KEYWORD,acsegateway,🤖 AI服务',
  'DOMAIN,inference.issuer.apple.com,🤖 AI服务',
  'DOMAIN,waitlist.issuer.apple.com,🤖 AI服务',
  'DOMAIN,pcc-gateway.apple.com,🤖 AI服务',
  'DOMAIN,ropes.apple.com,🤖 AI服务',
  'DOMAIN,cp4.cloudflare.com,🤖 AI服务',
  'DOMAIN-KEYWORD,antigravity,🤖 AI服务',
  'GEOSITE,category-ai-!cn,🤖 AI服务',
  'GEOSITE,apple-intelligence,🤖 AI服务',
  'GEOSITE,category-speedtest,🚀 测速工具',
  'GEOSITE,steam,🎮 游戏平台',
  'GEOSITE,youtube,🎥 流媒体',
  'GEOSITE,apple-tvplus,🎥 流媒体',
  'GEOSITE,tiktok,🎥 流媒体',
  'GEOSITE,netflix,🎥 流媒体',
  'GEOSITE,disney,🎥 流媒体',
  'GEOSITE,hbo,🎥 流媒体',
  'GEOSITE,primevideo,🎥 流媒体',
  'GEOSITE,category-emby,🎥 流媒体',
  'GEOSITE,spotify,🎥 流媒体',
  'GEOSITE,bahamut,🎥 流媒体',
  'GEOSITE,category-entertainment,🎥 流媒体',
  'DOMAIN-SUFFIX,push.apple.com,🎯 全球直连',
  'DOMAIN-SUFFIX,push-apple.com.akadns.net,🎯 全球直连',
  'DOMAIN-KEYWORD,apple.com.edgekey.net,🎯 全球直连',
  'IP-CIDR,17.249.0.0/16,🎯 全球直连,no-resolve',
  'IP-CIDR,17.252.0.0/16,🎯 全球直连,no-resolve',
  'IP-CIDR,17.57.144.0/22,🎯 全球直连,no-resolve',
  'IP-CIDR,17.188.128.0/18,🎯 全球直连,no-resolve',
  'IP-CIDR,17.188.20.0/23,🎯 全球直连,no-resolve',
  'IP-CIDR6,2620:149:a44::/48,🎯 全球直连,no-resolve',
  'IP-CIDR6,2403:300:a42::/48,🎯 全球直连,no-resolve',
  'IP-CIDR6,2403:300:a51::/48,🎯 全球直连,no-resolve',
  'IP-CIDR6,2a01:b740:a42::/48,🎯 全球直连,no-resolve',
  'DOMAIN-SUFFIX,iosapps.itunes.apple.com,🎯 全球直连',
  'DOMAIN-SUFFIX,osxapps.itunes.apple.com,🎯 全球直连',
  'DOMAIN,downloaddispatch.itunes.apple.com,🎯 全球直连',
  'DOMAIN-SUFFIX,mzstatic.com,🎯 全球直连',
  'DOMAIN,updates.cdn-apple.com,🎯 全球直连',
  'DOMAIN,updates-http.cdn-apple.com,🎯 全球直连',
  'DOMAIN,swcdn.apple.com,🎯 全球直连',
  'DOMAIN,swdist.apple.com,🎯 全球直连',
  'DOMAIN,swdownload.apple.com,🎯 全球直连',
  'DOMAIN,swscan.apple.com,🎯 全球直连',
  'DOMAIN,swquery.apple.com,🎯 全球直连',
  'DOMAIN,mesu.apple.com,🎯 全球直连',
  'DOMAIN,appldnld.apple.com,🎯 全球直连',
  'DOMAIN,appldnld.g.aaplimg.com,🎯 全球直连',
  'DOMAIN-SUFFIX,safebrowsing.apple,🚀 手动选择',
  'GEOSITE,apple,🍎 苹果服务',
  'GEOSITE,microsoft,Ⓜ️ 微软服务',
  'GEOSITE,googlefcm,🚀 手动选择',
  'GEOSITE,google,🚀 手动选择',
  'GEOSITE,category-games,🎮 游戏平台',
  'GEOSITE,category-ecommerce,🚀 手动选择',
  'GEOSITE,gfw,🚀 手动选择',
  'GEOIP,telegram,🚀 手动选择,no-resolve',
  'GEOIP,twitter,🚀 手动选择,no-resolve',
  'GEOIP,facebook,🚀 手动选择,no-resolve',
  'GEOIP,google,🚀 手动选择,no-resolve',
  'GEOIP,netflix,🎥 流媒体,no-resolve',
  'GEOSITE,cn,🎯 全球直连',
  'GEOIP,cn,🎯 全球直连,no-resolve',
  'RULE-SET,Custom_Port_Direct,🔀 非标端口',
  'MATCH,🐟 漏网之鱼'
]

# 5. 外部规则集（优先使用 Aethersailor 新版 MRS 二进制格式）
rule_providers = {
  'Custom_Direct_Domain' => {
    'type' => 'http',
    'behavior' => 'domain',
    'format' => 'mrs',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_Domain.mrs',
    'path' => './rule_provider/Custom_Direct_Domain.mrs',
    'interval' => 1800
  },
  'Custom_Direct_IP' => {
    'type' => 'http',
    'behavior' => 'ipcidr',
    'format' => 'mrs',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_IP.mrs',
    'path' => './rule_provider/Custom_Direct_IP.mrs',
    'interval' => 28800
  },
  'Custom_Direct_Port' => {
    'type' => 'http',
    'behavior' => 'classical',
    'format' => 'yaml',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Direct_Classical_Port.yaml',
    'path' => './rule_provider/Custom_Direct_Classical_Port.yaml',
    'interval' => 28800
  },
  'Custom_Proxy_Domain' => {
    'type' => 'http',
    'behavior' => 'domain',
    'format' => 'mrs',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Proxy_Domain.mrs',
    'path' => './rule_provider/Custom_Proxy_Domain.mrs',
    'interval' => 28800
  },
  'Custom_Proxy_IP' => {
    'type' => 'http',
    'behavior' => 'ipcidr',
    'format' => 'mrs',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Proxy_IP.mrs',
    'path' => './rule_provider/Custom_Proxy_IP.mrs',
    'interval' => 28800
  },
  'Steam_CDN_Domain' => {
    'type' => 'http',
    'behavior' => 'domain',
    'format' => 'mrs',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Steam_CDN_Domain.mrs',
    'path' => './rule_provider/Steam_CDN_Domain.mrs',
    'interval' => 28800
  },
  'Steam_CDN_IP' => {
    'type' => 'http',
    'behavior' => 'ipcidr',
    'format' => 'mrs',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Steam_CDN_IP.mrs',
    'path' => './rule_provider/Steam_CDN_IP.mrs',
    'interval' => 28800
  },
  'Custom_Port_Direct' => {
    'type' => 'http',
    'behavior' => 'classical',
    'format' => 'yaml',
    'url' => 'https://testingcf.jsdelivr.net/gh/Aethersailor/Custom_OpenClash_Rules@main/rule/Custom_Port_Direct.yaml',
    'path' => './rule_provider/Custom_Port_Direct.yaml',
    'interval' => 28800
  },
  'oc-cn-domain' => {
    'type' => 'http',
    'behavior' => 'domain',
    'format' => 'mrs',
    'url' => 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/cn.mrs',
    'path' => './rule_provider/oc-cn-domain.mrs',
    'interval' => 43200
  }
}

# 6. Fake-IP 过滤列表
fake_ip_filter = [
  '*.lan',
  '*.localdomain',
  '*.example',
  '*.invalid',
  '*.localhost',
  '*.test',
  '*.local',
  '*.home.arpa',
  '*.direct',
  'cable.auth.com',
  'network-test.debian.org',
  'detectportal.firefox.com',
  'resolver1.opendns.com',
  'global.turn.twilio.com',
  'global.stun.twilio.com',
  'app.yinxiang.com',
  'injections.adguard.org',
  'localhost.*.weixin.qq.com',
  '*.blzstatic.cn',
  '*.cmpassport.com',
  'id6.me',
  'open.e.189.cn',
  'opencloud.wostore.cn',
  'id.mail.wo.cn',
  'mdn.open.wo.cn',
  'hmrz.wo.cn',
  'nishub1.10010.com',
  'enrichgw.10010.com',
  '*.wosms.cn',
  '*.jegotrip.com.cn',
  '*.icitymobile.mobi',
  '*.pingan.com.cn',
  '*.cmbchina.com',
  '*.10099.com.cn',
  '*.microdone.cn',
  'PDC._msDCS.*.*',
  'DC._msDCS.*.*',
  'GC._msDCS.*.*',
  'time.*.com',
  'time.*.gov',
  'time.*.edu.cn',
  'time.*.apple.com',
  'time-ios.apple.com',
  'time1.*.com',
  'time2.*.com',
  'time3.*.com',
  'time4.*.com',
  'time5.*.com',
  'time6.*.com',
  'time7.*.com',
  'ntp.*.com',
  'ntp1.*.com',
  'ntp2.*.com',
  'ntp3.*.com',
  'ntp4.*.com',
  'ntp5.*.com',
  'ntp6.*.com',
  'ntp7.*.com',
  '*.time.edu.cn',
  '*.ntp.org.cn',
  '+.pool.ntp.org',
  'time1.cloud.tencent.com',
  'music.163.com',
  '*.music.163.com',
  '*.126.net',
  'musicapi.taihe.com',
  'music.taihe.com',
  'songsearch.kugou.com',
  'trackercdn.kugou.com',
  '*.kuwo.cn',
  'api-jooxtt.sanook.com',
  'api.joox.com',
  'joox.com',
  'y.qq.com',
  '*.y.qq.com',
  'streamoc.music.tc.qq.com',
  'mobileoc.music.tc.qq.com',
  'isure.stream.qqmusic.qq.com',
  'dl.stream.qqmusic.qq.com',
  'aqqmusic.tc.qq.com',
  'amobile.music.tc.qq.com',
  '*.xiami.com',
  '*.music.migu.cn',
  'music.migu.cn',
  '+.msftconnecttest.com',
  '+.msftncsi.com',
  'localhost.ptlogin2.qq.com',
  'localhost.sec.qq.com',
  '+.qq.com',
  '+.tencent.com',
  '+.srv.nintendo.net',
  '*.n.n.srv.nintendo.net',
  '+.cdn.nintendo.net',
  '+.stun.playstation.net',
  'xbox.*.*.microsoft.com',
  '*.*.xboxlive.com',
  'xbox.*.microsoft.com',
  'xnotify.xboxlive.com',
  '+.battle.net',
  '+.battlenet.com.cn',
  '+.wotgame.cn',
  '+.wggames.cn',
  '+.wowsgame.cn',
  '+.wargaming.net',
  'stun.*.*',
  'stun.*.*.*',
  '+.stun.*.*',
  '+.stun.*.*.*',
  '+.stun.*.*.*.*',
  '+.stun.*.*.*.*.*',
  'heartbeat.belkin.com',
  '*.linksys.com',
  '*.linksyssmartwifi.com',
  '*.router.asus.com',
  'mesu.apple.com',
  'swscan.apple.com',
  'swquery.apple.com',
  'swdownload.apple.com',
  'swcdn.apple.com',
  'swdist.apple.com',
  'lens.l.google.com',
  'na.b.g-tun.com',
  '*.square-enix.com',
  '*.finalfantasyxiv.com',
  '*.ffxiv.com',
  '*.ff14.sdo.com',
  'ff.dorado.sdo.com',
  '*.mcdn.bilivideo.cn',
  'shark007.net',
  'Mijia Cloud',
  '+.cmbchina.com',
  '+.cmbimg.com',
  'local.adguard.org',
  '+.sandai.net',
  '+.n0808.com',
  '+.uu.163.com',
  'ps.res.netease.com',
  '+.pub.3gppnetwork.org',
  'app-site-association.cdn-apple.com',
  'app-site-association.networking.apple',
  '+.push.apple.com',
  '+.push-apple.com.akadns.net',
  '+.courier-push-apple.com.akadns.net',
  '+.apple.com.edgekey.net',
  'init-p01md.apple.com',
  'bag.itunes.apple.com',
  '+.icloud.com',
  'idmsa.apple.com',
  'gsa.apple.com',
  'appleid.apple.com',
  'rule-set:oc-cn-domain'
]

# 7. 覆写内核优化参数（保留 OpenClash 自动管理的端口、secret、external-ui）
value['mode'] = 'rule'
value['ipv6'] = true
value['geodata-mode'] = true
value['tcp-concurrent'] = true
value['unified-delay'] = true
value['keep-alive-interval'] = 15
value['keep-alive-idle'] = 600
value['profile'] = (value['profile'].is_a?(Hash) ? value['profile'] : {}).merge(
  'store-selected' => true,
  'store-fake-ip' => true
)
value['ntp'] = {
  'enable' => true,
  'server' => 'time.apple.com',
  'port' => 123,
  'interval' => 30,
  'write-to-system' => true
}

# 8. 覆写 DNS（保留 OpenClash 自身的 listen 配置，默认 0.0.0.0:7874）
prev_listen = value['dns'].is_a?(Hash) ? value['dns']['listen'] : nil
value['dns'] = {
  'enable' => true,
  'ipv6' => true,
  'enhanced-mode' => 'fake-ip',
  'fake-ip-range' => '198.18.0.1/16',
  'fake-ip-range6' => '2001:2::1/64',
  'listen' => prev_listen || '0.0.0.0:7874',
  'respect-rules' => false,
  'fake-ip-filter-mode' => 'blacklist',
  'fake-ip-filter' => fake_ip_filter,
  'nameserver' => [
    'https://dns.alidns.com/dns-query',
    'https://doh.pub/dns-query'
  ],
  'default-nameserver' => [
    '223.5.5.5',
    '119.29.29.29'
  ]
}

# 9. 覆写域名嗅探、规则集、策略组与分流规则
value['sniffer'] = {
  'enable' => true,
  'override-destination' => true,
  'parse-pure-ip' => true,
  'force-dns-mapping' => true,
  'sniff' => {
    'QUIC' => { 'ports' => [443] },
    'TLS' => { 'ports' => [443, 8443] },
    'HTTP' => { 'ports' => [80, '8080-8880'], 'override-destination' => true }
  },
  'force-domain' => [
    '+.netflix.com',
    '+.nflxvideo.net',
    '+.amazonaws.com',
    '+.media.dssott.com'
  ],
  'skip-domain' => [
    'Mijia Cloud',
    'dlg.io.mi.com',
    '+.oray.com',
    '+.sunlogin.net',
    '+.push.apple.com'
  ]
}

existing_rp = value['rule-providers'].is_a?(Hash) ? value['rule-providers'] : {}
value['rule-providers'] = existing_rp.merge(rule_providers)
value['proxy-groups'] = proxy_groups
value['rules'] = rules

File.open(config_file, 'w') { |f| YAML.dump(value, f) }
RUBY

exit 0
