const DATA_URL='data/data.json';
let DATA=null,currentPerson='Elise',currentRange='YTD',fxRange='YTD',companyMetric='revenue',showSP=false;
const $=id=>document.getElementById(id),N=n=>Number(n),valid=n=>Number.isFinite(N(n));
const STOCK_CONFIG={
 Elise:{ticker:'MCD',displayName:"McDonald’s",priceKey:'mcdUSD',fxKey:'usdNok',benchmarkKey:'sp500',currency:'USD',symbol:'$',currencyName:'dollar',benchmark:'S&P 500',logo:'assets/MCD.png'},
 Malin:{ticker:'ADS',displayName:'Adidas',priceKey:'adsEUR',fxKey:'eurNok',benchmarkKey:'stoxx600',currency:'EUR',symbol:'€',currencyName:'euro',benchmark:'STOXX Europe 600',logo:'assets/ADS.png'}
};
const cfg=()=>STOCK_CONFIG[currentPerson]||STOCK_CONFIG.Elise;

const nok=n=>valid(n)?new Intl.NumberFormat('nb-NO',{style:'currency',currency:'NOK',maximumFractionDigits:0}).format(N(n)):'–';
const num=(n,d=2)=>valid(n)?new Intl.NumberFormat('nb-NO',{minimumFractionDigits:d,maximumFractionDigits:d}).format(N(n)):'–';
const pct=n=>valid(n)?new Intl.NumberFormat('nb-NO',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1,signDisplay:'exceptZero'}).format(N(n)):'–';
const sharePct=n=>valid(n)?new Intl.NumberFormat('nb-NO',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1}).format(N(n)):'–';
const billionUSD=n=>valid(n)?'$'+num(N(n)/1000,1)+' milliarder':'–';

async function init(){
  try{const r=await fetch(DATA_URL+'?v='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('Kunne ikke hente data.json');DATA=await r.json();bindUI();render();$('loading').classList.add('hidden')}
  catch(e){$('loading').innerHTML=`<strong>Kunne ikke hente data</strong><span>${e.message}</span>`}
}
function bindUI(){
  document.querySelectorAll('.profile').forEach(b=>b.onclick=()=>{currentPerson=b.dataset.person;document.querySelectorAll('.profile').forEach(x=>x.classList.toggle('active',x===b));render()});
  document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));const page=$('page-'+b.dataset.page);if(page)page.classList.add('active');$('pageTitle').textContent=b.dataset.page==='home'?'Min portefølje':b.dataset.page==='stock'?'Aksjen min':'Selskapet';window.scrollTo({top:0,behavior:'smooth'})});
  document.querySelectorAll('.stock-range-tabs button').forEach(b=>b.onclick=()=>{currentRange=b.dataset.range;document.querySelectorAll('.stock-range-tabs button').forEach(x=>x.classList.toggle('active',x===b));renderStockChart()});
  document.querySelectorAll('.fx-range-tabs button').forEach(b=>b.onclick=()=>{fxRange=b.dataset.fxRange;document.querySelectorAll('.fx-range-tabs button').forEach(x=>x.classList.toggle('active',x===b));renderFxChart()});
  document.querySelectorAll('.metric-tabs button').forEach(b=>b.onclick=()=>{companyMetric=b.dataset.metric;document.querySelectorAll('.metric-tabs button').forEach(x=>x.classList.toggle('active',x===b));renderCompanyChart()});
  if($('spToggle'))$('spToggle').onchange=e=>{showSP=e.target.checked;renderStockChart()};
  if($('purchaseDetailToggle'))$('purchaseDetailToggle').onclick=()=>{const d=$('purchaseDetails'),open=d.classList.toggle('open');$('purchaseDetailToggle').textContent=open?'Skjul kjøpsdetaljer':'Vis kjøpsdetaljer'};
}
function render(){
 const p=DATA?.portfolio?.[currentPerson]||{},has=!!p.ticker&&N(p.shares)>0,a=p.allocation||{},c=cfg();
 setText('totalValue',nok(p.totalValueNOK));setText('stockValue',nok(p.stockValueNOK));setText('equityFundValue',nok(p.equityFundValueNOK||0));setText('fixedFundValue',nok(p.fixedIncomeFundValueNOK||0));setText('cashValue',nok(p.cashNOK));
 setText('stockPct',sharePct(a.stockPct));setText('equityFundPct',sharePct(a.equityFundPct||0));setText('fixedFundPct',sharePct(a.fixedIncomeFundPct||0));setText('cashPct',sharePct(a.cashPct));setText('updated','Oppdatert\n'+formatDateTime(DATA?.meta?.updated));renderAllocation(p);renderPortfolioChart(p);
 setReturn('stockReturnHome',p.stockPerformance?.returnPct,p.stockPerformance?'avkastning':'ingen aksje');setReturn('fundReturnHome',p.fundPerformance?.returnPct,p.fundPerformance?'avkastning':'venter på neste måling');
 setText('stockPageTitle',has?(p.company||p.ticker):'Aksjen min');setText('companyPageTitle',has?(p.company||p.ticker):'Forstå selskapet');
 setText('stockIntroText',`Kursen vises i ${c.currencyName}. Avkastningen din i kroner påvirkes også av ${c.currencyName}kursen og gebyr.`);
 setText('stockMiniLabel',c.displayName+'-aksjen');setText('stockMiniUnit','kurs i '+c.currencyName);
 setText('fxMiniLabel',(c.currency==='USD'?'Dollar':'Euro')+' mot kroner');setText('fxMiniUnit','kroner per '+c.currencyName);
 setText('benchmarkToggleLabel','Sammenlign med '+c.benchmark);setText('fxTitle',c.currency+'/NOK');
 setText('fxHelp',c.currency==='USD'?'Når dollaren blir dyrere, blir amerikanske aksjer mer verdt målt i kroner – og motsatt.':'Når euroen blir dyrere, blir europeiske aksjer mer verdt målt i kroner – og motsatt.');
 const logo=$('companyLogo');if(logo){logo.src=c.logo;logo.alt=c.displayName+' logo';logo.style.display='block';logo.onerror=()=>logo.style.display='none'}
 ['stockMainCard','purchaseCard','marketMiniCards','fxCard','reportCard'].forEach(id=>{if($(id))$(id).style.display=has?'block':'none'});if($('marketMiniCards'))$('marketMiniCards').style.display=has?'grid':'none';if($('noStock'))$('noStock').style.display=has?'none':'block';
 renderEarnings();if(has){renderStockChart();renderFxChart();renderPurchase(p)}renderCompany()
}
function setText(id,v){if($(id))$(id).textContent=v}
function renderAllocation(p){const a=p.allocation||{},parts=[['stock',a.stockPct],['equityfund',a.equityFundPct],['fixedfund',a.fixedIncomeFundPct],['cash',a.cashPct]];$('allocationBar').innerHTML=parts.map(x=>`<span class="${x[0]}" style="width:${(N(x[1])||0)*100}%"></span>`).join('')}
function setReturn(id,value,suffix=''){const el=$(id);if(!el)return;el.classList.remove('positive','negative');if(!valid(value)){el.textContent=suffix||'–';return}el.textContent=pct(value)+(suffix?' '+suffix:'');el.classList.add(N(value)>=0?'positive':'negative')}
function renderEarnings(){const c=cfg(),dates=DATA?.meta?.nextEarningsDates||{},d=dates[c.ticker]||(c.ticker==='MCD'?DATA?.meta?.nextEarningsDate:null);if(!d){setText('earningsDate','Ikke registrert');setText('earningsCountdown','Rapportdato mangler');return}setText('earningsDate',formatDate(d));const today=new Date();today.setHours(0,0,0,0);const target=new Date(d+'T12:00:00'),days=Math.ceil((target-today)/86400000);setText('earningsCountdown',days>=0?`${days} dager igjen`:'Rapportdato passert')}
function rangedRows(key,range){const hist=(DATA?.market?.history||[]).filter(x=>x.date&&valid(x[key]));if(!hist.length)return[];const end=new Date(hist[hist.length-1].date+'T12:00:00');let cutoff=null;if(range==='1M'){cutoff=new Date(end);cutoff.setMonth(cutoff.getMonth()-1)}if(range==='1Y'){cutoff=new Date(end);cutoff.setFullYear(cutoff.getFullYear()-1)}if(range==='YTD')cutoff=new Date(end.getFullYear(),0,1);return cutoff?hist.filter(x=>new Date(x.date+'T12:00:00')>=cutoff):hist}
function renderStockChart(){const p=DATA?.portfolio?.[currentPerson]||{},c=cfg();if(!p.ticker)return;const rows=rangedRows(c.priceKey,currentRange),latest=DATA?.market?.latest||{};setText('chartPrice',c.symbol+' '+num(latest[c.priceKey]));setText('lastUsd',c.symbol+' '+num(latest[c.priceKey]));setText('fx',num(latest[c.fxKey],2));const ret=periodChange(rows,c.priceKey);setReturn('periodReturn',ret);const markers=(DATA?.market?.purchaseMarkers||[]).filter(m=>m.person===currentPerson&&m.ticker===p.ticker&&rows.some(r=>r.date===m.date));if(showSP){drawCompareChart(rows,markers,c);const br=periodChange(rows.filter(x=>valid(x[c.benchmarkKey])),c.benchmarkKey);$('comparisonResult').innerHTML=`<b>${c.ticker} ${pct(ret)}</b><span>${c.benchmark} ${pct(br)}</span>`;$('stockLegend').innerHTML=`<span><i class="line-dot"></i>${c.ticker}</span><span><i class="sp-dot"></i>${c.benchmark}</span><span><i class="buy-dot"></i>Mitt kjøp</span>`}else{drawLine('priceChart',rows,c.priceKey,markers,'chart-line',c);$('comparisonResult').innerHTML='';$('stockLegend').innerHTML=`<span><i class="line-dot"></i>${c.ticker}</span><span><i class="buy-dot"></i>Mitt kjøp</span>`}renderMarketChanges()}
function renderFxChart(){const c=cfg(),rows=rangedRows(c.fxKey,fxRange),latest=DATA?.market?.latest||{};setText('fxChartNow',valid(latest[c.fxKey])?num(latest[c.fxKey],2)+' kr':'–');const r=periodChange(rows,c.fxKey);setReturn('fxPeriodReturn',r);drawLine('fxChart',rows,c.fxKey,[],'fx-line',c)}
function periodChange(rows,key){return rows.length>1&&N(rows[0][key])?N(rows[rows.length-1][key])/N(rows[0][key])-1:null}
function renderMarketChanges(){const h=DATA?.market?.history||[],c=cfg();addChange('lastUsd',changeDays(h,c.priceKey,1),changeDays(h,c.priceKey,30));addChange('fx',changeDays(h,c.fxKey,1),changeDays(h,c.fxKey,30))}
function changeDays(h,key,days){const a=h.filter(x=>x.date&&valid(x[key]));if(a.length<2)return null;const last=a[a.length-1],cut=new Date(last.date+'T12:00:00');cut.setDate(cut.getDate()-days);let first=a[0];for(let i=a.length-1;i>=0;i--){if(new Date(a[i].date+'T12:00:00')<=cut){first=a[i];break}}return N(first[key])?N(last[key])/N(first[key])-1:null}
function addChange(id,day,month){const el=$(id);if(!el)return;const box=el.parentElement;let e=box.querySelector('.market-change');if(!e){e=document.createElement('div');e.className='market-change';box.appendChild(e)}e.innerHTML=`<span class="${N(day)>=0?'positive':'negative'}">${N(day)>=0?'▲':'▼'} ${pct(Math.abs(N(day)))} dag</span><span class="${N(month)>=0?'positive':'negative'}">${N(month)>=0?'▲':'▼'} ${pct(Math.abs(N(month)))} 1 mnd</span>`}
function renderPurchase(p){const c=cfg(),perf=p.stockPerformance||{};setReturn('purchaseReturn',perf.returnPct);const gain=$('purchaseGain');gain.textContent=nok(perf.gainNOK);gain.classList.remove('positive','negative');if(valid(perf.gainNOK))gain.classList.add(N(perf.gainNOK)>=0?'positive':'negative');const buys=(DATA?.market?.purchaseMarkers||[]).filter(x=>x.person===currentPerson&&x.ticker===p.ticker);if(!buys.length){$('purchaseDetails').innerHTML='<div class="detail"><span>Kjøp</span><strong>Ingen registrert handel</strong></div>';return}const b=buys[buys.length-1],rows=[['Dato',formatDate(b.date)],['Antall',num(b.shares,0)],['Kjøpskurs',c.symbol+' '+num(b.priceLocal)],[c.currency+'/NOK',num(b.fxNOK,2)],['Kjøpsverdi',nok(b.purchaseValueNOK)],['Gebyr',nok(b.feeNOK)],['Kostpris inkl. gebyr',nok(perf.costNOK)]];$('purchaseDetails').innerHTML=rows.map(r=>`<div class="detail"><span>${r[0]}</span><strong>${r[1]}</strong></div>`).join('')}
// Keep preliminary Q3 data out of complete-quarter EPS/earnings comparisons.
const financialNumber=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const companyIncome=()=>DATA?.financials?.[currentPerson==='Malin'?'incomeADS':'incomeMCD']||[];
function latestCompanyQuarter(){
 const rows=companyIncome().filter(x=>/^Q\d 20\d{2}$/.test(x.period)&&financialNumber(x.revenue)&&financialNumber(x.eps));
 return rows[rows.length-1]||null;
}
function yoyMetric(q,prior,key,sourceKey){
 if(financialNumber(q?.[sourceKey]))return Number(q[sourceKey]);
 if(!prior||!financialNumber(q?.[key])||!financialNumber(prior?.[key])||Number(prior[key])===0)return null;
 return Number(q[key])/Number(prior[key])-1;
}
function renderCompany(){
 const ads=currentPerson==='Malin',ids=['companyQuarterCard','companyTrendCard','companyKpiCard','companyPeCard','companyLearningCard'];
 ids.forEach(id=>{if($(id))$(id).style.display='block'});
 setText('companyPageTitle',ads?'Adidas':'McDonald’s');
 const intro=document.querySelector('#page-company .intro p');
 if(intro)intro.textContent=ads?'Hvordan utvikler salget, fortjenesten og lageret seg hos Adidas?':'Hva tjener McDonald’s, hvordan går restaurantene – og hva betaler markedet for overskuddet?';
 document.querySelector('#companyKpiCard .eyebrow').textContent=ads?'HVORDAN GÅR ADIDAS?':'HVORDAN GÅR RESTAURANTENE?';
 document.querySelector('#companyQuarterCard .metrics > div:first-child .explain').textContent=ads?'Adidas sitt salg dette kvartalet':'Pengene McDonald’s fikk inn i kvartalet';
 document.querySelector('#companyLearningCard p').textContent=ads?'① Vokser salget?   ② Blir Adidas mer lønnsomt?   ③ Øker lageret raskere enn salget?':'① Vokser salget?   ② Vokser overskuddet?   ③ Hva betaler markedet for overskuddet?';
 const inc=companyIncome().filter(x=>/^Q\d 20\d{2}$/.test(x.period));
 const q=latestCompanyQuarter();
 if(!q){setText('latestQuarter','Ingen regnskapstall');$('companyChart').innerHTML='';return}
 const yearAgo=findYearAgo(inc,q.period),money=v=>financialNumber(v)?cfg().symbol+num(Number(v)/1000,1)+' milliarder':'–';
 setText('latestQuarter',prettyPeriod(q.period));setText('companyTicker',ads?'ADS':'MCD');
 setText('revenue',money(q.revenue));setPlainDelta('revenueGrowth',yoyMetric(q,yearAgo,'revenue','revenueGrowthYoY'),'fra samme kvartal i fjor');
 setText('opIncome',money(q.operatingIncome));setPlainDelta('opGrowth',yoyMetric(q,yearAgo,'operatingIncome','operatingIncomeGrowthYoY'),'fra samme kvartal i fjor');
 setText('eps',financialNumber(q.eps)?cfg().symbol+num(q.eps):'–');setPlainDelta('epsGrowth',yoyMetric(q,yearAgo,'eps','epsGrowthYoY'),'fra samme kvartal i fjor');
 setText('margin',financialNumber(q.operatingMargin)?pct(q.operatingMargin):'–');
 const md=yearAgo&&financialNumber(yearAgo.operatingMargin)&&financialNumber(q.operatingMargin)?Number(q.operatingMargin)-Number(yearAgo.operatingMargin):null;
 const me=$('marginChange');if(me){me.classList.remove('positive','negative');if(md!==null){me.textContent=`${num(Math.abs(md)*100,1)} prosentpoeng ${md>=0?'høyere':'lavere'} enn samme kvartal i fjor`;me.classList.add(md>=0?'positive':'negative')}else me.textContent='–'}
 renderCompanyChart();renderKpi();renderPE();
}
function setPlainDelta(id,v,label){const e=$(id);if(!e)return;e.classList.remove('positive','negative');e.textContent=valid(v)?`${N(v)>=0?'↑':'↓'} ${pct(Math.abs(N(v)))} ${label}`:'–';if(valid(v))e.classList.add(N(v)>=0?'positive':'negative')}
function findYearAgo(rows,period){const m=String(period).match(/^Q(\d)\s+(\d{4})$/);if(!m)return null;return rows.find(x=>x.period===`Q${m[1]} ${N(m[2])-1}`)||null}
function prettyPeriod(p){return String(p).replace(/^Q(\d)\s+(\d{4})$/,'Q$1 $2')}
function renderCompanyChart(){const rows=companyIncome().filter(x=>/^Q\d 20\d{2}$/.test(x.period)&&financialNumber(x[companyMetric])&&financialNumber(x.eps)).slice(-6);drawBars('companyChart',rows,companyMetric)}
function renderKpi(){
 const ads=currentPerson==='Malin',box=$('companyKpiCard');
 const labels=box.querySelectorAll('.pulse-grid > div > span');
 const explanations=box.querySelectorAll('.pulse-grid > div > small');
 if(ads){
  const descriptions=[['Omsetningsvekst','Sammenlignet med samme kvartal året før'],['Driftsmargin','Andel av omsetningen som blir driftsresultat'],['Lagervekst','Endring i lageret fra samme kvartal i fjor'],['Fri kontantstrøm','Penger fra drift minus investeringer i kvartalet']];
  descriptions.forEach((d,i)=>{labels[i].textContent=d[0];explanations[i].textContent=d[1]});
  const q=latestCompanyQuarter(),k=(DATA?.kpi?.ads||[]).find(x=>x.period===q?.period)||{},
        b=(DATA?.financials?.balanceADS||[]).find(x=>x.period===q?.period)||{},
        cf=(DATA?.financials?.cashFlowADS||[]).find(x=>x.period===q?.period)||{};
  const growth=financialNumber(k.reportedSalesGrowth)?k.reportedSalesGrowth:yoyMetric(q,findYearAgo(companyIncome(),q?.period),'revenue','revenueGrowthYoY');
  const inventory=financialNumber(k.inventoryGrowth)?k.inventoryGrowth:null;
  setText('compSales',growth!==null?pct(growth):'–');setText('usCompSales',financialNumber(q?.operatingMargin)?pct(q.operatingMargin):'–');
  setText('loyaltyUsers',inventory!==null?pct(inventory):'–');
  setText('loyaltySales',financialNumber(cf.freeCashFlow)?'€'+num(cf.freeCashFlow,0)+' mill.':'–');
 }else{
  const descriptions=[['Salg i eksisterende restauranter – globalt','Endring i restauranter som har vært åpne en stund'],['Salg i eksisterende restauranter – USA','Utviklingen i hjemmemarkedet'],['Aktive lojalitetsbrukere','Brukere de siste 90 dagene'],['Salg til lojalitetsmedlemmer','Siste 12 måneder']];
  descriptions.forEach((d,i)=>{labels[i].textContent=d[0];explanations[i].textContent=d[1]});
  const rows=(DATA?.kpi?.mcd||[]).filter(x=>/^Q\d/.test(x.period)),q=rows[rows.length-1]||{};
  setText('compSales',pct(q.globalComparableSales));setText('usCompSales',pct(q.usComparableSales));setText('loyaltyUsers',valid(q.loyaltyUsersM)?num(q.loyaltyUsersM,0)+' millioner':'–');setText('loyaltySales',valid(q.loyaltySalesTtmBn)?'$'+num(q.loyaltySalesTtmBn,0)+' milliarder':'–');
 }
}
function renderPE(){
 const ads=currentPerson==='Malin',all=DATA?.valuation?.history||[];
 const rows=all.map(x=>({date:x.date,peTtm:ads?x.ticker2PeTtm:x.peTtm})).filter(x=>x.date&&financialNumber(x.peTtm)&&Number(x.peTtm)>0);
 const latestPrice=DATA?.market?.latest?.[ads?'adsEUR':'mcdUSD'];
 const yieldRow=(DATA?.valuation?.currentRaw||[]).find(r=>r['VALUATION - STATUS']==='Dividend Yield');
 const dy=yieldRow?.[ads?'Adidas':'McDonalds'];
 setText('stockDividendYield',financialNumber(dy)?sharePct(dy):'–');
 setText('stockDividendHelp',ads?'Siste årsutbytte / aksjekurs':'Siste kvartalsutbytte × 4 / aksjekurs');
 // Current trailing EPS is calculated from the latest four quarterly earnings in JSON.
 const quarters=companyIncome().filter(x=>/^Q\d 20\d{2}$/.test(x.period)&&financialNumber(x.eps));
 const trailing=quarters.slice(-4);
 const epsTtm=trailing.length===4?trailing.reduce((sum,q)=>sum+Number(q.eps),0):null;
 const latest=financialNumber(latestPrice)&&epsTtm>0?Number(latestPrice)/epsTtm:null;
 const cur=rows[rows.length-1];setText('currentPE',financialNumber(latest)?num(latest,1)+'×':cur?num(cur.peTtm,1)+'×':'–');
 drawLine('peChart',rows,'peTtm',[],'chart-line');setText('peStart',rows[0]?formatDate(rows[0].date):'–');setText('peEnd',cur?formatDate(cur.date):'–');
 const help=document.querySelector('#companyPeCard .chart-help');if(help)help.textContent=`P/E viser hvor mye markedet betaler for én ${ads?'euro':'dollar'} i årlig fortjeneste. Grafen viser kvartalsslutt, tallet viser siste tilgjengelige kurs.`;
 setText('stockPE',financialNumber(latest)?num(latest,1)+'×':cur?num(cur.peTtm,1)+'×':'–');
}

function renderPortfolioChart(p){const rows=(p.history||[]).filter(x=>x.date&&valid(x.totalValueNOK));const svg=$('portfolioChart');if(!svg)return;if(!rows.length){svg.innerHTML='';setText('portfolioHistoryNote','Historikken starter når første måling er registrert.');return}drawMultiPortfolio(svg,rows);setText('portfolioHistoryNote',rows.length<2?'Første målepunkt er registrert. Kurven blir synlig når neste månedsverdi legges inn.':'Kurvene viser verdi. Flytting av penger mellom plasseringer påvirker derfor også linjene.')}
function niceStep(span,targetTicks=4){if(!Number.isFinite(span)||span<=0)return 1;const raw=span/Math.max(targetTicks-1,1),power=Math.pow(10,Math.floor(Math.log10(raw))),fraction=raw/power;let niceFraction;if(fraction<=1)niceFraction=1;else if(fraction<=2)niceFraction=2;else if(fraction<=2.5)niceFraction=2.5;else if(fraction<=5)niceFraction=5;else niceFraction=10;return niceFraction*power}
function niceScale(minValue,maxValue,targetTicks=4,includeZero=false){let lo=Number(minValue),hi=Number(maxValue);if(!Number.isFinite(lo)||!Number.isFinite(hi))return{min:0,max:1,step:1,ticks:[0,1]};if(includeZero){lo=Math.min(0,lo);hi=Math.max(0,hi)}if(lo===hi){const p=Math.abs(lo)||1;lo-=p*.1;hi+=p*.1}const step=niceStep(hi-lo,targetTicks),min=Math.floor(lo/step)*step,max=Math.ceil(hi/step)*step,ticks=[];for(let v=min,n=0;v<=max+step*.001&&n<12;v+=step,n++)ticks.push(Math.abs(v)<step*1e-9?0:v);return{min,max,step,ticks}}
function shortPortfolioDate(s){const d=new Date(String(s).slice(0,10)+'T12:00:00');return isNaN(d)?String(s):new Intl.DateTimeFormat('nb-NO',{day:'numeric',month:'short'}).format(d)}
function drawMultiPortfolio(svg,rows){const w=700,h=280,L=82,R=18,T=22,B=48,keys=[['totalValueNOK','portfolio-total','#24212a'],['stockValueNOK','portfolio-stock','#7b2cbf'],['equityFundValueNOK','portfolio-equity','#1479d1'],['fixedIncomeFundValueNOK','portfolio-fixed','#00a884'],['cashNOK','portfolio-cash','#f08a24']],vals=[];rows.forEach(r=>keys.forEach(k=>{if(valid(r[k[0]]))vals.push(N(r[k[0]]))}));const peak=Math.max(...vals,1),scale=niceScale(0,peak*1.05,5,true),min=scale.min,max=scale.max,rg=max-min,x=i=>rows.length===1?(L+w-R)/2:L+(w-L-R)*i/(rows.length-1),y=v=>T+(h-T-B)*(1-(N(v)-min)/rg);let html='';scale.ticks.slice().reverse().forEach(v=>{const Y=y(v);html+=`<line class="grid-line" x1="${L}" y1="${Y}" x2="${w-R}" y2="${Y}"/><text class="axis-label" text-anchor="end" x="${L-10}" y="${Y+6}">${compactNok(v)}</text>`});keys.forEach(k=>{const pts=rows.map((r,i)=>valid(r[k[0]])?`${x(i)},${y(r[k[0]])}`:'').filter(Boolean).join(' ');if(rows.length>1&&pts)html+=`<polyline class="${k[1]}" points="${pts}"/>`;rows.forEach((r,i)=>{if(valid(r[k[0]]))html+=`<circle class="portfolio-point" fill="${k[2]}" cx="${x(i)}" cy="${y(r[k[0]])}" r="${k[0]==='totalValueNOK'?6:4}"/>`})});rows.forEach((r,i)=>{if(rows.length<=5||i===0||i===rows.length-1)html+=`<text class="axis-label" text-anchor="${rows.length===1?'middle':i===0?'start':i===rows.length-1?'end':'middle'}" x="${x(i)}" y="${h-9}">${shortPortfolioDate(r.date)}</text>`});svg.innerHTML=html}
function compactNok(v){return Math.abs(v)>=1000?num(v/1000,0)+'k':num(v,0)}
function drawCompareChart(rows,markers,c=cfg()){const svg=$('priceChart');if(!svg||rows.length<2){if(svg)svg.innerHTML='';return}const pk=c.priceKey,bk=c.benchmarkKey,baseM=N(rows[0][pk]),bench=rows.filter(x=>valid(x[bk])),baseS=bench.length?N(bench[0][bk]):null,rr=rows.map(r=>Object.assign({},r,{stockP:(N(r[pk])/baseM-1)*100,benchP:baseS&&valid(r[bk])?(N(r[bk])/baseS-1)*100:null})),vals=[];rr.forEach(r=>{if(valid(r.stockP))vals.push(r.stockP);if(valid(r.benchP))vals.push(r.benchP)});const scale=niceScale(Math.min(...vals),Math.max(...vals),5,true),lo=scale.min,hi=scale.max,rg=hi-lo,w=700,h=330,L=78,R=18,T=18,B=48,x=i=>L+(w-L-R)*i/(rr.length-1),y=v=>T+(h-T-B)*(1-(v-lo)/rg);let s='';scale.ticks.slice().reverse().forEach(v=>{const Y=y(v);s+=`<line class="grid-line" x1="${L}" y1="${Y}" x2="${w-R}" y2="${Y}"/><text class="axis-label" text-anchor="end" x="${L-10}" y="${Y+6}">${v>0?'+':''}${num(v,0)}%</text>`});s+=`<polyline class="chart-line" points="${rr.map((r,i)=>x(i)+','+y(r.stockP)).join(' ')}"/><polyline class="sp-line" points="${rr.map((r,i)=>valid(r.benchP)?x(i)+','+y(r.benchP):'').filter(Boolean).join(' ')}"/>`;addXAxis(rr,x,h,s2=>s+=s2);markers.forEach(m=>{const i=rr.findIndex(r=>r.date===m.date);if(i>=0){const X=x(i),Y=y(rr[i].stockP);s+=`<line class="buy-line" x1="${X}" y1="${T}" x2="${X}" y2="${h-B}"/><circle class="buy-point" cx="${X}" cy="${Y}" r="7"/>`}});svg.innerHTML=s}
function drawLine(id,rows,key,markers=[],lineClass='chart-line',c=cfg()){const svg=$(id);if(!svg||rows.length<2){if(svg)svg.innerHTML='';return}const w=700,h=id==='priceChart'?330:250,L=78,R=18,T=18,B=46,vals=rows.map(r=>N(r[key])).filter(Number.isFinite),min0=Math.min(...vals),max0=Math.max(...vals),pad=(max0-min0||Math.abs(max0)||1)*.06,scale=niceScale(min0-pad,max0+pad,5,false),min=scale.min,max=scale.max,rg=max-min||1,x=i=>L+(w-L-R)*i/(rows.length-1),y=v=>T+(h-T-B)*(1-(N(v)-min)/rg);let html='';scale.ticks.slice().reverse().forEach(v=>{const Y=y(v);html+=`<line class="grid-line" x1="${L}" y1="${Y}" x2="${w-R}" y2="${Y}"/><text class="axis-label" text-anchor="end" x="${L-10}" y="${Y+6}">${axisValue(key,v,c)}</text>`});html+=`<polyline class="${lineClass}" points="${rows.map((r,i)=>x(i)+','+y(r[key])).join(' ')}"/>`;addXAxis(rows,x,h,s=>html+=s);markers.forEach(m=>{const i=rows.findIndex(r=>r.date===m.date);if(i>=0){const X=x(i),Y=y(rows[i][key]);html+=`<line class="buy-line" x1="${X}" y1="${T}" x2="${X}" y2="${h-B}"/><circle class="buy-point" cx="${X}" cy="${Y}" r="7"/><text class="buy-label" x="${Math.min(X+9,w-90)}" y="${Math.max(Y-12,25)}">Kjøp</text>`}});svg.innerHTML=html}
function addXAxis(rows,x,h,add){const idx=[0,Math.round((rows.length-1)*.25),Math.round((rows.length-1)*.5),Math.round((rows.length-1)*.75),rows.length-1];idx.forEach((n,i)=>add(`<text class="axis-label" text-anchor="${i===0?'start':i===4?'end':'middle'}" x="${x(n)}" y="${h-8}">${shortDate(rows[n].date)}</text>`))}
function drawBars(id,rows,key){const svg=$(id);if(!svg||!rows.length){if(svg)svg.innerHTML='';return}const w=700,h=300,L=78,R=18,T=76,B=50,vals=rows.map(r=>N(r[key])).filter(Number.isFinite),max0=Math.max(...vals),min0=Math.min(0,...vals),scale=niceScale(min0,max0*1.08,5,true),max=scale.max,min=scale.min,rg=max-min||1,plotH=h-T-B,gap=(w-L-R)/rows.length,bw=gap*.60;let html='';scale.ticks.slice().reverse().forEach(v=>{const Y=T+plotH*(max-v)/rg;html+=`<line class="grid-line" x1="${L}" y1="${Y}" x2="${w-R}" y2="${Y}"/><text class="axis-label" text-anchor="end" x="${L-10}" y="${Y+6}">${barValue(key,v)}</text>`});rows.forEach((r,i)=>{const v=N(r[key]),baseY=T+plotH*(max-0)/rg,y=T+plotH*(max-v)/rg,bh=Math.abs(baseY-y),x=L+i*gap+(gap-bw)/2,topY=Math.min(y,baseY),prev=i>0?rows[i-1]:null;let ch=null;if(prev&&valid(prev[key])&&N(prev[key])!==0){ch=key==='operatingMargin'?N(r[key])-N(prev[key]):N(r[key])/N(prev[key])-1}html+=`<rect x="${x}" y="${topY}" width="${bw}" height="${Math.max(bh,2)}" rx="7" fill="#7b2cbf"/><text class="bar-value" text-anchor="middle" x="${x+bw/2}" y="${Math.max(topY-30,31)}">${barValue(key,v)}</text>`;if(valid(ch)){const sign=ch>0?'+':ch<0?'−':'';const arrow=ch>0?'▲ ':ch<0?'▼ ':'';const txt=key==='operatingMargin'?`${arrow}${sign}${num(Math.abs(ch)*100,1)} pp`:`${arrow}${sign}${sharePct(Math.abs(ch))}`;html+=`<text class="bar-change ${ch>=0?'svg-positive':'svg-negative'}" text-anchor="middle" x="${x+bw/2}" y="${Math.max(topY-11,52)}">${txt}</text>`}html+=`<text class="axis-label" text-anchor="middle" x="${x+bw/2}" y="${h-13}">${r.period.replace(' 20','’')}</text>`});svg.innerHTML=html}
function barValue(key,v){if(key==='revenue')return cfg().symbol+num(v/1000,1)+' mrd';if(key==='eps')return cfg().symbol+num(v,2);if(key==='operatingMargin')return num(v*100,1)+'%';return num(v,1)}
function axisValue(key,v,c=cfg()){if(key===c.priceKey)return c.symbol+Math.round(v);if(key===c.fxKey)return num(v,2);if(key==='peTtm')return num(v,1)+'×';return num(v,1)}
function shortDate(s){const d=new Date(String(s).slice(0,10)+'T12:00:00');return isNaN(d)?String(s):new Intl.DateTimeFormat('nb-NO',{month:'short',year:'2-digit'}).format(d)}
function formatDate(s){if(!s)return'–';const d=new Date(String(s).slice(0,10)+'T12:00:00');return isNaN(d)?String(s):new Intl.DateTimeFormat('nb-NO',{day:'2-digit',month:'short',year:'numeric'}).format(d)}
function formatDateTime(s){if(!s)return'–';const d=new Date(s);return isNaN(d)?String(s):new Intl.DateTimeFormat('nb-NO',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}).format(d)}
init();
