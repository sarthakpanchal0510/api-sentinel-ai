const paths={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',layers:'m12 3 10 5-10 5L2 8z M3 12l9 5 9-5 M3 16l9 5 9-5',bell:'M5 16c2-2 2-4 2-7a5 5 0 0 1 10 0c0 3 0 5 2 7l1 2H4z M10 21h4',chart:'M4 3v17h17 M8 15v-4 M13 15V6 M18 15V9',gear:'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',pulse:'M2 12h5l3-8 4 16 3-8h5',shield:'M12 2 21 6v6c0 5-5 9-9 11-4-2-9-6-9-11V6z M6 12h3l2-5 3 10 2-5h3',spark:'m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z M20 2v4 M18 4h4',plus:'M12 5v14 M5 12h14',next:'m9 6 6 6-6 6',arrow:'M4 12h15m-6-6 6 6-6 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 6v6l4 2',card:'M3 5h18v14H3z M3 10h18 M6 15h4',users:'M15 21v-3a5 5 0 0 0-10 0v3 M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q5 2 1 7 M18 15q4 1 3 6',box:'m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',key:'M14 3a6 6 0 1 1-3 11l-7 7H2v-4l7-7a6 6 0 0 1 5-7z M16 7h1',cloud:'M6 18a5 5 0 1 1 1-10 6 6 0 0 1 12 2 4 4 0 0 1 0 8z',home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',menu:'M3 6h18 M3 12h18 M3 18h18',refresh:'M20 9a8 8 0 1 0 0 7 M20 3v6h-6',warn:'m12 3 10 18H2z M12 9v5 M12 17v1',check:'m5 12 4 4 10-10',bars:'M5 19v-4 M11 19V9 M17 19V4',logout:'M11 4H4v16h7 M10 12h11m-4-4 4 4-4 4',activity:'m3 16 5-6 4 3 7-9 M15 4h4v4'};
const icon=(name,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.layers)+'"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seeds=[
 ['Payments API','payments','Degraded',186,'card','amber',612,'/v2/payments/authorize','POST'],
 ['Checkout Webhooks','checkout','Down',null,'cloud','blue',null,'/v1/webhooks/stripe','POST'],
 ['Inventory Sync','inventory','Healthy',96,'box','mint',198,'/v1/inventory/stock','GET'],
 ['Auth Token Service','auth','Healthy',62,'key','purple',124,'/oauth/token','POST'],
 ['User Profile API','users','Healthy',73,'users','blue',146,'/v2/users/me','GET'],
 ['Search Indexer','search','Healthy',118,'grid','mint',235,'/v1/search/query','GET']
];
const defaults=seeds.map(([name,id,health,lat,ico,color,p95,path,method])=>({name,id,health,lat,ico,color,p95,url:'https://api.example.com'+path,method,interval:30,timeout:5000,status:200,checked:'14:25'}));
let endpoints=JSON.parse(localStorage.ep||'null')||defaults;
let alerts=JSON.parse(localStorage.al||'null')||[['a1','payments','Latency spike','High'],['a2','checkout','Endpoint unavailable','Critical']].map(([id,ep,type,severity])=>({id,ep,type,severity,state:'Open'}));
let profile=JSON.parse(localStorage.profile||'{"name":"Alex Rivera","timezone":"UTC","notify":true}');
let range='24h',page=1,query='',health='All health',risk='All risk',alertState='All states',analyticEp='all',tab='Overview',updated='10:04',timer;
const main=document.querySelector('main'),dlg=document.querySelector('dialog'),openAlerts=()=>alerts.filter(a=>a.state==='Open').length;
const save=()=>{localStorage.ep=JSON.stringify(endpoints);localStorage.al=JSON.stringify(alerts)};
const btn=(s,attr='',kind='')=>'<button class="btn '+kind+'" '+attr+'>'+s+'</button>';
const go=(p)=>{history.pushState({},'','#'+p);page=1;tab='Overview';document.body.classList.remove('menu');render();scrollTo(0,0)};
const chip=s=>'<span class="chip '+esc(s.toLowerCase())+'"><span aria-hidden="true">'+({Healthy:'✓',Degraded:'⚠',Down:'!',Paused:'Ⅱ'}[s]||'•')+'</span>'+esc(s)+'</span>';
const options=(items,value)=>items.map(i=>'<option '+(i===value?'selected':'')+'>'+esc(i)+'</option>').join('');
const ranges=()=>'<select id="range" aria-label="Time range">'+options(['Last 6 hours','Last 24 hours','Last 7 days'],{'6h':'Last 6 hours','24h':'Last 24 hours','7d':'Last 7 days'}[range])+'</select>';
const heading=(tag,title,desc,act='')=>'<section class="heading"><div><span class="eyebrow">'+tag+'</span><h1>'+esc(title)+'</h1><p>'+esc(desc)+'</p></div><div class="actions">'+act+'</div></section>';
const add=()=>btn(icon('plus',15)+'Add endpoint','data-route="/endpoints/new"','primary');
const riskLimit=()=>profile.riskLimit??60;
const p95 = e => e.p95 ?? (e.lat == null ? null : Math.round(e.lat * 1.48));
const forestResults = Object.fromEntries(Object.entries(sampleWindows).map(([id,samples]) =>
  [id,scoreForests(windowFeatures(samples))]));
function endpointPrediction(e) {
  const fixture = defaults.find(item=>item.id===e.id);
  if (!fixture || e.url!==fixture.url || e.method!==fixture.method || e.checked!==fixture.checked ||
      e.paused || e.stale || e.health==='Down' || e.p95!==fixture.p95) return null;
  return forestResults[e.id] ?? null;
}
function riskScore(e) {
  const result=endpointPrediction(e);
  return result ? Math.round(100*result.risk) : null;
}
function riskLabelFor(e) {
  const value=riskScore(e);
  return value===null?'Unavailable':value>=60?'High':value>=30?'Medium':'Low';
}
function forecastBadge(e) {
  const score = e.paused || e.stale ? null : riskScore(e);
  return score == null ? '<span class="muted">N/A</span>' : '<span class="forecast">'+esc(riskLabelFor(e))+' · '+score+'/100</span>';
}
let seriesView = 'Charts';
let reportSort = {column:0, direction:1};
let selectedSample = null;
const titles = {dashboard:'Operations Overview',analytics:'Analytics &amp; Root-Cause Diagnostics',endpoints:'Monitored Endpoints',alerts:'Alerts &amp; Incident Triage',settings:'Workspace Settings'};
const queryAppearance = new URLSearchParams(location.search).get('theme');
let appearance = (queryAppearance || localStorage.getItem('sentinelAppearance')) === 'light' ? 'light' : 'dark';

function applyAppearance(value) {
  appearance = value;
  document.documentElement.dataset.theme = value;
  document.querySelector('meta[name="theme-color"]').content = value === 'light' ? '#f2f2ed' : '#101310';
}
applyAppearance(appearance);

function shell(section,route) {
  const links = [['Dashboard','grid'],['Endpoints','layers'],['Alerts','bell'],['Analytics','chart'],['Settings','gear']];
  const nav = links.map(([name,symbol]) => '<button class="nav '+(section===name?'on':'')+'" data-route="/'+name.toLowerCase()+'" '+(section===name?'aria-current="page"':'')+'>'+icon(symbol,16)+name+(name==='Alerts'&&profile.notify?'<span class="count">'+openAlerts()+'</span>':'')+'</button>').join('');
  const themes=['dark','light'].map(v=>'<button data-appearance="'+v+'" aria-pressed="'+(appearance===v)+'">'+(v==='dark'?'Dark':'Light')+'</button>').join('');
  sidebar.innerHTML='<button class="brand" data-route="/dashboard"><span class="brandmark" aria-hidden="true">✳</span> Sentinel</button><nav aria-label="Primary navigation">'+nav+'</nav><div class="appearance" aria-label="Appearance">'+themes+'</div><button class="userbutton" data-route="/settings" aria-label="Workspace settings">'+esc(profile.name.trim().slice(0,1))+'</button>';
  document.querySelector('header').innerHTML='<div class="row"><h1>'+(route==='dashboard'?'Fleet overview':titles[route]||esc(section))+'</h1><span class="demo">Sample data</span></div><div class="actions">'+(route==='dashboard'?add():'')+'</div>';
}

// A compact bead sculpture. One cluster per observed health state, scaled by its count.
function healthClusters(groups) {
  const spheres=[];
  groups.forEach(([label,count,color],g)=>{
    if(!count)return;
    const radius=14+10*Math.sqrt(count);
    for(let row=-5;row<=5;row++) for(let col=-5;col<=5;col++) {
      const x=col/5, y=row/5, z2=1-x*x-y*y;
      if(z2<=0)continue;
      const z=Math.sqrt(z2);
      const bead=2+radius*.085*z;
      const cx=47+g*70+x*radius+y*4, cy=73-g*8+y*radius-z*8;
      spheres.push('<i style="left:'+cx.toFixed(1)+'px;top:'+cy.toFixed(1)+'px;width:'+2*bead+'px;height:'+2*bead+'px;--orb:'+color+';z-index:'+Math.round(10*z)+'"></i>');
    }
  });
  return '<div class="orb-art" aria-hidden="true">'+spheres.join('')+'</div>';
}
function dashboard() {
  const monitored=endpoints.filter(e=>!e.paused);
  const observations=monitored.filter(e=>!e.stale&&e.checked);
  const groups=[['Healthy','#a9d44b'],['Degraded','#e7b966'],['Down','#e78e75']].map(([s,c])=>[s,observations.filter(e=>e.health===s).length,c]);
  const riskCount=monitored.filter(e=>riskScore(e)!==null&&riskScore(e)>=riskLimit()).length;
  const snapshot=observations.filter(e=>p95(e)!=null);
  const maxLatency=Math.max(1,...snapshot.map(p95));
  const bars=snapshot.map(e=>'<button class="bar-item" data-route="/endpoints/'+e.id+'" title="'+esc(e.name)+' · '+p95(e)+' ms"><span class="bar-stack"><i style="height:'+100*p95(e)/maxLatency+'%"><b>'+p95(e)+'</b></i></span><span>'+esc(e.name.split(' ')[0])+'</span></button>').join('');
  const groupsList=groups.map(([s,n])=>'<div><span>'+esc(s)+'</span><b>'+n+'</b></div>').join('');
  const latency='<section class="panel latency-card"><div class="module-head"><h2>Response time</h2><span>p95 · ms</span></div><div class="bars">'+(bars||'<p>No measured endpoints.</p>')+'</div></section>';
  const healthCard='<section class="panel health-card"><div class="module-head"><h2>Fleet health</h2><span>14:25 UTC</span></div><div class="health-body">'+healthClusters(groups)+'<div class="health-counts">'+groupsList+'</div></div></section>';
  const stats=[['Monitored endpoints',monitored.length,'all','/endpoints'],['Observed down',groups[2][1],'down','/endpoints'],['Elevated risk',riskCount,'risk','/endpoints'],['Open alerts',openAlerts(),'open','/alerts']].map(([s,n,k,url])=>'<button class="overview-stat" data-kpi="'+k+'" data-route="'+url+'"><span>'+s+'</span><strong>'+n+'</strong><i aria-hidden="true">↗</i></button>').join('');
  return '<div class="overview-grid">'+latency+healthCard+'<div class="overview-stats">'+stats+'</div></div><details class="fleet-history panel"><summary>Fleet latency history <span>12:00–14:25 UTC</span></summary><img class="fleetplot" src="./fleet-latency.svg" alt="Illustrative p50 and p95 latency trend, with a spike at 14:20 UTC"><button class="textbtn" data-route="/analytics">Open Analytics →</button></details><section class="panel tablepanel"><div class="panelhead"><div><h2>Endpoint inventory</h2><p>Latest observation per service</p></div><button class="textbtn" data-route="/endpoints">Manage endpoints ↗</button></div>'+table(endpoints)+'</section>';
}
const stats=(items)=>'<section class="stats">'+items.map(([title,num,foot,ico,color])=>'<article class="card"><div class="cardtop">'+title+'<span class="tileicon '+color+'">'+icon(ico)+'</span></div><strong>'+num+'</strong><small>'+foot+'</small></article>').join('')+'</section>';
const ticks={'24h':['10:00','14:00','18:00','22:00','02:00','06:00','10:00'],'6h':['04:00','05:00','06:00','07:00','08:00','09:00','10:00'],'7d':['Dec 02','Dec 03','Dec 04','Dec 05','Dec 06','Dec 07','Dec 08']};
function chart(title='Latency trend',factor=1){let pts=[],base=[];let scale=range==='6h'?1.31:range==='7d'?.76:1;for(let n=0;n<=110;n++){let x=36+n*4.84;let peak=(a,b,c)=>a*Math.exp(-((n-b)**2)/c);let y=94-9*Math.sin(n*.26*scale)-5*Math.cos(n*.8)-3*Math.sin(n*2.9)-peak(43,38,13)-peak(28,72,24)-peak(40,89,10);pts.push(x.toFixed(1)+','+y.toFixed(1));base.push(x.toFixed(1)+','+(108-4*Math.sin(n*.12*scale)-3*Math.cos(n*.21)).toFixed(1))}return '<section class="panel"><div class="panelhead"><div><h2>'+title+'</h2><p>Response time across monitored endpoints</p></div><span class="method">ms</span></div><div class="legend"><i class="line"></i>Avg. latency <i class="dash"></i>Baseline</div><div class="plot"><svg viewBox="0 0 580 160" preserveAspectRatio="none" role="img" aria-label="Sample average latency fluctuates above the baseline with three peaks."><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#2ab19e" stop-opacity=".24"/><stop offset="1" stop-color="#2ab19e" stop-opacity=".015"/></linearGradient></defs>'+[0,1,2,3,4].map((v)=>'<path d="M36 '+(9+v*30)+'h534" stroke="#dee5e8" stroke-dasharray="3 4"/><text x="0" y="'+(13+v*30)+'">'+Math.round((4-v)*100*factor)+'</text>').join('')+'<polygon points="36,129 '+pts.join(' ')+' 568.4,129" fill="url(#fill)"/><polyline points="'+base.join(' ')+'" fill="none" stroke="#ab9acb" stroke-width="1.7" stroke-dasharray="5 4"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="#109881" stroke-width="2.4" stroke-linejoin="round"/>'+ticks[range].map((t,i)=>'<text x="'+(36+i*88)+'" y="151" text-anchor="middle">'+t+'</text>').join('')+'</svg></div></section>'}
const riskLabel=s=>'<span class="risk" style="color:'+({Low:'#198565',High:'#b76226',Medium:'#9d7927'}[s]||'#72808a')+'">'+icon('bars',13)+esc(s)+'</span>';
function table(eps,full=false){const latencyClass=e=>p95(e)>(profile.warnLimit??400)?'latency-warning':'';const compact=eps.map(e=>'<details class="compact-endpoint"><summary><b>'+esc(e.name)+'</b>'+chip(e.paused?'Paused':e.stale?'Pending':e.health)+'<span>'+(p95(e)==null?'N/A':p95(e)+' ms')+'</span></summary><p>'+e.method+' · '+esc(new URL(e.url).pathname)+'</p>'+forecastBadge(e)+' '+btn('Details','data-route="/endpoints/'+e.id+'"')+'</details>').join('');return '<div class="compact-inventory">'+compact+'</div><div class="scroll wide-inventory"><table><thead><tr>'+['Endpoint','Method','Health','Latency (p95)','Future risk (5m)','Last check',''].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+eps.map(e=>'<tr data-route="/endpoints/'+e.id+'"><td><div class="endpoint"><span class="tileicon '+e.color+'">'+icon(e.ico)+'</span><div><b>'+esc(e.name)+'</b><small>'+esc(new URL(e.url).pathname)+'</small></div></div></td><td><span class="method">'+e.method+'</span></td><td>'+chip(e.paused?'Paused':e.stale?'Pending':e.health)+'</td><td class="mono '+latencyClass(e)+'">'+(p95(e)==null?'N/A':p95(e)+' ms')+'</td><td>'+forecastBadge(e)+'</td><td class="mono">'+(e.checked?e.checked+' UTC':'N/A')+'</td><td><button aria-label="View '+esc(e.name)+'" data-route="/endpoints/'+e.id+'">'+icon('next',14)+'</button></td></tr>').join('')+'</tbody></table></div>'+(!eps.length?'<div class="empty">No endpoints match these filters.</div>':'')}
function listing(){let arr=endpoints.filter(e=>e.name.toLowerCase().includes(query.toLowerCase())&&(health==='All health'||(e.paused?'Paused':e.stale?'Pending':e.health)===health)&&(risk==='All risk'||(risk==='Above threshold'?!e.paused&&!e.stale&&riskScore(e)!==null&&riskScore(e)>=riskLimit():riskLabelFor(e)===risk)));return heading('MONITORING','Endpoints','Manage the services in your monitoring workspace.',add())+'<div class="tools"><input id="search" placeholder="Search endpoints" aria-label="Search endpoints" value="'+esc(query)+'"><select aria-label="Health filter" id="health">'+options(['All health','Healthy','Degraded','Down','Pending','Paused'],health)+'</select><select aria-label="Risk filter" id="risk">'+options(['All risk','Above threshold','High','Medium','Low','Unavailable'],risk)+'</select></div><section class="panel">'+table(arr.slice((page-1)*5,page*5))+'<div class="panelbottom"><span>'+arr.length+' endpoints</span><div>'+btn('Previous','id="prev" '+(page===1?'disabled':''))+' '+btn('Next','id="next" '+(page*5>=arr.length?'disabled':''))+'</div></div></section>'}
const field=(title,key,val,type='text',attrs='required')=>'<label>'+title+'<input name="'+key+'" type="'+type+'" value="'+esc(val)+'" '+attrs+'></label>';
function epForm(e){return heading('MONITORING',e?'Edit endpoint':'Add endpoint','Configure checks for an authorized HTTP endpoint.')+'<form id="epform" class="panel pad form" data-id="'+(e?.id||'')+'"><div class="fields">'+field('Endpoint name','name',e?.name||'')+field('Authorized URL','url',e?.url||'','url')+'<label>Method<select name="method">'+options([...new Set(['GET','HEAD',...(e?[e.method]:[])])],e?.method)+'</select></label>'+field('Interval (seconds)','interval',e?.interval||60,'number','required min="1" max="86400"')+field('Timeout (ms)','timeout',e?.timeout||5000,'number','required min="1" max="60000"')+field('Expected HTTP status','status',e?.status||200,'number','required min="100" max="599"')+field('Secret reference (optional)','ref',e?.ref||'','text','placeholder="e.g. payments-token" pattern="[a-zA-Z0-9_-]{1,64}"')+'</div><p class="error" role="alert"></p>'+btn('Save endpoint','type="submit"','primary')+' '+btn('Cancel','type="button" data-route="/endpoints"')+'</form>'}
const pairs=rows=>rows.map(([a,b])=>'<div class="detailrow"><span class="muted">'+esc(a)+'</span><b>'+esc(b)+'</b></div>').join('');
const errRate=e=>e.health==='Down'?100:e.health==='Degraded'?2.84:.1;
function details(e){let available=!e.paused&&e.checked&&!e.stale,score=riskScore(e);const linked=alerts.find(a=>a.ep===e.id);let top='<div class="tools">'+btn('← Analytics','data-route="/analytics"')+(linked?btn('View linked alert','data-route="/alerts/'+linked.id+'"'):'')+'</div>'+heading('ENDPOINT DETAILS',e.name,e.method+'  '+e.url,btn(e.paused?'Resume':'Pause','data-pause="'+e.id+'"')+btn('Edit endpoint','data-route="/endpoints/'+e.id+'/edit"'))+'<div class="tools">'+chip(e.paused?'Paused':e.stale?'Pending':e.health)+'<span class="muted">Last check '+(e.checked?e.checked+' UTC':'pending')+'</span></div><div class="tabs">'+['Overview','Metrics','AI Insights','History'].map(t=>'<button data-tab="'+t+'" class="tab '+(t===tab?'active':'')+'">'+t+'</button>').join('')+'</div>';if(tab==='History')return top+'<section class="panel pad"><h2>Endpoint history</h2>'+pairs([...(e.history||[]),...(e.checked?[[e.checked+' UTC','Observed '+e.health.toLowerCase()]]:[['Pending','Awaiting first check']]),...alerts.filter(a=>a.ep===e.id).map(a=>['10:02 UTC',a.type+' · '+a.state])])+'</section>';if(!available)return top+'<section class="panel empty"><h2>'+ (e.paused?'Monitoring paused':e.stale?'Awaiting a fresh check':'Pending first check')+'</h2><p>Current metrics and predictions are unavailable.</p></section>'+deleteBtn(e);if(tab==='AI Insights'){
    const prediction=endpointPrediction(e);
    if(!prediction)return top+'<section class="panel empty"><h2>Model results unavailable</h2><p>Inference requires a matching ten-minute telemetry window before outage onset.</p></section>';
    const latest=sampleWindows[e.id].at(-1);
    return top+'<div class="mid"><section class="panel pad"><h2>Random Forest · Future outage risk</h2><h3 class="metric">'+score+' / 100</h3>'+pairs([['Forecast horizon','Next 5 minutes'],['Prediction time',e.checked+' UTC'],['Score type','Uncalibrated risk score']])+'</section><section class="panel pad"><h2>Isolation Forest · Current anomaly</h2>'+pairs([['Result',prediction.unusual?'Unusual':'Within learned range'],['Anomaly score',prediction.anomaly.toFixed(3)],['Decision threshold',fittedForests.anomalyThreshold.toFixed(3)]])+'</section></div><section class="panel pad"><h2>Model input</h2><p>Ten consecutive one-minute samples of synthetic telemetry ending at '+esc(e.checked)+' UTC.</p>'+pairs([['Latest p95',latest[0]+' ms'],['Latest error rate',latest[1]+'%']])+'</section>';
  }return top+stats([['Observed health',e.health,'Latest sample','pulse','mint'],['Median latency',e.lat??'N/A','Milliseconds','clock','blue'],['Error rate',errRate(e)+'%','Sample checks','warn','amber'],['Future risk',riskLabelFor(e),'Next 5 minutes','spark','purple']])+(e.lat===null?'<section class="panel empty">Latency history unavailable</section>':chart('Latency history',Math.max(1,e.lat/200)))+'<section class="panel pad"><h2>'+ (tab==='Metrics'?'Sample metrics':'Monitoring configuration')+'</h2>'+pairs(tab==='Metrics'?[['Availability',(100-errRate(e))+'%'],['Traffic','N/A'],['Latency p95',p95(e)==null?'N/A':p95(e)+' ms']]:[['Check interval',e.interval+' seconds'],['Timeout',e.timeout+' ms'],['Expected response',e.status]])+'</section>'+deleteBtn(e)}
function deleteBtn(e){return btn('Delete endpoint','data-delete="'+e.id+'"')}
function alertsView(selected) {
  const choices=alerts.filter(a=>alertState==='All states'||a.state===alertState);
  const active=selected||choices[0];
  const e=active&&endpoints.find(item=>item.id===active.ep);
  const queue=choices.map(a=>'<button class="queue-item '+(a===active?'selected':'')+'" data-route="/alerts/'+a.id+'"><strong>'+esc(a.type)+'</strong><span>'+esc(endpoints.find(item=>item.id===a.ep)?.name||'Removed endpoint')+'</span><small>'+esc(a.severity)+' · '+esc(a.state)+'</small></button>').join('');
  return '<div class="tools">'+btn('← Return to Analytics','data-route="/analytics"')+'</div><div class="alertgrid"><section class="panel pad"><h2>Alert Queue</h2><div class="tools"><select id="alertState" aria-label="Alert lifecycle">'+options(['All states','Open','Acknowledged'],alertState)+'</select></div>'+ (queue||'<p>No matching alerts.</p>')+'</section>'+(active?'<section class="panel pad"><h2>'+esc(active.type)+' — '+esc(e?.name||'Removed endpoint')+'</h2>'+pairs([['Severity',active.severity],['Lifecycle',active.state],['Observed health',e?.paused?'Paused':e?.health||'Unavailable'],['First seen','14:18 UTC'],['Last seen',(e?.checked||'14:25')+' UTC']])+'<div class="tools">'+btn(active.state==='Open'?'Acknowledge alert':'Acknowledged','data-ack="'+active.id+'" '+(active.state!=='Open'?'disabled':''),'primary')+(e?btn('Inspect endpoint','data-route="/endpoints/'+e.id+'"'):'')+'</div></section>':'')+'</div>';
}
function reportRows(){return endpoints.filter(e=>e.checked&&!e.paused&&(analyticEp==='all'||e.id===analyticEp)).map(e=>{let f={'24h':1,'6h':.96,'7d':1.08}[range];return [e.name,(100-Math.min(100,errRate(e)*f)).toFixed(2)+'%',e.lat?Math.round(e.lat*f):'N/A',p95(e)==null?'N/A':Math.round(p95(e)*f),(Math.min(100,errRate(e)*f)).toFixed(2)+'%',riskLabelFor(e)]})}
const columns=['Endpoint','Availability','p50 (ms)','p95 (ms)','Error rate','Latest risk'];
function analytics() {
  const rows=reportRows();
  const eligible=endpoints.filter(e=>e.checked&&!e.paused&&(analyticEp==='all'||e.id===analyticEp));
  const measured=rows.filter(r=>r[2]!=='N/A');
  const mean=(list,index)=>list.length?list.reduce((sum,r)=>sum+parseFloat(r[index]),0)/list.length:null;
  const display=(n,dec,unit)=>n==null?'N/A':n.toFixed(dec)+unit;
  const cards=stats([
    ['Availability',display(mean(rows,1),2,'%'),'Mean endpoint availability','pulse','mint'],
    ['Median latency (p50)',display(mean(measured,2),0,' ms'),'Mean endpoint p50','clock','blue'],
    ['Tail latency (p95)',display(mean(measured,3),0,' ms'),'Mean endpoint p95','activity','blue'],
    ['Error rate',display(mean(rows,4),2,'%'),'Mean endpoint error rate','warn','amber']
  ]);
  const filters='<div class="reporttools"><label>Time range'+ranges()+'</label><label>Endpoint<select id="analyticEp"><option value="all">All endpoints</option>'+endpoints.map(e=>'<option value="'+e.id+'" '+(e.id===analyticEp?'selected':'')+'>'+esc(e.name)+'</option>').join('')+'</select></label><label>Timezone<select id="reportZone">'+options(['UTC','Asia/Kolkata','America/New_York'],profile.timezone)+'</select></label><div class="segmented">'+['Charts','Table data'].map(v=>'<button data-series="'+v+'" aria-pressed="'+(seriesView===v)+'">'+v+'</button>').join('')+'</div>'+btn('Export CSV','id="export"','primary')+'</div>';
  const sortedRows=rows.map((row,index)=>({row,endpoint:eligible[index]})).sort((a,b)=>{
    const col=reportSort.column;
    const value = obj => col===0?obj.row[0]:col===5?(riskScore(obj.endpoint)??-1):(parseFloat(obj.row[col])||0);
    const x=value(a), y=value(b);
    return (typeof x==='string'?x.localeCompare(y):x-y)*reportSort.direction;
  });
  const tableHead='<div class="panelhead"><div><h2>Endpoint Breakdown</h2><p>Select an endpoint to investigate its sample measurements.</p></div></div>';
  const breakdown='<section class="panel tablepanel">'+tableHead+'<div class="scroll"><table><thead><tr>'+columns.map((c,i)=>'<th aria-sort="'+(i!==reportSort.column?'none':reportSort.direction===1?'ascending':'descending')+'"><button data-sort="'+i+'">'+c+' '+(i===reportSort.column?(reportSort.direction===1?'↑':'↓'):'↕')+'</button></th>').join('')+'</tr></thead><tbody>'+sortedRows.map(({row:r,endpoint:e})=>'<tr data-route="/endpoints/'+e.id+'"><td><button class="textbtn" data-route="/endpoints/'+e.id+'">'+esc(r[0])+'</button></td>'+r.slice(1).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></section>';
  if(!rows.length)return filters+'<section class="panel empty"><h2>Insufficient sample history</h2><p>Select an endpoint with recorded measurements.</p>'+btn('Reset filters','id="clearReport"')+'</section>';
  const hours={'6h':6,'24h':24,'7d':168}[range];
  const points=Array.from({length:25},(_,i)=>{
    const when=new Date(Date.UTC(2026,11,7,14,25)-(24-i)*hours*3600000/24);
    const t=new Intl.DateTimeFormat('en-GB',{timeZone:profile.timezone,...(range==='7d'?{day:'2-digit',month:'short'}:{}),hour:'2-digit',minute:'2-digit'}).format(when);
    const factor=.71+.11*Math.sin(i*1.7)+.07*Math.cos(i*.87)+(i===21?.74:0);
    return [t,...[2,3,4].map((col,j)=>{const n=mean(j===2?rows:measured,col); return n==null?null:j===2?Math.min(100,n*factor):Math.round(n*factor)})];
  });
  function plot(title,indices,unit){
    const vals=points.flatMap(r=>indices.map(k=>r[k])).filter(v=>v!=null);
    if(!vals.length)return '<div class="empty">'+title+' · N/A</div>';
    const max=Math.max(...vals,1)*1.1;
    const lines=indices.map((k,j)=>'<polyline points="'+points.map((r,i)=>(54+i*27)+','+(107-90*r[k]/max)).join(' ')+'" stroke="'+(j?'#66768b':'#005c55')+'" stroke-width="2.5" '+(j?'stroke-dasharray="6 4"':'')+' fill="none"/>').join('');
    const grid=[0,.5,1].map(f=>'<path d="M54 '+(107-90*f)+'h648" stroke="#cbd5e1" stroke-dasharray="3 4"/><text x="48" y="'+(111-90*f)+'" text-anchor="end">'+(f*max).toFixed(unit==='%'?1:0)+unit+'</text>').join('');
    return '<div class="series"><h3>'+title+'</h3><svg viewBox="0 0 744 140" role="img" aria-label="'+title+'; numeric values available in Table data">'+grid+lines+'<line x1="'+(54+(selectedSample??21)*27)+'" x2="'+(54+(selectedSample??21)*27)+'" y1="13" y2="107" stroke="#6e7977" stroke-dasharray="3 3"/>'+points.map((r,i)=>'<rect data-sample="'+i+'" x="'+(41+i*27)+'" y="12" width="27" height="97" fill="transparent"/>').join('')+points.map((p,i)=>i%6===0?'<text x="'+(54+i*27)+'" y="131" text-anchor="middle">'+p[0]+'</text>':'').join('')+'</svg></div>';
  }
  const peakEndpoint=eligible.filter(e=>p95(e)!=null).sort((a,b)=>p95(b)-p95(a))[0];
  const sampleIndex=selectedSample??21;
  const sample=points[sampleIndex];
  const inspector=peakEndpoint?'<div class="inspector"><div><small>Selected sample · '+esc(sample[0])+' '+esc(profile.timezone)+'</small><h3>'+esc(peakEndpoint.name)+'</h3><p>Highest endpoint p95 in this selection · '+p95(peakEndpoint)+' ms</p></div><div>'+forecastBadge(peakEndpoint)+'<p>Uncalibrated · 5 min horizon</p></div>'+btn('Inspect endpoint','data-route="/endpoints/'+peakEndpoint.id+'"')+'</div>':'';
  const telemetry=seriesView==='Charts'?plot('Latency (ms) · p95 solid / p50 dashed',[2,1],'')+plot('Error rate (%)',[3],'%'):'<div class="scroll"><table><tr><th>Timestamp</th><th>p50 (ms)</th><th>p95 (ms)</th><th>Error rate</th></tr>'+points.map(r=>'<tr>'+r.map((v,i)=>'<td>'+(v==null?'N/A':i===3?v.toFixed(2)+'%':esc(v))+'</td>').join('')+'</tr>').join('')+'</table></div>';
  const incidents=alerts.filter(a=>analyticEp==='all'||analyticEp===a.ep);
  return filters+cards+'<section class="panel"><div class="panelhead"><div><h2>Aligned Latency &amp; Error-Rate Series</h2><p>Illustrative telemetry · '+esc(profile.timezone)+'</p></div></div>'+telemetry+(seriesView==='Charts'?'<label class="sample-picker">Inspect timestamp<select id="sampleIndex">'+points.map((r,i)=>'<option value="'+i+'" '+(i===sampleIndex?'selected':'')+'>'+r[0]+'</option>').join('')+'</select></label>'+inspector:'')+'</section>'+breakdown+'<section class="panel pad"><h2>Incident Timeline</h2>'+incidents.map(a=>'<div class="detailrow"><div><b>'+esc(a.type)+'</b><p>'+esc(endpoints.find(e=>e.id===a.ep)?.name)+' · '+a.state+'</p></div>'+btn('Inspect alert','data-route="/alerts/'+a.id+'"')+'</div>').join('')+(incidents.length?'':'<p>No incidents in this sample.</p>')+'</section>';
}
function settings(){return heading('PREFERENCES','Settings','Manage your demo profile and investigation preferences.')+'<form class="panel pad form" id="settings"><h2>Workspace profile</h2><div class="fields">'+field('Display name','name',profile.name)+'<label>Display timezone<select name="timezone">'+options(['UTC','Asia/Kolkata','America/New_York'],profile.timezone)+'</select></label><label><input type="checkbox" name="notify" '+(profile.notify?'checked':'')+'> Show open-alert count in navigation</label><h2>Alerting &amp; Prediction Thresholds</h2>'+field('p95 latency warning (ms)','warnLimit',profile.warnLimit??400,'number','required min="1" max="60000"')+field('5-minute risk threshold (/100)','riskLimit',riskLimit(),'number','required min="1" max="100"')+'</div>'+btn('Save settings','type="submit"','primary')+' '+btn('Sign out','type="button" id="logout"')+'</form>'}
function auth(reg){return '<section class="panel pad auth"><div class="authbrand"><span class="logo">'+icon('pulse',19)+'</span> API Sentinel AI <span class="demo">Simulated Auth</span></div><h1>'+(reg?'Create demo profile':'Sign in')+'</h1><p>Access a local demo workspace with sample monitoring data.</p><form id="auth"><div class="fields">'+(reg?field('Name','name',''):'')+field('Email','email','','email')+field('Demo password','password','','password','required minlength="8" autocomplete="off" placeholder="At least 8 characters"')+'</div>'+btn(reg?'Create profile':'Sign in','type="submit"','primary')+btn(reg?'Sign in':'Register','type="button" data-route="/'+(reg?'login':'register')+'"')+'</form></section>'}
function render(){let p=location.hash.slice(1).split('/').filter(Boolean),route=p[0]||'dashboard';if(sessionStorage.signedOut==='1'&&!['login','register','welcome'].includes(route)){route='welcome'}let names={dashboard:'Dashboard',endpoints:'Endpoints',analytics:'Analytics',settings:'Settings',alerts:'Alerts',login:'Sign in',register:'Register',welcome:'Welcome'};shell(names[route]||'Workspace',route);let e=endpoints.find(x=>x.id===p[1]);if(route==='dashboard')main.innerHTML=dashboard();else if(route==='endpoints')main.innerHTML=!p[1]?listing():p[1]==='new'?epForm():e?p[2]==='edit'?epForm(e):details(e):'<h1>Endpoint unavailable</h1>';else if(route==='alerts')main.innerHTML=alertsView(alerts.find(a=>a.id===p[1]));else if(route==='analytics')main.innerHTML=analytics();else if(route==='settings')main.innerHTML=settings();else if(['login','register'].includes(route))main.innerHTML=auth(route==='register');else main.innerHTML=heading('API SENTINEL AI','API monitoring workspace','Register an endpoint, follow its performance, and investigate predicted failure risk.',btn('Sign in','data-route="/login"')+btn('Register','data-route="/register"','primary'));document.body.classList.toggle('authpage',['register','login','welcome'].includes(route));document.title=(names[route]||'Workspace')+' · API Sentinel AI';localize()}
function localize(){if(profile.timezone==='UTC')return;let walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);while(walker.nextNode()){let n=walker.currentNode;n.textContent=n.textContent.replace(/(\d{2}):(\d{2}) UTC/g,(_,h,m)=>new Intl.DateTimeFormat('en-GB',{timeZone:profile.timezone,hour:'2-digit',minute:'2-digit',timeZoneName:'short'}).format(new Date('2026-12-08T'+h+':'+m+':00Z')))}}
function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;el.style.display='block';clearTimeout(timer);timer=setTimeout(()=>el.style.display='none',2400)}
document.addEventListener('click',ev=>{let point=ev.target.closest('[data-sample]');if(point){selectedSample=Number(point.dataset.sample);render();return}let b=ev.target.closest('button,[data-route]');if(!b){if(!ev.target.closest('aside'))document.body.classList.remove('menu');return}let d=b.dataset;if(d.sort!==undefined){const column=Number(d.sort);reportSort={column,direction:column===reportSort.column?-reportSort.direction:1};render();return}if(d.appearance){
    applyAppearance(d.appearance);
    localStorage.setItem('sentinelAppearance',appearance);
    const url=new URL(location.href);url.searchParams.set('theme',appearance);
    history.replaceState({},'',url);render();
    document.querySelector('[data-appearance="'+appearance+'"]').focus();return;
  }if(d.kpi){query='';risk=d.kpi==='risk'?'Above threshold':'All risk';health=d.kpi==='down'?'Down':'All health';alertState='Open'}if(d.route)return go(d.route);if(d.insight){go('/endpoints/'+d.insight);tab='AI Insights';render()}if(d.series){seriesView=d.series;render()}if(d.tab){tab=d.tab;render()}if(d.pause){let e=endpoints.find(x=>x.id===d.pause);e.paused=!e.paused;e.stale=true;(e.history??=[]).unshift(['Local action',e.paused?'Monitoring paused':'Monitoring resumed']);save();render()}if(d.ack){alerts.find(a=>a.id===d.ack).state='Acknowledged';save();render();toast('Alert acknowledged')}if(d.delete){dlg.innerHTML='<h2>Delete '+esc(endpoints.find(e=>e.id===d.delete).name)+'?</h2><p>This removes the endpoint and its sample alerts from this workspace.</p><div class="tools">'+btn('Cancel','id="cancel"')+btn('Delete endpoint','data-confirm="'+d.delete+'"','primary')+'</div>';dlg.showModal()}if(d.confirm){endpoints=endpoints.filter(e=>e.id!==d.confirm);alerts=alerts.filter(a=>a.ep!==d.confirm);save();dlg.close();go('/endpoints');toast('Endpoint deleted')}if(b.id==='clearReport'){analyticEp='all';range='24h';render()}if(b.id==='cancel')dlg.close();if(b.id==='menu')document.body.classList.toggle('menu');if(b.id==='prev'||b.id==='next'){page+=b.id==='next'?1:-1;render()}if(b.id==='logout'){sessionStorage.signedOut='1';go('/welcome')}if(b.id==='refresh'){updated=new Date().toISOString().slice(11,16);render();toast('Sample workspace refreshed')}if(b.id==='export'){let blob=new Blob([[columns,...reportRows()].map(r=>r.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n')],{type:'text/csv'});let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sentinel-metrics-'+range+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}});
document.addEventListener('change',ev=>{let t=ev.target;if(t.id==='sampleIndex')selectedSample=Number(t.value);else if(t.id==='reportZone'){profile.timezone=t.value;localStorage.profile=JSON.stringify(profile)}else if(t.id==='range')range={'Last 6 hours':'6h','Last 24 hours':'24h','Last 7 days':'7d'}[t.value];else if(t.id==='health')health=t.value;else if(t.id==='risk')risk=t.value;else if(t.id==='alertState'){alertState=t.value;go('/alerts');return} else if(t.id==='analyticEp')analyticEp=t.value;else return;page=1;render()});
document.addEventListener('input',ev=>{if(ev.target.id==='search'){query=ev.target.value;page=1;render();let s=document.querySelector('#search');s.focus();s.setSelectionRange(query.length,query.length)}});
document.addEventListener('submit',ev=>{ev.preventDefault();let f=ev.target,v=Object.fromEntries(new FormData(f));if(f.id==='epform'){let u=new URL(v.url);if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||!v.name.trim()){f.querySelector('.error').textContent='Enter a name and an HTTP(S) URL without embedded credentials, query parameters, or fragments.';return}let e=endpoints.find(x=>x.id===f.dataset.id);if(!e){e={id:crypto.randomUUID(),health:'Pending',risk:'Unavailable',lat:null,checked:null,ico:'layers',color:'mint'};endpoints.unshift(e)}Object.assign(e,v,{name:v.name.trim(),url:u.href});save();go('/endpoints/'+e.id);toast('Endpoint saved')}if(f.id==='settings'){if(!v.name.trim()){f.elements.name.focus();return}profile={name:v.name.trim(),timezone:v.timezone,notify:!!v.notify,riskLimit:Number(v.riskLimit),warnLimit:Number(v.warnLimit)};localStorage.profile=JSON.stringify(profile);render();toast('Settings saved')}if(f.id==='auth'){let b=f.querySelector('[type=submit]');b.disabled=true;b.textContent='Opening workspace…';if(v.name){profile.name=v.name.trim();localStorage.profile=JSON.stringify(profile)}setTimeout(()=>{sessionStorage.signedOut='0';go('/dashboard');toast('Demo workspace ready')},250)}});
window.addEventListener('popstate',render);document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('menu')});render();
