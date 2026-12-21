const fs=require('fs');const dir='raw/lh';const files=fs.readdirSync(dir).filter(f=>f.endsWith('.report.json'));
const groups={};for(const f of files){const m=f.match(/^(.*)-(mobile|desktop)-(\d)\.report\.json$/);const r=JSON.parse(fs.readFileSync(dir+'/'+f));
 if(r.audits['network-requests'].details.items[0].statusCode!==200)continue;(groups[m[1]+'-'+m[2]]??=[]).push(r);}
const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)+(a.length%2?0:0)]:null};
const median=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);if(!a.length)return null;const m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2};
const out={};
for(const [k,rs] of Object.entries(groups)){const A=n=>rs.map(r=>r.audits[n]?.numericValue);const rsum=t=>rs.map(r=>r.audits['resource-summary'].details.items.find(i=>i.resourceType===t)?.transferSize);
 const r0=rs[0];const lcpNode=r0.audits['lcp-breakdown-insight']?.details?.items?.find(i=>i.type==='node');const disc=r0.audits['lcp-discovery-insight']?.details?.items?.[0]?.items;
 const tp=r0.audits['third-parties-insight']?.details?.items?.slice(0,5).map(i=>`${i.entity} ${Math.round(i.transferSize/1024)}KiB ${Math.round(i.mainThreadTime)}ms`);
 const opp=Object.values(r0.audits).filter(a=>a.details&&(a.details.overallSavingsMs>0||a.metricSavings&&(a.metricSavings.LCP>0||a.metricSavings.FCP>0||a.metricSavings.TBT>0))&&a.score!==null&&a.score<1).map(a=>`${a.id}${a.displayValue?' ('+a.displayValue+')':''}`).slice(0,10);
 const rb=r0.audits['render-blocking-insight']?.details?.items?.map(i=>i.url.split('/').pop().split('?')[0]);
 out[k]={runs:rs.length,score:median(rs.map(r=>r.categories.performance.score*100)),LCP:median(A('largest-contentful-paint')),CLS:median(A('cumulative-layout-shift')),TBT:median(A('total-blocking-time')),FCP:median(A('first-contentful-paint')),SI:median(A('speed-index')),TTFB:median(A('server-response-time')),bytes:median(A('total-byte-weight')),
  requests:median(rs.map(r=>r.audits['resource-summary'].details.items[0].requestCount)),js:median(rsum('script')),css:median(rsum('stylesheet')),img:median(rsum('image')),font:median(rsum('font')),
  dom:median(rs.map(r=>r.audits['dom-size-insight']?.details?.debugData?.totalElements)),mainThread:median(A('mainthread-work-breakdown')),benchmark:median(rs.map(r=>r.environment.benchmarkIndex)),warnings:[...new Set(rs.flatMap(r=>r.runWarnings))],
  lcpEl:lcpNode?{sel:lcpNode.selector,snippet:lcpNode.snippet.slice(0,260)}:null,lcpDiscovery:disc,renderBlocking:rb,thirdParties:tp,opportunities:opp};}
fs.writeFileSync('raw/lh/summary.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
