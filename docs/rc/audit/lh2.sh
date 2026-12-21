#!/bin/bash
cd "$(dirname "$0")"
export CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
B=https://mistercucina-azh6x0ib.myshopify.com
P=/products/haier-i-pro-series-3-i-pro-serie-3-lavatrice-carica-frontale-9-kg-classe-a-1400-giri-bianco-direct-motion-refresh-hw90-b14939-it
declare -A PAGES=([home]=/ [cottura]=/collections/b2c-cottura [search]="/search?q=forno" [product]=$P [cart]=/cart [contact]=/pages/contact)
check(){ for w in 0 60 120 240; do sleep $w; c=$(curl -s -o /dev/null -w "%{http_code}" -H "Cookie: $(cat cookie.txt)" $B/pages/contact); [ "$c" = 200 ] && return 0; echo "$(date +%T) backoff status=$c after wait $w"; done; return 1; }
for run in 1 2; do for preset in mobile desktop; do for name in product cottura home search cart contact; do
  out=raw/lh/$name-$preset-$run
  [ -f $out.report.json ] && continue
  check || { echo "$(date +%T) STILL RATE LIMITED - abort"; exit 3; }
  extra=""; [ $preset = desktop ] && extra="--preset=desktop"
  timeout 240 npx lighthouse "$B${PAGES[$name]}" $extra --only-categories=performance --extra-headers=headers.json --chrome-flags="--headless=new --no-sandbox" --output=json --output-path=$out.report.json --quiet --max-wait-for-load=60000 2> $out.err
  st=$(node -e "try{const r=require('./$out.report.json');console.log(r.audits['network-requests'].details.items[0].statusCode)}catch(e){console.log('none')}")
  echo "$(date +%T) $name $preset $run doc=$st"
  [ "$st" != 200 ] && mv $out.report.json raw/lh/invalid/ 2>/dev/null
  sleep 40
done; done; done
echo DONE
