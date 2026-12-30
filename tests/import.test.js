const fs=require('fs'),path=require('path'),A=require('assert');
const core=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').split('/*core*/')[1].split('/*end*/')[0];
const C=new Function(core+';return{parseCSV,numC,dateC,guess,readTable,importRows,openRisk,soldPart,avgExit,realised,pnl,closed,sizeOf,stats}')();
let n=0;const t=(k,f)=>{f();n++;console.log('ok',k)},run=(csv,o)=>{const T=C.readTable(C.parseCSV(csv));return{...C.importRows(T,T.mode,C.guess(T.head,T.mode),o),mode:T.mode}},near=(a,b)=>A.ok(Math.abs(a-b)<1e-6,a+' != '+b);
t('partial = weighted by hand',()=>{const b={dir:'long',market:'stock',entry:100,stop:95,risk:50,qty:10,exit:null,actual:null};
 const h={...b,xu:'pct',exits:[{p:110,n:50}]};near(C.soldPart(h),.5);near(C.realised(h),50);near(C.openRisk(h),25);
 const f={...b,xu:'qty',exits:[{p:110,n:5},{p:120,n:5}]};f.exit=C.avgExit(f);near(f.exit,115);near(C.pnl(f),150);near(C.openRisk(f),0);
 near(C.openRisk(b),50);near(C.openRisk({...b,stopNow:98}),20);near(C.openRisk({...b,stopNow:103}),0);A.equal(C.openRisk({...b,stop:null}),null);
 near(C.realised({...b,stop:null,risk:null,xu:'qty',exits:[{p:110,n:4}]}),40);
 near(C.openRisk({...b,dir:'short',stop:105,stopNow:102}),20)});
t('fractional shares',()=>{const o={cap:500,risk:1,entry:900,stop:880,market:'stock'};A.equal(C.sizeOf(o).q,0);A.equal(C.sizeOf({...o,frac:true}).q,.25);near(C.sizeOf({...o,frac:true}).real,5)});
t('numbers',()=>{for(const[a,b]of[['$1,234.50',1234.5],['(12.30)',-12.3],['($1,000.00)',-1000],['--',null],['',null],['@187.3',187.3],["'-5",-5],['-$3.2',-3.2]])A.equal(C.numC(a),b)});
t('dates',()=>{for(const[a,b,d]of[['01/05/2026','2026-01-05T00:00'],['01/05/2026','2026-05-01T00:00',1],['2026-01-05, 10:31:22','2026-01-05T10:31'],['20260105;153045','2026-01-05T15:30'],['01/05/2026 03:07:09 PM EST','2026-01-05T15:07'],['1/5/26 12:05 AM','2026-01-05T00:05'],['01/05/2026 as of 01/02/2026','2026-01-05T00:00'],['Jan 5, 2026','2026-01-05T00:00'],['05-Jan-2026','2026-01-05T00:00'],['13/40/2026',''],['02/30/2026',''],['x',''],['2026-01-05T10:31:00Z','2026-01-05T10:31']])A.equal(C.dateC(a,d),b,a)});
t('newest-first history with dividends, options, fees',()=>{const x=run(`"Transactions for account"\n"Date","Action","Symbol","Description","Quantity","Price","Fees & Comm","Amount"
"01/09/2026","Sell","AAPL","APPLE","5","$210.00","$0.05","$1,049.95"
"01/08/2026","Cash Dividend","KO","COCA","","","","$3.10"
"01/07/2026","Sell","AAPL","APPLE","5","$200.00","$0.05","$999.95"
"01/06/2026","Buy to Open","NVDA 02/20/2026 120.00 C","CALL","1","$3.00","$0.65","-$300.65"
"01/05/2026","Buy","AAPL","APPLE","10","$190.00","","-$1,900.00"
"01/05/2026","Sell","TSLA","TESLA","3","$250.00","","$750.00"`);
 A.equal(x.mode,'exec');A.equal(x.trades.length,1);const a=x.trades[0];A.equal(a.entry,190);A.equal(a.exit,205);A.equal(a.qty,10);near(a.actual,149.9);A.equal(a.closedAt,'2026-01-09T00:00');A.equal(x.skip.side,1);A.equal(x.skip.other,1);A.equal(x.orphan,1)});
t('orders file: cancelled rows, filled qty, avg price',()=>{const x=run(`Name,Symbol,Side,Status,Filled,Total Qty,Price,Avg Price,Time-in-Force,Placed Time,Filled Time
Apple,AAPL,Buy,Filled,10,10,@190.00,189.50,DAY,01/05/2026 09:31:00 EST,01/05/2026 09:31:02 EST
Apple,AAPL,Sell,Cancelled,0,10,@200.00,,DAY,01/05/2026 09:40:00 EST,
Apple,AAPL,Sell,Filled,4,4,@195.00,195.10,DAY,01/05/2026 10:31:00 EST,01/05/2026 10:31:02 EST`);const a=x.trades[0];A.equal(a.entry,189.5);A.equal(a.openedAt,'2026-01-05T09:31');A.equal(C.closed(a),false);A.deepEqual(a.exits,[{p:195.1,n:4}]);A.equal(a.xu,'qty');A.equal(a.qty,10);A.equal(x.skip.cancel,1)});
t('signed quantity, semicolon, scale-in, flip short',()=>{const x=run(`Symbol;Date/Time;Quantity;T. Price;Comm/Fee
MSFT;2026-01-05, 10:00:00;10;400;-1
MSFT;2026-01-05, 11:00:00;10;410;-1
MSFT;2026-01-06, 10:00:00;-30;420;-3
MSFT;2026-01-07, 10:00:00;10;415;-1`,{allowShort:true});A.equal(x.trades.length,2);const[a,b]=x.trades;near(a.entry,405);near(a.actual,300-2-2);A.equal(b.dir,'short');near(b.actual,50-1-1)});
t('explicit short + cover',()=>{const x=run(`Symbol,Date,Side,Qty,Price\nAMD,2026-01-05,Sell Short,5,150\nAMD,2026-01-06,Buy to Cover,5,140`);A.equal(x.trades[0].dir,'short');A.equal(x.trades[0].actual,50)});
t('closed positions file',()=>{const x=run(`Symbol,Quantity,Date Acquired,Date Sold,Open Price,Close Price,Gain/Loss\nKO,100,01/05/2026,02/05/2026,60,62.5,$249.00\nPEP,10,01/05/2026,02/06/2026,150,140,($100.50)`);A.equal(x.mode,'trip');A.equal(x.trades.length,2);A.equal(x.trades[0].actual,249);A.equal(x.trades[1].actual,-100.5);A.equal(x.trades[1].exit,140)});
t('stable ids; open trade keeps its id when closed',()=>{const h='Symbol,Date,Side,Qty,Price\n',b='AMD,2026-01-05,Buy,5,150\n',c='AMD,2026-01-06,Sell,5,160\n';const x=run(h+b),y=run(h+b+c),z=run(h+b+c);A.equal(x.trades[0].id,y.trades[0].id);A.equal(y.trades[0].id,z.trades[0].id);const w=run(h+b+c+b+c);A.equal(new Set(w.trades.map(t=>t.id)).size,w.trades.length)});
t('day-first detection',()=>{const x=run('Symbol,Date,Side,Qty,Price\nAMD,05/01/2026,Buy,5,150\nAMD,20/01/2026,Sell,5,160');A.equal(x.trades[0].openedAt,'2026-01-05T00:00')});
t('random executions conserve cash',()=>{for(let k=0;k<400;k++){let h=0,cash=0,f='Symbol,Date,Side,Qty,Price,Commission\n';for(let i=0;i<20;i++){const q=1+Math.floor(Math.random()*9),buy=h<=0||Math.random()<.5,qq=buy?q:Math.min(q,h),p=+(50+Math.random()*50).toFixed(2);h+=buy?qq:-qq;cash+=(buy?-1:1)*qq*p-.5;f+=`ABC,2026-01-${String(i+1).padStart(2,'0')},${buy?'Buy':'Sell'},${qq},${p},0.5\n`}if(h){cash+=h*70-.5;f+=`ABC,2026-01-30,Sell,${h},70,0.5\n`}const x=run(f);A.ok(Math.abs(C.stats(x.trades).net-cash)<.01)}});
console.log(n+' passed');
