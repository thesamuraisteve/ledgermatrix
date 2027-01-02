var Z={USD:{code:"USD",symbol:"$",label:"USD ($)",decimals:2},EUR:{code:"EUR",symbol:"\u20AC",label:"EUR (\u20AC)",decimals:2},GBP:{code:"GBP",symbol:"\xA3",label:"GBP (\xA3)",decimals:2},AUD:{code:"AUD",symbol:"A$",label:"AUD (A$)",decimals:2},JPY:{code:"JPY",symbol:"\xA5",label:"JPY (\xA5)",decimals:0}},ut=Object.values(Z);function F(r){return!Number.isFinite(r)||r===0?0:(r<0?-1:1)*Math.round((Math.abs(r)+Number.EPSILON)*100)}function m(r){if(!Number.isFinite(r))return 0;let t=Math.round(r);return t===0?0:t}function W(r){let t=0;for(let e of r)t+=m(e);return t===0?0:t}function it(r,t){if(!Number.isFinite(r)||!Number.isFinite(t)||r===0||t===0)return 0;let e=Math.round(t*1e3);return m(m(r)*e/12e5)}function j(r){let t=r.trim();if(!t)return 0;let e=/^\(.*\)$/.test(t),i=t.includes("-"),o=e||i,a=t.replace(/[^0-9.,]/g,"");if(!a)return 0;let n=a.lastIndexOf(","),l=a.lastIndexOf(".");n>l?a.length-n-1<=2?a=a.replace(/\./g,"").replace(",","."):a=a.replace(/,/g,""):a=a.replace(/,/g,"");let s=a.split("."),c=s[0]||"0",p="";s.length===2?p=s[1]||"":s.length>2&&(p=s.pop()||"",c=s.join(""));let u=Number.parseInt(c||"0",10);if(!Number.isFinite(u))return 0;let h=p.padEnd(3,"0"),v=Number.parseInt(h.slice(0,2),10)||0,$=(Number.parseInt(h.slice(2,3),10)||0)>=5?1:0,C=u*100+v+$;return C===0?0:o?-C:C}function V(r,t="USD"){let e=Z[t]||Z.USD,i=m(r),o=i<0,a=Math.abs(i)/100,n;if(a===0)n="0";else if(a>=1e6){let s=a/1e6;n=`${s.toFixed(s>=10?1:2).replace(/\.?0+$/,"")}M`}else if(a>=1e3){let s=a/1e3;n=`${s.toFixed(s>=100?0:1).replace(/\.0$/,"")}k`}else n=Math.round(a).toLocaleString("en-US",{maximumFractionDigits:0});return`${o&&n!=="0"?"-":""}${e.symbol}${n}`}function f(r,t="USD",e={}){if(e.compact){let p=V(r,t);return e.signed&&m(r)>0?`+${p}`:p}let i=Z[t]||Z.USD,o=m(r),a=o<0,l=Math.abs(o)/100,s;return i.decimals===0?s=Math.round(l).toLocaleString("en-US",{maximumFractionDigits:0}):s=l.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),`${a?"-":e.signed&&o>0?"+":""}${i.symbol}${s}`}function tt(r,t){let e=m(r),i=m(t);return i<=0?e>0?100:0:Math.round(e/i*1e3)/10}function H(r){let t=m(r),e=t<0?"-":"",i=Math.abs(t),o=Math.floor(i/100),a=String(i%100).padStart(2,"0");return`${e}${o}.${a}`}var ee=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function pt(){let r=new Date,t=r.getFullYear(),e=String(r.getMonth()+1).padStart(2,"0");return`${t}-${e}`}function q(r){return r.slice(0,7)}function N(r,t){let e=r.split("-"),i=Number.parseInt(e[0]||"2026",10),o=Number.parseInt(e[1]||"1",10)-1,a=new Date(Date.UTC(i,o+t,1)),n=a.getUTCFullYear(),l=String(a.getUTCMonth()+1).padStart(2,"0");return`${n}-${l}`}function R(r,t=!1){let e=r.split("-"),i=e[0]||"",o=Math.max(0,Math.min(11,(Number.parseInt(e[1]||"1",10)||1)-1)),a=ee[o]||"Jan";return t?`${a} ${i}`:a}function ae(r,t){let e=[];for(let i=t-1;i>=0;i--)e.push(N(r,-i));return e}function Tt(r,t){let e=r.monthlyOverrides?.[t];return typeof e=="number"&&Number.isFinite(e)?m(e):m(r.monthlyBudgetCents)}function se(r,t,e){if(!r.rollover)return 0;let i=null;for(let s of t){let c=q(s.date);c<e&&(!i||c<i)&&(i=c)}if(r.monthlyOverrides)for(let s of Object.keys(r.monthlyOverrides))s<e&&(!i||s<i)&&(i=s);if(!i)return 0;let o=new Map;for(let s of t){if(s.type!=="expense"||s.categoryId!==r.id)continue;let c=q(s.date);c<e&&o.set(c,m((o.get(c)??0)+s.amountCents))}let a=0,n=i,l=0;for(;n<e&&l<120;){let s=Tt(r,n),c=o.get(n)??0;a=m(a+s-c),n=N(n,1),l++}return a}function ne(r,t){return r>t?"overspent":t>0&&r*100>=t*80?"warning":"healthy"}function kt(r,t,e){let i=e.filter(v=>q(v.date)===r),o=W(i.filter(v=>v.type==="income").map(v=>v.amountCents)),a=W(i.filter(v=>v.type==="expense").map(v=>v.amountCents)),n=m(o-a),l=new Map;for(let v of i)v.type==="expense"&&l.set(v.categoryId,m((l.get(v.categoryId)??0)+v.amountCents));let s=t.map(v=>{let M=Tt(v,r),$=se(v,e,r),C=l.get(v.id)??0,g=m(M+$),y=m(g-C),I=g>0?tt(C,g):C>0?100:0,A=ne(C,g);return{envelope:v,budgetedCents:M,rolloverCents:$,spentCents:C,availableCents:y,utilizationPct:I,status:A}}),c=W(s.map(v=>v.budgetedCents)),p=m(o-c),u=W(s.filter(v=>v.envelope.essential).map(v=>Math.max(v.spentCents,v.budgetedCents))),h=o>0?Math.round(n/o*1e3)/10:0;return{month:r,incomeCents:o,totalExpenseCents:a,netCashFlowCents:n,totalBudgetedCents:c,readyToAssignCents:p,envelopeSummaries:s,essentialSpendCents:u,savingsRatePct:h}}function St(r,t,e=6){let i=ae(t,e),o=new Map;for(let a of i)o.set(a,{income:0,expense:0});for(let a of r){let n=q(a.date),l=o.get(n);l&&(a.type==="income"?l.income=m(l.income+a.amountCents):l.expense=m(l.expense+a.amountCents))}return i.map(a=>{let n=o.get(a)||{income:0,expense:0};return{month:a,label:R(a),incomeCents:n.income,expenseCents:n.expense,netCents:m(n.income-n.expense)}})}function It(r,t,e){let i=new Map(t.map(l=>[l.id,l])),o=new Map;for(let l of e)l.type==="expense"&&q(l.date)===r&&o.set(l.categoryId,m((o.get(l.categoryId)??0)+l.amountCents));let a=W([...o.values()]);if(a<=0)return[];let n=[];for(let[l,s]of o.entries()){if(s<=0)continue;let c=i.get(l);n.push({categoryId:l,name:c?.name??"Uncategorized",color:c?.color??"#64748b",spentCents:s,sharePct:tt(s,a)})}return n.sort((l,s)=>s.spentCents-l.spentCents)}var oe=600;function ie(r,t){return r.filter(e=>e.balanceCents>0).sort((e,i)=>t==="snowball"?e.balanceCents!==i.balanceCents?e.balanceCents-i.balanceCents:i.apr-e.apr:e.apr!==i.apr?i.apr-e.apr:e.balanceCents-i.balanceCents)}function ht(r,t){return r<=0||t<=0?0:it(r,t)}function At(r,t,e,i){let o=r.filter($=>m($.balanceCents)>0),a=W(o.map($=>$.balanceCents));if(o.length===0||a<=0)return{strategy:e,monthsToPayoff:0,payoffDate:i,totalInterestCents:0,totalPaidCents:0,initialDebtCents:0,unpayable:!1,schedule:[{monthIndex:0,monthLabel:R(i,!0),totalRemainingCents:0,interestPaidCents:0,principalPaidCents:0}],payoffOrder:[]};let n=o.map($=>({id:$.id,name:$.name,balanceCents:m($.balanceCents),apr:Math.max(0,$.apr),minPaymentCents:Math.max(0,m($.minPaymentCents)),interestPaidCents:0,paidOffMonth:null})),l=m(W(n.map($=>$.minPaymentCents))+Math.max(0,m(t))),s=[{monthIndex:0,monthLabel:R(i,!0),totalRemainingCents:a,interestPaidCents:0,principalPaidCents:0}],c=[],p=0,u=0,h=0,v=!1,M=0;for(;h<oe;){let $=W(n.map(x=>x.balanceCents));if($<=0)break;h++;let C=0,g=0;for(let x of n){if(x.balanceCents<=0)continue;let T=ht(x.balanceCents,x.apr);x.balanceCents=m(x.balanceCents+T),x.interestPaidCents=m(x.interestPaidCents+T),C=m(C+T),p=m(p+T)}if(l<=0||h===1&&l<=C){v=!0;break}let y=l;for(let x of n){if(x.balanceCents<=0||y<=0)continue;let T=Math.min(x.balanceCents,x.minPaymentCents,y);x.balanceCents=m(x.balanceCents-T),y=m(y-T),g=m(g+T),u=m(u+T),x.balanceCents===0&&x.paidOffMonth===null&&(x.paidOffMonth=h,c.push({debtId:x.id,name:x.name,payoffMonthIndex:h,payoffDate:N(i,h),interestPaidCents:x.interestPaidCents}))}for(;y>0;){let T=ie(n,e)[0];if(!T)break;let w=Math.min(T.balanceCents,y);T.balanceCents=m(T.balanceCents-w),y=m(y-w),g=m(g+w),u=m(u+w),T.balanceCents===0&&T.paidOffMonth===null&&(T.paidOffMonth=h,c.push({debtId:T.id,name:T.name,payoffMonthIndex:h,payoffDate:N(i,h),interestPaidCents:T.interestPaidCents}))}let I=W(n.map(x=>x.balanceCents)),A=Math.max(0,m(g-C));if(s.push({monthIndex:h,monthLabel:R(N(i,h),!0),totalRemainingCents:I,interestPaidCents:C,principalPaidCents:A}),I<=0)break;if(I>=$){if(M++,M>=2){v=!0;break}}else M=0}return W(n.map($=>$.balanceCents))>0&&(v=!0),{strategy:e,monthsToPayoff:h,payoffDate:N(i,h),totalInterestCents:p,totalPaidCents:u,initialDebtCents:a,unpayable:v,schedule:s,payoffOrder:c}}function Pt(r,t,e){let i=At(r,t,"snowball",e),o=At(r,t,"avalanche",e),a=m(i.totalInterestCents-o.totalInterestCents),n=i.monthsToPayoff-o.monthsToPayoff,l="tie";return a>0||n>0?l="avalanche":(a<0||n<0)&&(l="snowball"),{snowball:i,avalanche:o,interestSavedWithAvalancheCents:a,monthsSavedWithAvalanche:n,recommendedStrategy:l}}function re(r){let t=Math.max(1,Math.min(360,r.horizonMonths??12)),{assumptions:e,monthlyIncomeCents:i,startMonth:o}=r,a=m(e.liquidCashCents),n=m(e.investmentBalanceCents),l=r.debts.map(g=>({balance:Math.max(0,m(g.balanceCents)),apr:Math.max(0,g.apr),minPay:Math.max(0,m(g.minPaymentCents))})),s=m(W(l.map(g=>g.minPay))+Math.max(0,m(r.extraDebtPaymentCents))),c=Math.max(0,Math.min(95,e.savingsRatePct)),p=m(Math.max(0,m(i))*Math.round(c*10)/1e3),u=Math.max(0,Math.min(100,e.investmentAllocationPct)),h=m(p*u/100),v=m(p-h),M=W(l.map(g=>g.balance)),$=[{monthIndex:0,month:o,label:R(o),cashCents:a,investmentsCents:n,debtCents:M,netWorthCents:m(a+n-M),cumulativeSavingsCents:0}],C=0;for(let g=1;g<=t;g++){let y=it(n,e.annualReturnPct);n=m(n+y+h),a=m(a+v),C=m(C+p);let I=s;for(let T of l){if(T.balance<=0)continue;let w=ht(T.balance,T.apr);T.balance=m(T.balance+w);let B=Math.min(T.balance,T.minPay,I);T.balance=m(T.balance-B),I=m(I-B)}if(I>0){let T=[...l].filter(w=>w.balance>0).sort((w,B)=>B.apr-w.apr);for(let w of T){if(I<=0)break;let B=Math.min(w.balance,I);w.balance=m(w.balance-B),I=m(I-B)}}let A=W(l.map(T=>T.balance)),x=N(o,g);$.push({monthIndex:g,month:x,label:R(x),cashCents:a,investmentsCents:n,debtCents:A,netWorthCents:m(a+n-A),cumulativeSavingsCents:C})}return $}function le(r,t){let e=r/100,i=Math.max(-.5,t/100),o=(1+e)/(1+i)-1;return Math.round(o*1e4)/100}function Ft(r){let t=Math.max(1,Math.min(30,Math.round(r.assumptions.horizonYears??20))),e=t*12,i=Math.max(0,Math.min(25,r.assumptions.annualReturnPct)),o=Math.max(0,Math.min(15,r.assumptions.inflationPct??2.5)),a=Math.max(2,Math.min(8,r.assumptions.safeWithdrawalRatePct??4)),n=le(i,o),l=Math.max(0,Math.min(95,r.assumptions.savingsRatePct)),s=m(Math.max(0,m(r.monthlyIncomeCents))*Math.round(l*10)/1e3),c=r.monthlyExpensesCents>0?m(r.monthlyExpensesCents):m(Math.max(0,r.monthlyIncomeCents-s)),p=m(c*12),u=p>0?m(p/(a/100)):0,h=n/100,v=S=>{if(u<=0)return 0;if(S<=0)return u;let P=Math.pow(1+h,S);return!Number.isFinite(P)||P<=0?u:m(u/P)},M=v(t),$=re({startMonth:r.startMonth,monthlyIncomeCents:r.monthlyIncomeCents,assumptions:r.assumptions,debts:r.debts,extraDebtPaymentCents:r.extraDebtPaymentCents,horizonMonths:e}),C=S=>Math.pow(1+o/100,S/12),g=S=>m(S.netWorthCents/C(S.monthIndex)),y=g($[0]),I=u>0&&y>=M,A=null,x=I?0:null,T=[{id:"ms_100k",label:"$100k",targetCents:1e7},{id:"ms_250k",label:"$250k",targetCents:25e6},{id:"ms_500k",label:"$500k",targetCents:5e7}];u>0&&T.push({id:"ms_fi",label:"FI Target",targetCents:u});let w=new Map;for(let S of $){let P=g(S);if(u>0&&A===null&&P>=u&&(A=S.monthIndex),u>0&&x===null){let b=Math.max(0,(e-S.monthIndex)/12),E=v(b);P>=E&&(x=S.monthIndex)}for(let b of T)!w.has(b.id)&&P>=b.targetCents&&w.set(b.id,S.monthIndex)}if(u>0&&A===null&&(s>0||n>0)){let S=g($[$.length-1]),P=Math.pow(1+h,1/12)-1;for(let b=e+1;b<=540;b++){if(S=m(S*(1+P)+s),S>=u){A=b;break}if(S<=0&&s<=0)break}}let B=[];for(let S=0;S<=t;S++){let P=Math.min($.length-1,S*12),b=$[P],E=g(b);B.push({yearIndex:S,monthIndex:b.monthIndex,month:b.month,label:S===0?"Now":`Yr ${S}`,nominalNetWorthCents:b.netWorthCents,realNetWorthCents:E,investmentsCents:b.investmentsCents,cashCents:b.cashCents,debtCents:b.debtCents,fiTargetCents:u,coastFireRequiredCents:v(t-S)})}let O=T.map(S=>{let P=w.get(S.id)??null;return{id:S.id,label:S.label,targetCents:S.targetCents,reached:P!==null,monthIndex:P,yearOffset:P!==null?Math.round(P/12*10)/10:null,date:P!==null?N(r.startMonth,P):null}}),L=B[B.length-1],k=A!==null?N(r.startMonth,A):null,_=x!==null?N(r.startMonth,x):null;return{horizonYears:t,realAnnualReturnPct:n,nominalAnnualReturnPct:i,inflationPct:o,safeWithdrawalRatePct:a,monthlySavingsCents:s,annualExpensesCents:p,fiTargetCents:u,coastFireTargetTodayCents:M,isCoastFireToday:I,coastFireDate:_,fiReached:A!==null&&A<=e,fiDate:k,monthsToFi:A,yearsToFi:A!==null?Math.round(A/12*10)/10:null,startingNetWorthCents:y,endingRealNetWorthCents:L.realNetWorthCents,endingNominalNetWorthCents:L.nominalNetWorthCents,yearlyPoints:B,milestones:O}}function mt(r,t,e){let i=Math.max(0,m(r)),o=Math.max(0,m(t)),a=Math.max(1,e),n=o>0?Math.round(i/o*10)/10:i>0?99:0,l=m(o*a),s=Math.max(0,m(l-i)),c="critical";return n>=a?c="strong":n>=a*.5&&(c="building"),{liquidCashCents:i,monthlyEssentialExpensesCents:o,runwayMonths:n,targetRunwayMonths:a,gapCents:s,status:c}}function Rt(r){let t=Math.max(0,m(r.targetCents-r.currentCents)),e=Math.min(100,tt(r.currentCents,r.targetCents)),i=t===0?0:r.monthlyContributionCents>0?Math.ceil(t/r.monthlyContributionCents):null;return{goal:r,progressPct:e,remainingCents:t,monthsToTarget:i}}function K(r){return r==="biweekly"||r==="annual"?r:"monthly"}function et(r){let t=Math.max(0,m(r.amountCents)),e=K(r.cadence);return e==="biweekly"?m(t*26):e==="annual"?t:m(t*12)}function at(r,t){let e=Math.max(1,Math.min(28,Math.round(r.dayOfMonth||1))),i=K(r.cadence),o=Number.parseInt(t.split("-")[1]||"1",10)||1;if(i==="annual"){let a=Math.max(1,Math.min(12,Math.round(r.annualMonth??1)));return o===a?[e]:[]}return i==="biweekly"?e<=14?[e,e+14]:[e]:[e]}function ce(r,t){return r.active&&at(r,t).length>0}function Et(r){return r.type!=="expense"?!1:r.isSubscription?!0:r.tags.some(t=>{let e=t.toLowerCase();return e.includes("sub")||e.includes("stream")||e.includes("cloud")||e.includes("saas")})}function Dt(r,t){let e=[],i=0,o=r.map(a=>{if(!a.active||a.postedMonths.includes(t))return i++,a;let n=at(a,t);if(n.length===0)return i++,a;let l=K(a.cadence);return n.forEach((s,c)=>{let p=String(s).padStart(2,"0"),u=`${t}-${p}`,h=l==="biweekly"&&n.length>1?` (${c+1}/${n.length})`:"";e.push({id:`tx_rec_${a.id}_${t}_${s}_${Math.random().toString(36).slice(2,6)}`,date:u,description:`${a.name}${h}`,amountCents:a.amountCents,type:a.type,categoryId:a.type==="income"?"income":a.categoryId,accountId:a.accountId,tags:[...a.tags,"recurring"].filter((v,M,$)=>$.indexOf(v)===M),recurringTemplateId:a.id})}),{...a,postedMonths:[...a.postedMonths,t]}});return{createdTransactions:e,updatedTemplates:o,skippedCount:i}}function rt(r,t){return r.filter(e=>ce(e,t)&&!e.postedMonths.includes(t)).length}function gt(r,t,e=7){let i=r.filter(g=>g.active&&g.type==="expense"),o=i.filter(g=>Et(g)),a=i.filter(g=>g.flaggedUnused===!0),n=W(i.map(g=>et(g))),l=m(n/12),s=W(o.map(g=>et(g))),c=m(s/12),p=W(a.map(g=>et(g))),u=m(p/12),h=Math.max(0,e)/100/12,v=0;if(u>0)if(h===0)v=m(u*120);else{let g=(Math.pow(1+h,120)-1)/h;v=m(u*g)}let M=[],$=0,C=0;for(let g of r){if(!g.active)continue;let y=at(g,t);if(y.length===0)continue;let I=g.postedMonths.includes(t),A=K(g.cadence),x=Et(g);I||($++,g.type==="expense"&&(C=m(C+g.amountCents*y.length)));for(let T of y)M.push({templateId:g.id,name:g.name,date:`${t}-${String(T).padStart(2,"0")}`,dayOfMonth:T,amountCents:g.amountCents,type:g.type,categoryId:g.categoryId,accountId:g.accountId,cadence:A,isSubscription:x,flaggedUnused:g.flaggedUnused===!0,posted:I})}return M.sort((g,y)=>g.dayOfMonth-y.dayOfMonth||y.amountCents-g.amountCents),{activeBillCount:i.length,subscriptionCount:o.length,totalAnnualBurnCents:n,monthlyEquivalentBurnCents:l,subscriptionAnnualBurnCents:s,subscriptionMonthlyBurnCents:c,unusedCount:a.length,unusedMonthlySavingsCents:u,unusedAnnualSavingsCents:p,unusedTenYearInvestedCents:v,dueUnpostedCount:$,dueUnpostedTotalCents:C,upcomingEvents:M}}var Bt={checking:"Checking",savings:"Savings",credit_card:"Credit Card",investment:"Investment"},z="acct_checking";function Y(r={}){let t=r.zeroBalance===!0,e=i=>t?0:F(i);return[{id:"acct_checking",name:"Checking",type:"checking",openingBalanceCents:e(4850),color:"#38bdf8"},{id:"acct_savings",name:"Savings",type:"savings",openingBalanceCents:e(14800),color:"#22d3ee"},{id:"acct_credit",name:"Credit Card",type:"credit_card",openingBalanceCents:e(-1250),color:"#f43f5e"},{id:"acct_investment",name:"Investment",type:"investment",openingBalanceCents:e(42500),color:"#10b981"}]}function Q(){return[{id:"rule_transport",keyword:"uber / lyft / metro / shell / transit / fuel",categoryId:"transport",accountId:"acct_credit",enabled:!0},{id:"rule_groceries",keyword:"woolworths / trader joe / trader joes / costco / coles / aldi / fresh market",categoryId:"groceries",accountId:"acct_credit",enabled:!0},{id:"rule_subs",keyword:"netflix / spotify / hulu / icloud / youtube / streaming / cloud",categoryId:"fun",accountId:"acct_credit",enabled:!0},{id:"rule_dining",keyword:"starbucks / coffee / ramen / bistro / cafe / restaurant",categoryId:"dining",accountId:"acct_credit",enabled:!0},{id:"rule_housing",keyword:"rent / electric / fiber / internet / water / utility",categoryId:"housing",accountId:"acct_checking",enabled:!0},{id:"rule_health",keyword:"gym / pharmacy / dental / fitness / clinic",categoryId:"health",accountId:"acct_credit",enabled:!0},{id:"rule_invest",keyword:"vti / vxus / vanguard / index / brokerage",categoryId:"investments",accountId:"acct_investment",enabled:!0}]}function Wt(r,t){if(r.length===0)return[];let e=r.find(a=>a.type==="checking")?.id??r[0].id,i=new Set(r.map(a=>a.id)),o=new Map;for(let a of r)o.set(a.id,{inflow:0,outflow:0,count:0});for(let a of t){let n=a.accountId&&i.has(a.accountId)?a.accountId:e,l=o.get(n);l&&(l.count++,a.type==="income"?l.inflow=m(l.inflow+a.amountCents):l.outflow=m(l.outflow+a.amountCents))}return r.map(a=>{let n=o.get(a.id)??{inflow:0,outflow:0,count:0},l=m(a.openingBalanceCents+n.inflow-n.outflow);return{account:a,balanceCents:l,inflowCents:n.inflow,outflowCents:n.outflow,transactionCount:n.count}})}function st(r,t,e){let i=r.trim().toLowerCase();if(!i)return null;let o=e?new Set(e.map(n=>n.id)):null,a=null;for(let n of t){if(!n.enabled||o&&!o.has(n.categoryId))continue;let l=n.keyword.split(/[/,|]/).map(s=>s.trim().toLowerCase()).filter(s=>s.length>0);for(let s of l)i.includes(s)&&(!a||s.length>a.matchedTerm.length)&&(a={rule:n,matchedTerm:s,categoryId:n.categoryId,accountId:n.accountId})}return a}function de(r){let t=r.charCodeAt(0)===65279?r.slice(1):r,e=!1,i=0,o=0;for(let a=0;a<t.length;a++){let n=t[a];if(n==='"'){if(e&&t[a+1]==='"'){a++;continue}e=!e;continue}if(!e){if(n===`
`||n==="\r")break;n===","?i++:n===";"&&o++}}return o>i&&i===0?";":","}function Nt(r,t){if(!r)return[];let e=r.charCodeAt(0)===65279?r.slice(1):r,i=t??de(e),o=[],a=[],n="",l=!1,s=!1,c=0;for(;c<e.length;){let p=e[c];if(l){if(p==='"'){if(c+1<e.length&&e[c+1]==='"'){n+='"',c+=2;continue}l=!1,c++;continue}n+=p,c++;continue}if(p==='"'&&n.length===0&&!s){l=!0,s=!0,c++;continue}if(p===i){a.push(s?n:n.trim()),n="",s=!1,c++;continue}if(p==="\r"){c+1<e.length&&e[c+1]===`
`?c+=2:c++,a.push(s?n:n.trim()),o.push(a),a=[],n="",s=!1;continue}if(p===`
`){a.push(s?n:n.trim()),o.push(a),a=[],n="",s=!1,c++;continue}n+=p,c++}return(n.length>0||a.length>0||s)&&(a.push(s?n:n.trim()),o.push(a)),o.filter(p=>p.some(u=>u.trim().length>0))}function nt(r,t){if(!t||!r)return r;let e=r[0];return e==="="||e==="@"||e==="	"||e==="\r"?`'${r}`:r}function ue(r){return/[",\r\n]/.test(r)?`"${r.replace(/"/g,'""')}"`:r}function pe(r){return r.map(t=>t.map(e=>ue(e)).join(",")).join(`\r
`)}function he(r){let t=r.trim();if(!t)return null;let e=t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:$|[\sT])/);if(e){let a=Number.parseInt(e[1],10),n=Number.parseInt(e[2],10),l=Number.parseInt(e[3],10);return n>=1&&n<=12&&l>=1&&l<=31?`${String(a).padStart(4,"0")}-${String(n).padStart(2,"0")}-${String(l).padStart(2,"0")}`:null}let i=t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:$|\s)/);if(i){let a=Number.parseInt(i[1],10),n=Number.parseInt(i[2],10),l=Number.parseInt(i[3],10);if(l<100&&(l+=l>=70?1900:2e3),a>12&&n<=12){let s=a;a=n,n=s}return a>=1&&a<=12&&n>=1&&n<=31?`${l}-${String(a).padStart(2,"0")}-${String(n).padStart(2,"0")}`:null}let o=Date.parse(t);if(!Number.isNaN(o)){let a=new Date(o),n=a.getUTCFullYear(),l=String(a.getUTCMonth()+1).padStart(2,"0"),s=String(a.getUTCDate()).padStart(2,"0");return`${n}-${l}-${s}`}return null}function Lt(r){let t=r.map(u=>u.trim().toLowerCase()),e=u=>{for(let h of u){let v=t.findIndex(M=>h.test(M));if(v!==-1)return v}return-1},i=e([/^date$/,/transaction\s*date/,/post.*date/,/booking.*date/,/date/]),o=e([/^description$/,/merchant/,/payee/,/memo/,/name/,/details/,/narrative/]),a=e([/^amount$/,/value/,/total/,/sum/]),n=e([/^debit$/,/withdrawal/,/outflow/,/charge/,/paid\s*out/]),l=e([/^credit$/,/deposit/,/inflow/,/paid\s*in/]),s=e([/^category$/,/envelope/,/group/]),c=e([/^type$/,/kind/,/direction/]),p=e([/^tags?$/,/labels?/]);return{dateCol:i!==-1?i:0,descriptionCol:o!==-1?o:Math.min(1,Math.max(0,r.length-1)),amountCol:a!==-1?a:n===-1?Math.min(2,Math.max(0,r.length-1)):-1,debitCol:n,creditCol:l,categoryCol:s,typeCol:c,tagsCol:p}}function _t(r,t,e,i){let o=i.hasHeader!==!1?1:0,a=[],n=[],l=0,s=new Map(e.map(p=>[p.name.trim().toLowerCase(),p.id])),c=new Set(e.map(p=>p.id));for(let p=o;p<r.length;p++){let u=r[p],h=t.dateCol>=0?u[t.dateCol]??"":"",v=he(h);if(!v){l++,n.push(`Row ${p+1}: unrecognized date "${h}"`);continue}let M=(t.descriptionCol>=0?u[t.descriptionCol]??"":"").replace(/\r?\n/g," ").trim()||"Imported Transaction",$=0;if(t.debitCol>=0||t.creditCol>=0){let x=t.debitCol>=0?u[t.debitCol]??"":"",T=t.creditCol>=0?u[t.creditCol]??"":"",w=Math.abs(j(x));$=Math.abs(j(T))-w}else t.amountCol>=0&&($=j(u[t.amountCol]??""));if($===0){l++;continue}let C=$>0?"income":"expense";if(t.typeCol>=0){let x=(u[t.typeCol]??"").trim().toLowerCase();x==="income"||x==="credit"||x==="inflow"?C="income":(x==="expense"||x==="debit"||x==="outflow")&&(C="expense")}let g=i.fallbackCategoryId,y=!1;if(t.categoryCol>=0){let x=(u[t.categoryCol]??"").trim(),T=x.toLowerCase();c.has(x)?(g=x,y=!0):s.has(T)&&(g=s.get(T),y=!0)}let I=i.defaultAccountId;if(!y&&C==="expense"&&i.rules&&i.rules.length>0){let x=st(M,i.rules,e);x&&(g=x.categoryId,x.accountId&&(I=x.accountId))}let A=t.tagsCol>=0?(u[t.tagsCol]??"").split(/[;|]/).map(x=>x.trim()).filter(Boolean):[];a.push({id:`tx_csv_${Date.now()}_${p}_${Math.random().toString(36).slice(2,7)}`,date:v,description:M,amountCents:Math.abs($),type:C,categoryId:C==="income"?"income":g,...I?{accountId:I}:{},tags:A})}return{transactions:a,skippedRows:l,errors:n}}function bt(r,t,e=[]){let i=new Map(t.map(s=>[s.id,s.name])),o=new Map(e.map(s=>[s.id,s.name])),n=[["Date","Description","Type","Amount","Category","Tags","Notes","Account"]],l=[...r].sort((s,c)=>c.date.localeCompare(s.date));for(let s of l){let c=s.type==="expense"?`-${H(s.amountCents)}`:H(s.amountCents);n.push([s.date,nt(s.description,!0),s.type,c,nt(s.type==="income"?"Income":i.get(s.categoryId)??s.categoryId,!0),nt(s.tags.join("; "),!0),nt(s.notes??"",!0),nt(s.accountId?o.get(s.accountId)??s.accountId:"Checking",!0)])}return pe(n)}function vt(r){let t="";for(let e=0;e<r.length;e++)t+=String.fromCharCode(r[e]);return btoa(t)}function ft(r){let t=atob(r),e=new Uint8Array(t.length);for(let i=0;i<t.length;i++)e[i]=t.charCodeAt(i);return e}async function jt(r,t,e){let i=new TextEncoder,o=await globalThis.crypto.subtle.importKey("raw",i.encode(r),"PBKDF2",!1,["deriveKey"]);return globalThis.crypto.subtle.deriveKey({name:"PBKDF2",salt:t,iterations:e,hash:"SHA-256"},o,{name:"AES-GCM",length:256},!1,["encrypt","decrypt"])}async function Ot(r,t){if(!t||t.length<4)throw new Error("Passphrase must be at least 4 characters.");let e=12e4,i=globalThis.crypto.getRandomValues(new Uint8Array(16)),o=globalThis.crypto.getRandomValues(new Uint8Array(12)),a=await jt(t,i,e),n=new TextEncoder().encode(JSON.stringify(r)),l=await globalThis.crypto.subtle.encrypt({name:"AES-GCM",iv:o},a,n),s={format:"ledgermatrix-encrypted-v1",salt:vt(i),iv:vt(o),ciphertext:vt(new Uint8Array(l)),iterations:e};return JSON.stringify(s,null,2)}function Ut(r){try{return JSON.parse(r)?.format==="ledgermatrix-encrypted-v1"}catch{return!1}}async function zt(r,t){let e=JSON.parse(r);if(e.format!=="ledgermatrix-encrypted-v1"||!e.salt||!e.iv||!e.ciphertext)throw new Error("Invalid encrypted LedgerMatrix backup file.");let i=ft(e.salt),o=ft(e.iv),a=ft(e.ciphertext),n=await jt(t,i,e.iterations??12e4),l;try{l=await globalThis.crypto.subtle.decrypt({name:"AES-GCM",iv:o},n,a)}catch{throw new Error("Incorrect passphrase or corrupted encrypted backup.")}let s=new TextDecoder().decode(l);return yt(s)}function yt(r){let t=JSON.parse(r);if(!t||typeof t!="object"||!t.settings||!Array.isArray(t.envelopes)||!Array.isArray(t.transactions))throw new Error("Invalid LedgerMatrix workspace JSON structure.");return{version:typeof t.version=="number"?Math.max(2,t.version):2,settings:{currency:t.settings.currency??"USD",theme:t.settings.theme??"dark",activeMonth:t.settings.activeMonth??new Date().toISOString().slice(0,7),extraDebtPaymentCents:Math.round(t.settings.extraDebtPaymentCents??0)},accounts:Array.isArray(t.accounts)&&t.accounts.length>0?t.accounts:Y({zeroBalance:!0}),rules:Array.isArray(t.rules)?t.rules:Q(),envelopes:t.envelopes,transactions:t.transactions,recurringTemplates:Array.isArray(t.recurringTemplates)?t.recurringTemplates:[],debts:Array.isArray(t.debts)?t.debts:[],goals:Array.isArray(t.goals)?t.goals:[],forecast:{liquidCashCents:0,investmentBalanceCents:0,savingsRatePct:20,annualReturnPct:7,investmentAllocationPct:70,targetRunwayMonths:6,horizonYears:20,inflationPct:2.5,safeWithdrawalRatePct:4,...t.forecast??{}}}}function Ht(r={}){let t=r.zeroBudget===!0,e=i=>t?0:F(i);return[{id:"housing",name:"Housing & Utilities",color:"#38bdf8",monthlyBudgetCents:e(2100),rollover:!1,essential:!0},{id:"groceries",name:"Groceries",color:"#34d399",monthlyBudgetCents:e(650),rollover:!0,essential:!0},{id:"transport",name:"Transport & Transit",color:"#a78bfa",monthlyBudgetCents:e(320),rollover:!0,essential:!0},{id:"investments",name:"Investments & Index",color:"#10b981",monthlyBudgetCents:e(1200),rollover:!1,essential:!1},{id:"emergency",name:"Emergency Fund",color:"#22d3ee",monthlyBudgetCents:e(500),rollover:!0,essential:!1},{id:"dining",name:"Dining & Coffee",color:"#fbbf24",monthlyBudgetCents:e(300),rollover:!1,essential:!1},{id:"fun",name:"Fun & Subscriptions",color:"#f472b6",monthlyBudgetCents:e(280),rollover:!0,essential:!1},{id:"health",name:"Health & Fitness",color:"#fb7185",monthlyBudgetCents:e(200),rollover:!0,essential:!0}]}function G(r=pt()){return{version:2,settings:{currency:"USD",theme:"dark",activeMonth:r,extraDebtPaymentCents:0},accounts:Y({zeroBalance:!0}),rules:Q(),envelopes:Ht({zeroBudget:!0}),transactions:[],recurringTemplates:[],debts:[],goals:[],forecast:{liquidCashCents:0,investmentBalanceCents:0,savingsRatePct:20,annualReturnPct:7,investmentAllocationPct:70,targetRunwayMonths:6,horizonYears:20,inflationPct:2.5,safeWithdrawalRatePct:4}}}function qt(r=pt()){let t=Ht(),e=Y({zeroBalance:!1}),i=Q(),o=Number.parseInt(r.split("-")[1]||"1",10)||1,a=[N(r,-5),N(r,-4),N(r,-3),N(r,-2),N(r,-1),r],n=[],l=1,s=(c,p,u,h,v,M,$,C)=>{n.push({id:`demo_tx_${l++}`,date:`${c}-${String(p).padStart(2,"0")}`,description:u,amountCents:F(h),type:v,categoryId:M,accountId:C,tags:$})};return a.forEach((c,p)=>{let u=p===a.length-1,h=p===2?950:p===5?450:0;s(c,1,"Bi-Weekly Payroll (Deposit 1)",3250,"income","income",["salary","recurring"],"acct_checking"),s(c,15,"Bi-Weekly Payroll (Deposit 2)",3250,"income","income",["salary","recurring"],"acct_checking"),h>0&&s(c,20,"Design Advisory Freelance",h,"income","income",["side-income"],"acct_checking"),s(c,1,"Apartment Rent",1850,"expense","housing",["rent","recurring"],"acct_checking"),s(c,8,"Electric & Fiber Internet",195+p%3*14,"expense","housing",["utilities"],"acct_checking"),s(c,4,"Trader Joe's Weekly Run",162.45+p*4,"expense","groceries",["food"],"acct_credit"),s(c,12,"Fresh Market Groceries",178.2-p*3,"expense","groceries",["food"],"acct_credit"),s(c,19,"Costco Bulk Pantry",194.8+p%2*28,"expense","groceries",["food","bulk"],"acct_credit"),u||s(c,26,"Local Produce & Bakery",88.5,"expense","groceries",["food"],"acct_credit"),s(c,5,"Metro Pass & Fuel",148+p%2*22,"expense","transport",["commute"],"acct_credit"),s(c,17,"Auto Insurance",124.5,"expense","transport",["insurance","recurring"],"acct_checking"),s(c,3,"VTI / VXUS Automated Index Buy",1200,"expense","investments",["investing","recurring"],"acct_investment"),s(c,4,"High-Yield Emergency Transfer",500,"expense","emergency",["savings"],"acct_savings"),s(c,6,"Ramen & Izakaya Night",74.5,"expense","dining",["social"],"acct_credit"),s(c,14,"Specialty Coffee & Lunches",92.3,"expense","dining",["coffee"],"acct_credit"),s(c,21,"Weekend Bistro Dinner",u?158.9:86.4,"expense","dining",["social"],"acct_credit"),s(c,9,"Netflix & Cloud Storage Bundle",54.99,"expense","fun",["subscriptions","recurring"],"acct_credit"),s(c,18,u?"Concert Tickets & Indie Games":"Books & Cinema",u?185:112,"expense","fun",["leisure"],"acct_credit"),s(c,10,"Climbing Gym Membership",89,"expense","health",["fitness","recurring"],"acct_credit"),p%2===1&&s(c,22,"Dental / Pharmacy Copay",64,"expense","health",["medical"],"acct_credit")}),{version:2,settings:{currency:"USD",theme:"dark",activeMonth:r,extraDebtPaymentCents:F(250)},accounts:e,rules:i,envelopes:t,transactions:n,recurringTemplates:[{id:"rec_salary_biweekly",name:"Bi-Weekly Payroll",amountCents:F(3250),type:"income",categoryId:"income",cadence:"biweekly",dayOfMonth:1,accountId:"acct_checking",isSubscription:!1,flaggedUnused:!1,tags:["salary"],active:!0,postedMonths:[r]},{id:"rec_rent",name:"Apartment Rent",amountCents:F(1850),type:"expense",categoryId:"housing",cadence:"monthly",dayOfMonth:1,accountId:"acct_checking",isSubscription:!1,flaggedUnused:!1,tags:["rent"],active:!0,postedMonths:[r]},{id:"rec_internet",name:"Fiber Gigabit Internet",amountCents:F(79),type:"expense",categoryId:"housing",cadence:"monthly",dayOfMonth:8,accountId:"acct_checking",isSubscription:!1,flaggedUnused:!1,tags:["utilities"],active:!0,postedMonths:[]},{id:"rec_netflix",name:"Netflix 4K + Streaming",amountCents:F(22.99),type:"expense",categoryId:"fun",cadence:"monthly",dayOfMonth:12,accountId:"acct_credit",isSubscription:!0,flaggedUnused:!0,tags:["subscriptions","streaming"],active:!0,postedMonths:[]},{id:"rec_cloud",name:"Cloud Backup & AI Tools",amountCents:F(29.99),type:"expense",categoryId:"fun",cadence:"monthly",dayOfMonth:14,accountId:"acct_credit",isSubscription:!0,flaggedUnused:!1,tags:["subscriptions","cloud"],active:!0,postedMonths:[]},{id:"rec_gym",name:"Climbing Gym Membership",amountCents:F(89),type:"expense",categoryId:"health",cadence:"monthly",dayOfMonth:18,accountId:"acct_credit",isSubscription:!0,flaggedUnused:!1,tags:["fitness","subscriptions"],active:!0,postedMonths:[]},{id:"rec_prime_annual",name:"Annual Prime & Domain Renewal",amountCents:F(179),type:"expense",categoryId:"fun",cadence:"annual",dayOfMonth:22,annualMonth:o,accountId:"acct_credit",isSubscription:!0,flaggedUnused:!0,tags:["subscriptions","annual"],active:!0,postedMonths:[]}],debts:[{id:"debt_card_1",name:"Sapphire Rewards Card",balanceCents:F(9800),apr:24.99,minPaymentCents:F(245)},{id:"debt_auto",name:"Used Hybrid Auto Loan",balanceCents:F(5400),apr:6.25,minPaymentCents:F(145)},{id:"debt_personal",name:"Credit Union Personal Loan",balanceCents:F(3200),apr:4.9,minPaymentCents:F(95)}],goals:[{id:"goal_ef",name:"6-Month Emergency Reserve",targetCents:F(2e4),currentCents:F(14800),monthlyContributionCents:F(500),color:"#22d3ee"},{id:"goal_japan",name:"Kyoto & Tokyo Autumn Trip",targetCents:F(4500),currentCents:F(2950),monthlyContributionCents:F(300),color:"#f472b6"},{id:"goal_home",name:"Home Down Payment Seed",targetCents:F(6e4),currentCents:F(26400),monthlyContributionCents:F(1200),color:"#10b981"}],forecast:{liquidCashCents:F(14800),investmentBalanceCents:F(42500),savingsRatePct:28,annualReturnPct:7.5,investmentAllocationPct:78,targetRunwayMonths:6,horizonYears:20,inflationPct:2.5,safeWithdrawalRatePct:4}}}var Yt="ledgermatrix:workspace:v1";function Gt(){try{let r=globalThis.localStorage?.getItem(Yt);if(!r)return G();let t=JSON.parse(r);if(!t||!t.settings||!Array.isArray(t.envelopes))return G();let e=G();return{version:Math.max(2,t.version??2),settings:{...e.settings,...t.settings},accounts:Array.isArray(t.accounts)&&t.accounts.length>0?t.accounts:e.accounts,rules:Array.isArray(t.rules)?t.rules:e.rules,envelopes:t.envelopes.length>0?t.envelopes:e.envelopes,transactions:Array.isArray(t.transactions)?t.transactions:[],recurringTemplates:Array.isArray(t.recurringTemplates)?t.recurringTemplates:[],debts:Array.isArray(t.debts)?t.debts:[],goals:Array.isArray(t.goals)?t.goals:[],forecast:{...e.forecast,...t.forecast??{}}}}catch{return G()}}function Jt(r){try{return globalThis.localStorage?.setItem(Yt,JSON.stringify(r)),!0}catch{return!1}}function D(r){return r.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function Ct(r,t,e=4){let i=Math.min(0,Number.isFinite(r)?r:0),o=Math.max(1e4,Number.isFinite(t)?t:1e4),n=Math.max(1e4,o-i)/100/e,l=Math.pow(10,Math.floor(Math.log10(Math.max(1,n)))),s=n/l,c=10;s<=1?c=1:s<=2?c=2:s<=2.5?c=2.5:s<=5&&(c=5);let p=Math.max(2500,Math.round(c*l*100)),u=i<0?Math.floor(i/p)*p:0,h=Math.max(u+p*e,Math.ceil(o/p)*p),v=[],M=Math.round((h-u)/p),$=M>6?2:1;for(let C=0;C<=M;C+=$)v.push(u+C*p);return v[v.length-1]!==h&&v.push(h),{min:u,max:h,ticks:v}}function Vt(r,t){let e=r.some(y=>y.incomeCents>0||y.expenseCents>0);if(r.length===0||!e)return'<div class="chart-empty">Add income or expenses to visualize your 6-month cash-flow trend.</div>';let i=620,o=252,a={top:22,right:20,bottom:38,left:60},n=i-a.left-a.right,l=o-a.top-a.bottom,s=Math.max(1e4,...r.map(y=>Math.max(y.incomeCents,y.expenseCents,Math.abs(y.netCents)))),c=Ct(0,s,4),p=c.max-c.min||1,u=y=>a.top+l-(Math.max(c.min,y)-c.min)/p*l,h=[];for(let y of c.ticks){let I=u(y);h.push(`<line x1="${a.left}" y1="${I.toFixed(1)}" x2="${i-a.right}" y2="${I.toFixed(1)}" class="${y===0?"svg-axis-base":"svg-grid"}" />`,`<text x="${a.left-8}" y="${(I+4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${D(V(y,t))}</text>`)}let v=n/r.length,M=Math.min(24,Math.max(10,v*.28)),$=[],C=[],g=[];return r.forEach((y,I)=>{let A=a.left+v*I+v/2,x=u(y.incomeCents),T=Math.max(y.incomeCents>0?2:0,a.top+l-x),w=u(y.expenseCents),B=Math.max(y.expenseCents>0?2:0,a.top+l-w),O=u(Math.max(0,y.netCents)),L=`${y.label} \xB7 Income: ${f(y.incomeCents,t)} \xB7 Expense: ${f(y.expenseCents,t)} \xB7 Net: ${f(y.netCents,t,{signed:!0})}`;$.push(`<g class="chart-bar-group" data-tooltip="${D(L)}">`,`<rect x="${(A-M-2.5).toFixed(1)}" y="${x.toFixed(1)}" width="${M.toFixed(1)}" height="${T.toFixed(1)}" rx="4" class="bar-income"><title>${D(L)}</title></rect>`,`<rect x="${(A+2.5).toFixed(1)}" y="${w.toFixed(1)}" width="${M.toFixed(1)}" height="${B.toFixed(1)}" rx="4" class="bar-expense"><title>${D(L)}</title></rect>`,`<text x="${A.toFixed(1)}" y="${o-12}" text-anchor="middle" class="svg-axis-label">${D(y.label)}</text>`,"</g>"),C.push(`${A.toFixed(1)},${O.toFixed(1)}`),g.push(`<circle cx="${A.toFixed(1)}" cy="${O.toFixed(1)}" r="4.2" class="net-dot" data-tooltip="${D(L)}"><title>${D(L)}</title></circle>`)}),`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${i} ${o}" class="svg-chart" role="img" aria-label="Monthly Cash Flow Chart">
        ${h.join("")}
        ${$.join("")}
        <polyline points="${C.join(" ")}" fill="none" class="net-line" />
        ${g.join("")}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Income</span>
        <span><i class="dot" style="background:var(--accent-rose)"></i>Expenses</span>
        <span><i class="dot" style="background:var(--accent-cyan)"></i>Net Savings</span>
      </div>
    </div>
  `}function Kt(r,t,e=""){if(r.length===0)return'<div class="chart-empty">No expenses recorded for this month yet.</div>';let i=r.reduce((h,v)=>h+v.spentCents,0),o=210,a=o/2,n=o/2,l=74,s=2*Math.PI*l,c=0,p=r.map(h=>{let M=(i>0?h.spentCents/i:0)*s,$=e===h.categoryId,C=`${h.name}: ${f(h.spentCents,t)} (${h.sharePct.toFixed(1)}%) \u2014 Click to filter`,g=`<circle
      cx="${a}" cy="${n}" r="${l}"
      fill="none"
      stroke="${D(h.color)}"
      stroke-width="${$?28:24}"
      stroke-dasharray="${M.toFixed(2)} ${(s-M).toFixed(2)}"
      stroke-dashoffset="${(-c).toFixed(2)}"
      transform="rotate(-90 ${a} ${n})"
      class="donut-slice ${$?"is-selected":""}"
      data-filter-category="${D(h.categoryId)}"
      data-tooltip="${D(C)}"
    ><title>${D(C)}</title></circle>`;return c+=M,g}),u=r.map(h=>`
        <button type="button" class="donut-legend-row ${e===h.categoryId?"is-selected":""}" data-filter-category="${D(h.categoryId)}">
          <span class="legend-left">
            <i class="dot" style="background:${D(h.color)}"></i>
            <span class="legend-name">${D(h.name)}</span>
          </span>
          <span class="legend-right tabular">
            <strong>${D(f(h.spentCents,t))}</strong>
            <small>${h.sharePct.toFixed(1)}%</small>
          </span>
        </button>
      `).join("");return`
    <div class="donut-layout">
      <div class="donut-svg-box">
        <svg viewBox="0 0 ${o} ${o}" class="svg-donut" role="img" aria-label="Spending Breakdown Donut Chart">
          <circle cx="${a}" cy="${n}" r="${l}" fill="none" class="donut-track" stroke-width="24" />
          ${p.join("")}
          <text x="${a}" y="${n-6}" text-anchor="middle" class="donut-center-label">Total Spent</text>
          <text x="${a}" y="${n+16}" text-anchor="middle" class="donut-center-value tabular">${D(i>=1e6?V(i,t):f(i,t))}</text>
        </svg>
      </div>
      <div class="donut-legend">${u}</div>
    </div>
  `}function Qt(r,t){let e=Math.max(r.snowball.schedule.length-1,r.avalanche.schedule.length-1);if(e<=0)return'<div class="chart-empty">Add a debt account to simulate Snowball vs Avalanche payoff trajectories.</div>';let i=660,o=272,a={top:28,right:28,bottom:42,left:64},n=i-a.left-a.right,l=o-a.top-a.bottom,s=Math.max(1e4,r.snowball.initialDebtCents,r.avalanche.initialDebtCents),c=Ct(0,s,4),p=c.max-c.min||1,u=k=>a.left+k/e*n,h=k=>a.top+l-(Math.max(0,k)-c.min)/p*l,v=[];for(let k of c.ticks){let _=h(k);v.push(`<line x1="${a.left}" y1="${_.toFixed(1)}" x2="${i-a.right}" y2="${_.toFixed(1)}" class="${k===0?"svg-axis-base":"svg-grid"}" />`,`<text x="${a.left-8}" y="${(_+4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${D(V(k,t))}</text>`)}let M=(k,_)=>_<k.length?k[_].totalRemainingCents:0,$=[],C=[],g=0,y=0;for(let k=0;k<=e;k++){let _=M(r.snowball.schedule,k),S=M(r.avalanche.schedule,k);$.push(`${u(k).toFixed(1)},${h(_).toFixed(1)}`),C.unshift(`${u(k).toFixed(1)},${h(S).toFixed(1)}`);let P=_-S;P>g&&(g=P,y=k)}let I=g>0?`<polygon points="${[...$,...C].join(" ")}" class="debt-gap-fill" />`:"",A=r.snowball.schedule.map(k=>`${u(k.monthIndex).toFixed(1)},${h(k.totalRemainingCents).toFixed(1)}`),x=r.avalanche.schedule.map(k=>`${u(k.monthIndex).toFixed(1)},${h(k.totalRemainingCents).toFixed(1)}`),T=Math.max(1,Math.ceil(e/7)),w=[];for(let k=0;k<=e;k++){let _=k===0||k===r.avalanche.monthsToPayoff||k===r.snowball.monthsToPayoff||k===y;if(k%T!==0&&!_)continue;let S=M(r.snowball.schedule,k),P=M(r.avalanche.schedule,k),b=S-P,E=`Month ${k} \xB7 Avalanche: ${f(P,t)} \xB7 Snowball: ${f(S,t)}${b>0?` \xB7 Avalanche ahead by ${f(b,t)}`:""}`;k<r.snowball.schedule.length&&w.push(`<circle cx="${u(k).toFixed(1)}" cy="${h(S).toFixed(1)}" r="4.2" class="debt-snowball-dot" data-tooltip="${D(E)}"><title>${D(E)}</title></circle>`),k<r.avalanche.schedule.length&&w.push(`<circle cx="${u(k).toFixed(1)}" cy="${h(P).toFixed(1)}" r="3.8" class="debt-avalanche-dot" data-tooltip="${D(E)}"><title>${D(E)}</title></circle>`)}let B="";if(r.interestSavedWithAvalancheCents>0&&y>0){let k=u(y),_=h(M(r.snowball.schedule,y)),S=h(M(r.avalanche.schedule,y)),P=u(r.avalanche.monthsToPayoff),b=u(r.snowball.monthsToPayoff),E=h(0);if(B+=`
      <line x1="${k.toFixed(1)}" y1="${_.toFixed(1)}" x2="${k.toFixed(1)}" y2="${S.toFixed(1)}" class="debt-gap-guide" />
    `,r.monthsSavedWithAvalanche>0){let U=Math.max(a.left+68,Math.min(i-a.right-68,P));B+=`
        <line x1="${P.toFixed(1)}" y1="${(E-26).toFixed(1)}" x2="${P.toFixed(1)}" y2="${E.toFixed(1)}" class="debt-payoff-stem" />
        <rect x="${(U-64).toFixed(1)}" y="${(E-46).toFixed(1)}" width="128" height="20" rx="6" class="debt-callout-pill" />
        <text x="${U.toFixed(1)}" y="${(E-32.5).toFixed(1)}" text-anchor="middle" class="debt-callout-text">Avalanche done Mo ${r.avalanche.monthsToPayoff}</text>
      `,b-P>10&&(B+=`
          <circle cx="${b.toFixed(1)}" cy="${E.toFixed(1)}" r="5" class="debt-snowball-dot" />
        `)}}let O=[],L=Math.max(1,Math.ceil(e/6));for(let k=0;k<=e;k+=L)O.push(`<text x="${u(k).toFixed(1)}" y="${o-12}" text-anchor="middle" class="svg-axis-label">Mo ${k}</text>`);return e%L!==0&&e-Math.floor(e/L)*L>=L*.5&&O.push(`<text x="${u(e).toFixed(1)}" y="${o-12}" text-anchor="middle" class="svg-axis-label">Mo ${e}</text>`),`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${i} ${o}" class="svg-chart" role="img" aria-label="Debt Snowball vs Avalanche Comparison">
        ${v.join("")}
        ${I}
        <polyline points="${A.join(" ")}" fill="none" class="debt-snowball-line" />
        <polyline points="${x.join(" ")}" fill="none" class="debt-avalanche-line" />
        ${B}
        ${w.join("")}
        ${O.join("")}
      </svg>
      <div class="chart-legend">
        <span><i class="legend-swatch swatch-avalanche"></i>Avalanche (Highest APR First \u2014 Solid Emerald)</span>
        <span><i class="legend-swatch swatch-snowball"></i>Snowball (Smallest Balance First \u2014 Dashed Amber)</span>
      </div>
    </div>
  `}function Xt(r,t){let e=r.yearlyPoints;if(e.length<2)return'<div class="chart-empty">Configure income or balances to simulate your 1-30 year FIRE trajectory.</div>';if(!(e.flatMap(b=>[b.realNetWorthCents,b.nominalNetWorthCents,b.fiTargetCents>0?b.fiTargetCents:0]).some(b=>b!==0)||r.monthlySavingsCents>0))return'<div class="chart-empty">Add income, cash, or investment balances (or load the sample budget) to project your FIRE &amp; Coast-FIRE net-worth trajectory.</div>';let a=720,n=296,l={top:32,right:28,bottom:38,left:68},s=a-l.left-l.right,c=n-l.top-l.bottom,p=Math.min(0,...e.map(b=>Math.min(b.realNetWorthCents,b.nominalNetWorthCents))),u=Math.max(1e7,...e.map(b=>Math.max(b.realNetWorthCents,b.nominalNetWorthCents))),h=r.fiTargetCents>0&&r.fiTargetCents<=u*2.5?r.fiTargetCents:0,v=Math.max(u,h),M=Ct(p,v,4),$=M.max-M.min||1,C=Math.max(1,r.horizonYears),g=b=>l.left+Math.max(0,Math.min(C,b))/C*s,y=b=>l.top+c-(Math.max(M.min,Math.min(M.max,b))-M.min)/$*c,I=[];for(let b of M.ticks){let E=y(b);I.push(`<line x1="${l.left}" y1="${E.toFixed(1)}" x2="${a-l.right}" y2="${E.toFixed(1)}" class="${b===0?"svg-axis-base":"svg-grid"}" />`,`<text x="${l.left-8}" y="${(E+4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${D(V(b,t))}</text>`)}let A=e.map(b=>`${g(b.yearIndex).toFixed(1)},${y(b.realNetWorthCents).toFixed(1)}`),x=e.map(b=>`${g(b.yearIndex).toFixed(1)},${y(b.nominalNetWorthCents).toFixed(1)}`),T=y(0).toFixed(1),w=`M ${g(0).toFixed(1)},${T} L ${A.join(" L ")} L ${g(C).toFixed(1)},${T} Z`,B="";if(r.fiTargetCents>0&&r.fiTargetCents<=M.max){let b=y(r.fiTargetCents),E=`FI Target ${V(r.fiTargetCents,t)}`,U=Math.max(106,E.length*6.5+18);B=`
      <line x1="${l.left}" y1="${b.toFixed(1)}" x2="${a-l.right}" y2="${b.toFixed(1)}" class="fire-target-line" />
      <rect x="${(a-l.right-U).toFixed(1)}" y="${(b-22).toFixed(1)}" width="${U.toFixed(1)}" height="18" rx="6" class="fire-target-pill" />
      <text x="${(a-l.right-U/2).toFixed(1)}" y="${(b-9.5).toFixed(1)}" text-anchor="middle" class="fire-target-text">${D(E)}</text>
    `}let O=[],L=[];for(let b of r.milestones){if(!b.reached||b.monthIndex===null||b.monthIndex>C*12)continue;let E=b.monthIndex/12,U=g(E),dt=y(b.targetCents),X=b.id==="ms_fi",J=dt-15;L.some(wt=>Math.abs(wt.x-U)<58&&Math.abs(wt.y-J)<20)&&(J=dt+22),J=Math.max(l.top+8,Math.min(l.top+c-6,J)),L.push({x:U,y:J});let xt=`${b.label} reached in ${b.date?R(b.date,!0):`Yr ${E.toFixed(1)}`} (Year ${E.toFixed(1)} \xB7 ${f(b.targetCents,t)} real)`,$t=X?`FI (${b.date?R(b.date,!0):""})`:b.label,ot=Math.max(46,$t.length*6.4+12),Mt=Math.max(l.left+ot/2,Math.min(a-l.right-ot/2,U));O.push(`
      <g class="fire-milestone" data-tooltip="${D(xt)}">
        <circle cx="${U.toFixed(1)}" cy="${dt.toFixed(1)}" r="${X?6:4.8}" class="${X?"fire-ms-dot-fi":"fire-ms-dot"}"><title>${D(xt)}</title></circle>
        <rect x="${(Mt-ot/2).toFixed(1)}" y="${(J-11).toFixed(1)}" width="${ot.toFixed(1)}" height="16" rx="5" class="${X?"fire-ms-pill-fi":"fire-ms-pill"}" />
        <text x="${Mt.toFixed(1)}" y="${(J+.5).toFixed(1)}" text-anchor="middle" class="${X?"fire-ms-text-fi":"fire-ms-text"}">${D($t)}</text>
      </g>
    `)}let k=C>15?2:1,_=e.filter(b=>b.yearIndex%k===0||b.yearIndex===C).map(b=>{let E=`${b.label} (${R(b.month,!0)}) \xB7 Real NW: ${f(b.realNetWorthCents,t)} \xB7 Nominal NW: ${f(b.nominalNetWorthCents,t)}`;return`<circle cx="${g(b.yearIndex).toFixed(1)}" cy="${y(b.realNetWorthCents).toFixed(1)}" r="3.4" class="forecast-dot" data-tooltip="${D(E)}"><title>${D(E)}</title></circle>`}).join(""),S=Math.max(1,Math.ceil(C/6)),P=[];for(let b=0;b<=C;b+=S)P.push(`<text x="${g(b).toFixed(1)}" y="${n-10}" text-anchor="middle" class="svg-axis-label">${b===0?"Now":`Yr ${b}`}</text>`);return C%S!==0&&C-Math.floor(C/S)*S>=S*.5&&P.push(`<text x="${g(C).toFixed(1)}" y="${n-10}" text-anchor="middle" class="svg-axis-label">Yr ${C}</text>`),`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${a} ${n}" class="svg-chart" role="img" aria-label="FIRE and Net Worth Trajectory">
        <defs>
          <linearGradient id="fireNwGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-emerald)" stop-opacity="0.34" />
            <stop offset="100%" stop-color="var(--accent-emerald)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${I.join("")}
        ${B}
        <path d="${w}" fill="url(#fireNwGrad)" />
        <polyline points="${x.join(" ")}" fill="none" class="fire-nominal-line" />
        <polyline points="${A.join(" ")}" fill="none" class="forecast-nw-line" />
        ${_}
        ${O.join("")}
        ${P.join("")}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Real Net Worth (Inflation-Adjusted)</span>
        <span><i class="dot" style="background:var(--accent-cyan)"></i>Nominal Net Worth</span>
        <span><i class="legend-swatch swatch-fire"></i>FI Target (${r.safeWithdrawalRatePct.toFixed(1)}% SWR)</span>
      </div>
    </div>
  `}var Zt=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function d(r){return r.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function lt(r,t,e="text/plain;charset=utf-8"){let i=new Blob([t],{type:e}),o=URL.createObjectURL(i),a=document.createElement("a");a.href=o,a.download=r,document.body.appendChild(a),a.click(),a.remove(),URL.revokeObjectURL(o)}var me=3400,ct=class{root;tooltipEl;toastEl;state;activeTab="overview";filters={search:"",category:"",account:"",type:"all",monthScope:"active",tag:""};csvWizard=null;txModal={open:!1,editingId:null,manualCategorySelected:!1,autoMatchedHint:null};cmdPalette={open:!1,query:"",selectedIndex:0};toast=null;toastTimer=null;toastSeq=0;constructor(t){this.root=t,this.state=Gt(),this.ensureV2Defaults(),this.applyTheme(),this.tooltipEl=document.createElement("div"),this.tooltipEl.className="floating-tooltip",document.body.appendChild(this.tooltipEl),this.toastEl=document.createElement("div"),this.toastEl.className="toast-container",this.toastEl.setAttribute("role","status"),this.toastEl.setAttribute("aria-live","polite"),document.body.appendChild(this.toastEl),this.bindGlobalEvents(),this.render()}ensureV2Defaults(){(!this.state.accounts||this.state.accounts.length===0)&&(this.state.accounts=Y({zeroBalance:!0})),this.state.rules||(this.state.rules=Q()),typeof this.state.forecast.horizonYears!="number"&&(this.state.forecast.horizonYears=20),typeof this.state.forecast.inflationPct!="number"&&(this.state.forecast.inflationPct=2.5),typeof this.state.forecast.safeWithdrawalRatePct!="number"&&(this.state.forecast.safeWithdrawalRatePct=4)}getAccounts(){return this.state.accounts&&this.state.accounts.length>0?this.state.accounts:Y({zeroBalance:!0})}getRules(){return this.state.rules??[]}applyTheme(){document.documentElement.dataset.theme=this.state.settings.theme}persist(){Jt(this.state)}cloneState(){return JSON.parse(JSON.stringify(this.state))}clearToastTimer(){this.toastTimer!==null&&(window.clearTimeout(this.toastTimer),this.toastTimer=null)}dismissToast(){this.clearToastTimer(),this.toast=null,this.renderToast()}showToast(t,e="ok",i){this.clearToastTimer();let o=++this.toastSeq;this.toast={id:o,message:t,tone:e,undoSnapshot:i},this.render(),this.renderToast(),this.toastTimer=window.setTimeout(()=>{this.toast?.id===o&&(this.toast=null,this.toastTimer=null,this.renderToast())},me)}openTxModal(t=null,e="expense"){this.cmdPalette.open=!1,this.txModal={open:!0,editingId:t,defaultType:e,manualCategorySelected:t!==null,autoMatchedHint:null},this.render(),window.setTimeout(()=>{this.root.querySelector("#modal-tx-desc")?.focus()},0)}closeTxModal(){this.txModal.open&&(this.txModal={open:!1,editingId:null,manualCategorySelected:!1,autoMatchedHint:null},this.render())}openCommandPalette(){this.txModal.open=!1,this.cmdPalette={open:!0,query:"",selectedIndex:0},this.render(),window.setTimeout(()=>{this.root.querySelector("#cmd-palette-input")?.focus()},0)}closeCommandPalette(){this.cmdPalette.open&&(this.cmdPalette={open:!1,query:"",selectedIndex:0},this.render())}getCommands(){let t=this.state.settings.activeMonth,e=rt(this.state.recurringTemplates,t),i=[{id:"cmd-add-tx",title:"Add Transaction",subtitle:"Open quick-add modal with smart keyword auto-categorization",shortcut:"N",keywords:"add new transaction expense income spend log",run:()=>this.openTxModal(null,"expense")},{id:"cmd-log-recurring",title:"Log Recurring Bill / Subscription",subtitle:"Jump to Bills & Radar to add a monthly, biweekly, or annual bill",keywords:"recurring bill subscription netflix rent gym radar log",run:()=>{this.activeTab="recurring",this.closeCommandPalette(),window.setTimeout(()=>{this.root.querySelector("#recurring-name-input")?.focus()},0)}},{id:"cmd-post-due-bills",title:`Post Due Bills to Ledger (${e} pending)`,subtitle:`1-click post all active bills due in ${R(t,!0)}`,keywords:"post due bills recurring ledger pay",run:()=>{this.closeCommandPalette(),this.postDueBills()}},{id:"cmd-load-sample",title:"Load Sample Budget (6-Month v2.0 Dataset)",subtitle:"Populate accounts, subscriptions, debts, and FIRE trajectory",keywords:"load sample demo budget example data",run:()=>{this.closeCommandPalette(),this.loadSampleWorkspace()}},{id:"cmd-export-encrypted",title:"Export Encrypted Backup (AES-256-GCM)",subtitle:"Open Import & Backup and focus encryption passphrase",keywords:"export encrypted backup security password json",run:()=>{this.activeTab="data",this.closeCommandPalette(),window.setTimeout(()=>{this.root.querySelector("#backup-passphrase")?.focus()},0)}},{id:"cmd-export-csv",title:"Export Transactions CSV",subtitle:"Download all ledger transactions with accounts & categories",keywords:"export csv download spreadsheet",run:()=>{this.closeCommandPalette();let o=bt(this.state.transactions,this.state.envelopes,this.getAccounts());lt(`ledgermatrix-transactions-${this.state.settings.activeMonth}.csv`,o,"text/csv;charset=utf-8"),this.showToast("Exported transactions CSV.")}},{id:"cmd-toggle-theme",title:`Switch to ${this.state.settings.theme==="dark"?"Light":"Dark"} Mode`,subtitle:"Toggle crisp dark / light color-scheme theme",keywords:"theme dark light mode appearance",run:()=>{this.state.settings.theme=this.state.settings.theme==="dark"?"light":"dark",this.applyTheme(),this.persist(),this.closeCommandPalette()}},{id:"cmd-tab-fire",title:"Open FIRE & Net-Worth Simulator",subtitle:"Simulate 1-30 year Coast-FIRE, inflation, SWR & milestones",keywords:"fire forecast net worth retirement coast swr inflation",run:()=>{this.activeTab="forecast",this.closeCommandPalette()}},{id:"cmd-tab-debt",title:"Open Debt Snowball vs Avalanche Simulator",subtitle:"Compare payoff dates and interest savings",keywords:"debt snowball avalanche loan credit card payoff",run:()=>{this.activeTab="debt",this.closeCommandPalette()}},{id:"cmd-tab-budget",title:"Open Zero-Based Budget Envelopes",subtitle:"Allocate monthly income and configure rollovers",keywords:"budget envelope rollover allocation assign",run:()=>{this.activeTab="budget",this.closeCommandPalette()}},{id:"cmd-reset-blank",title:"Reset to Blank $0.00 Workspace",subtitle:"Start fresh with undoable toast safety net",keywords:"reset blank empty clear wipe",run:()=>{this.closeCommandPalette();let o=this.cloneState(),a=this.state.settings.theme,n=this.state.settings.currency;this.state=G(this.state.settings.activeMonth),this.state.settings.theme=a,this.state.settings.currency=n,this.persist(),this.showToast("Workspace reset to blank slate.","ok",o)}}];for(let o of ut)i.push({id:`cmd-cur-${o.code}`,title:`Switch Currency to ${o.label}`,subtitle:this.state.settings.currency===o.code?"Currently active currency":`Display all amounts in ${o.code}`,keywords:`currency switch ${o.code.toLowerCase()} ${o.symbol} money`,run:()=>{this.state.settings.currency=o.code,this.persist(),this.closeCommandPalette(),this.showToast(`Switched display currency to ${o.label}.`)}});return i}getFilteredCommands(){let t=this.cmdPalette.query.trim().toLowerCase(),e=this.getCommands();return t?e.filter(i=>i.title.toLowerCase().includes(t)||i.subtitle.toLowerCase().includes(t)||i.keywords.includes(t)):e}postDueBills(){let t=Dt(this.state.recurringTemplates,this.state.settings.activeMonth);if(t.createdTransactions.length===0){this.showToast("All due recurring bills are already posted for this month.");return}this.state.transactions=[...t.createdTransactions,...this.state.transactions],this.state.recurringTemplates=t.updatedTemplates,this.persist(),this.showToast(`Posted ${t.createdTransactions.length} due recurring transaction(s) to ledger.`)}loadSampleWorkspace(){let t=this.state.settings.theme,e=this.state.settings.currency;this.state=qt(this.state.settings.activeMonth),this.state.settings.theme=t,this.state.settings.currency=e,this.persist(),this.showToast("Loaded 6-month v2.0 sample budget (accounts, subscriptions & FIRE data).")}bindGlobalEvents(){window.addEventListener("keydown",t=>{if((t.ctrlKey||t.metaKey)&&t.key.toLowerCase()==="k"){t.preventDefault(),this.cmdPalette.open?this.closeCommandPalette():this.openCommandPalette();return}if(this.cmdPalette.open){let o=this.getFilteredCommands();if(t.key==="Escape"){t.preventDefault(),this.closeCommandPalette();return}if(t.key==="ArrowDown"){t.preventDefault(),o.length>0&&(this.cmdPalette.selectedIndex=(this.cmdPalette.selectedIndex+1)%o.length,this.renderWithFocusPreservation("cmd-palette-search",null));return}if(t.key==="ArrowUp"){t.preventDefault(),o.length>0&&(this.cmdPalette.selectedIndex=(this.cmdPalette.selectedIndex-1+o.length)%o.length,this.renderWithFocusPreservation("cmd-palette-search",null));return}if(t.key==="Enter"){let a=o[this.cmdPalette.selectedIndex];a&&(t.preventDefault(),a.run());return}return}if(t.key==="Escape"&&this.txModal.open){t.preventDefault(),this.closeTxModal();return}let e=(document.activeElement?.tagName||"").toLowerCase();e==="input"||e==="textarea"||e==="select"||document.activeElement?.isContentEditable||t.ctrlKey||t.metaKey||t.altKey||(t.key==="n"||t.key==="N"?(t.preventDefault(),this.openTxModal(null)):t.key==="/"&&(t.preventDefault(),this.activeTab="transactions",this.render(),this.root.querySelector('[data-bind="filter-search"]')?.focus()))}),this.root.addEventListener("mousemove",t=>{let i=t.target?.closest("[data-tooltip]");i?.dataset.tooltip?(this.tooltipEl.textContent=i.dataset.tooltip,this.tooltipEl.style.left=`${Math.min(window.innerWidth-330,t.clientX)}px`,this.tooltipEl.style.top=`${Math.max(48,t.clientY)}px`,this.tooltipEl.classList.add("is-visible")):this.tooltipEl.classList.remove("is-visible")}),this.root.addEventListener("mouseleave",()=>{this.tooltipEl.classList.remove("is-visible")}),this.toastEl.addEventListener("click",t=>{let i=t.target?.closest("[data-action]");i&&this.handleAction(i.dataset.action,i)}),this.root.addEventListener("click",t=>{let e=t.target;if(!e)return;if(e.classList.contains("modal-backdrop")){this.cmdPalette.open&&this.closeCommandPalette(),this.txModal.open&&this.closeTxModal();return}let i=e.closest("[data-cmd-id]");if(i){let s=i.dataset.cmdId,c=this.getCommands().find(p=>p.id===s);c&&c.run();return}let o=e.closest("[data-tab]");if(o){this.activeTab=o.dataset.tab,this.render();return}let a=e.closest("[data-filter-category]");if(a){let s=a.dataset.filterCategory||"";this.filters.category=this.filters.category===s?"":s,this.activeTab="transactions",this.render();return}let n=e.closest("[data-filter-account]");if(n){let s=n.dataset.filterAccount||"";this.filters.account=this.filters.account===s?"":s,this.activeTab="transactions",this.render();return}let l=e.closest("[data-action]");l&&this.handleAction(l.dataset.action,l)}),this.root.addEventListener("submit",t=>{let e=t.target;e?.dataset.form&&(t.preventDefault(),this.handleFormSubmit(e.dataset.form,e))}),this.root.addEventListener("input",t=>{let e=t.target;if(!e?.dataset.bind)return;new Set(["cmd-palette-search","modal-tx-desc","filter-search","filter-tag","extra-debt-slider","forecast-savings-rate","forecast-return-rate","forecast-invest-alloc","forecast-horizon-years","forecast-inflation","forecast-swr"]).has(e.dataset.bind)&&this.handleInputChange(e.dataset.bind,e,!0)}),this.root.addEventListener("change",t=>{let e=t.target;if(e){if(e.dataset.bind){this.handleInputChange(e.dataset.bind,e,!1);return}e.dataset.file==="csv"&&e instanceof HTMLInputElement&&e.files?.[0]&&this.handleCsvFileUpload(e.files[0]),e.dataset.file==="backup"&&e instanceof HTMLInputElement&&e.files?.[0]&&this.handleBackupFileUpload(e.files[0])}})}renderWithFocusPreservation(t,e){if(this.render(),!t)return;let i=this.root.querySelector(`[data-bind="${t}"]`);i&&(i.focus(),typeof e=="number"&&i.type!=="range"&&i.setSelectionRange(e,e))}async handleAction(t,e){let i=e.dataset.id||"";switch(t){case"open-cmd-palette":this.openCommandPalette();break;case"close-cmd-palette":this.closeCommandPalette();break;case"toggle-theme":this.state.settings.theme=this.state.settings.theme==="dark"?"light":"dark",this.applyTheme(),this.persist(),this.render();break;case"undo-toast":this.toast?.undoSnapshot&&(this.state=this.toast.undoSnapshot,this.ensureV2Defaults(),this.applyTheme(),this.persist(),this.showToast("Restored previous state."));break;case"dismiss-toast":this.dismissToast();break;case"open-tx-modal":this.openTxModal(null,"expense");break;case"open-tx-modal-income":this.openTxModal(null,"income");break;case"edit-tx":this.openTxModal(i);break;case"close-tx-modal":this.closeTxModal();break;case"prev-month":this.state.settings.activeMonth=N(this.state.settings.activeMonth,-1),this.persist(),this.render();break;case"next-month":this.state.settings.activeMonth=N(this.state.settings.activeMonth,1),this.persist(),this.render();break;case"load-demo":this.loadSampleWorkspace();break;case"reset-blank":{let o=this.cloneState(),a=this.state.settings.theme,n=this.state.settings.currency;this.state=G(this.state.settings.activeMonth),this.state.settings.theme=a,this.state.settings.currency=n,this.persist(),this.showToast("Workspace reset to blank slate.","ok",o);break}case"delete-tx":{let o=this.state.transactions.find(n=>n.id===i);if(!o)return;let a=this.cloneState();this.state.transactions=this.state.transactions.filter(n=>n.id!==i),this.persist(),this.showToast(`Deleted "${o.description}".`,"ok",a);break}case"delete-envelope":{let o=this.state.envelopes.find(n=>n.id===i);if(!o)return;let a=this.cloneState();this.state.envelopes=this.state.envelopes.filter(n=>n.id!==i),this.persist(),this.showToast(`Removed envelope "${o.name}".`,"ok",a);break}case"toggle-rollover":this.state.envelopes=this.state.envelopes.map(o=>o.id===i?{...o,rollover:!o.rollover}:o),this.persist(),this.render();break;case"post-recurring":this.postDueBills();break;case"toggle-recurring-unused":this.state.recurringTemplates=this.state.recurringTemplates.map(o=>o.id===i?{...o,flaggedUnused:!o.flaggedUnused}:o),this.persist(),this.render();break;case"toggle-recurring-active":this.state.recurringTemplates=this.state.recurringTemplates.map(o=>o.id===i?{...o,active:!o.active}:o),this.persist(),this.render();break;case"delete-recurring":{let o=this.state.recurringTemplates.find(n=>n.id===i);if(!o)return;let a=this.cloneState();this.state.recurringTemplates=this.state.recurringTemplates.filter(n=>n.id!==i),this.persist(),this.showToast(`Removed recurring bill "${o.name}".`,"ok",a);break}case"toggle-rule":this.state.rules=this.getRules().map(o=>o.id===i?{...o,enabled:!o.enabled}:o),this.persist(),this.render();break;case"delete-rule":{let o=this.getRules().find(n=>n.id===i);if(!o)return;let a=this.cloneState();this.state.rules=this.getRules().filter(n=>n.id!==i),this.persist(),this.showToast(`Removed rule "${o.keyword}".`,"ok",a);break}case"set-swr":{let o=Number.parseFloat(e.dataset.value||"4");Number.isFinite(o)&&(this.state.forecast.safeWithdrawalRatePct=o,this.persist(),this.render());break}case"delete-debt":{let o=this.state.debts.find(n=>n.id===i);if(!o)return;let a=this.cloneState();this.state.debts=this.state.debts.filter(n=>n.id!==i),this.persist(),this.showToast(`Removed debt "${o.name}".`,"ok",a);break}case"delete-goal":{let o=this.state.goals.find(n=>n.id===i);if(!o)return;let a=this.cloneState();this.state.goals=this.state.goals.filter(n=>n.id!==i),this.persist(),this.showToast(`Removed goal "${o.name}".`,"ok",a);break}case"clear-filters":this.filters={search:"",category:"",account:"",type:"all",monthScope:"active",tag:""},this.render();break;case"export-csv":{let o=bt(this.state.transactions,this.state.envelopes,this.getAccounts());lt(`ledgermatrix-transactions-${this.state.settings.activeMonth}.csv`,o,"text/csv;charset=utf-8"),this.showToast("Exported transactions CSV.");break}case"export-json":{let o=JSON.stringify(this.state,null,2);lt(`ledgermatrix-backup-${this.state.settings.activeMonth}.json`,o,"application/json"),this.showToast("Exported plain JSON workspace backup.");break}case"export-encrypted":{let o=this.root.querySelector("#backup-passphrase"),a=o?.value.trim()||"";if(a.length<4){this.showToast("Enter a passphrase (at least 4 characters) to encrypt.","err");return}try{let n=await Ot(this.state,a);lt(`ledgermatrix-encrypted-${this.state.settings.activeMonth}.json`,n,"application/json"),o&&(o.value=""),this.showToast("Exported AES-256-GCM encrypted workspace backup.")}catch(n){this.showToast(n.message,"err")}break}case"confirm-csv-import":{if(!this.csvWizard)return;let o=this.state.envelopes[0]?.id||"groceries",a=_t(this.csvWizard.rows,this.csvWizard.mapping,this.state.envelopes,{hasHeader:this.csvWizard.hasHeader,fallbackCategoryId:o,rules:this.getRules(),defaultAccountId:z});this.state.transactions=[...a.transactions,...this.state.transactions],this.csvWizard=null,this.persist(),this.showToast(`Imported ${a.transactions.length} transactions with smart rules (${a.skippedRows} skipped).`);break}case"cancel-csv-import":this.csvWizard=null,this.render();break}}handleInputChange(t,e,i){let o=e.value,a=e instanceof HTMLInputElement&&e.type!=="range"?e.selectionStart:null;switch(t){case"cmd-palette-search":this.cmdPalette.query=o,this.cmdPalette.selectedIndex=0,this.renderWithFocusPreservation(i?t:void 0,a);return;case"modal-tx-desc":{if(this.txModal.manualCategorySelected)return;let n=st(o,this.getRules(),this.state.envelopes),l=this.root.querySelector("#modal-rule-hint"),s=this.root.querySelector("#modal-tx-category"),c=this.root.querySelector("#modal-tx-account");if(n){let p=this.state.envelopes.find(u=>u.id===n.categoryId)?.name||n.categoryId;s&&(s.value=n.categoryId),c&&n.accountId&&(c.value=n.accountId),l&&(l.textContent=`Auto-rule matched "${n.matchedTerm}" \u2192 ${p}`,l.classList.add("is-visible"))}else l&&(l.textContent="",l.classList.remove("is-visible"));return}case"modal-tx-category":this.txModal.manualCategorySelected=!0;return;case"currency-select":this.state.settings.currency=o,this.persist(),this.render();return;case"filter-search":this.filters.search=o,this.renderWithFocusPreservation(i?t:void 0,a);return;case"filter-category":this.filters.category=o,this.render();return;case"filter-account":this.filters.account=o,this.render();return;case"filter-type":this.filters.type=o,this.render();return;case"filter-scope":this.filters.monthScope=o,this.render();return;case"filter-tag":this.filters.tag=o,this.renderWithFocusPreservation(i?t:void 0,a);return;case"envelope-budget":{let n=e.dataset.id;if(!n)return;let l=Math.max(0,j(o)),s=this.state.settings.activeMonth;this.state.envelopes=this.state.envelopes.map(c=>c.id!==n?c:{...c,monthlyBudgetCents:l,monthlyOverrides:{...c.monthlyOverrides??{},[s]:l}}),this.persist(),this.render();return}case"extra-debt-slider":this.state.settings.extraDebtPaymentCents=Math.max(0,Math.round(Number(o)*100)),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-savings-rate":this.state.forecast.savingsRatePct=Number(o),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-return-rate":this.state.forecast.annualReturnPct=Number(o),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-invest-alloc":this.state.forecast.investmentAllocationPct=Number(o),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-horizon-years":this.state.forecast.horizonYears=Math.max(1,Math.min(30,Number(o)||20)),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-inflation":this.state.forecast.inflationPct=Math.max(0,Math.min(10,Number(o)||0)),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-swr":this.state.forecast.safeWithdrawalRatePct=Math.max(2.5,Math.min(6,Number(o)||4)),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-cash":this.state.forecast.liquidCashCents=Math.max(0,j(o)),this.persist(),this.render();return;case"forecast-invest":this.state.forecast.investmentBalanceCents=Math.max(0,j(o)),this.persist(),this.render();return;case"forecast-runway-target":this.state.forecast.targetRunwayMonths=Math.max(1,Number(o)||6),this.persist(),this.render();return;case"csv-map-date":case"csv-map-desc":case"csv-map-amount":case"csv-map-debit":case"csv-map-credit":case"csv-map-category":case"csv-map-type":if(this.csvWizard){let n=Number(o);t==="csv-map-date"&&(this.csvWizard.mapping.dateCol=n),t==="csv-map-desc"&&(this.csvWizard.mapping.descriptionCol=n),t==="csv-map-amount"&&(this.csvWizard.mapping.amountCol=n),t==="csv-map-debit"&&(this.csvWizard.mapping.debitCol=n),t==="csv-map-credit"&&(this.csvWizard.mapping.creditCol=n),t==="csv-map-category"&&(this.csvWizard.mapping.categoryCol=n),t==="csv-map-type"&&(this.csvWizard.mapping.typeCol=n),this.render()}return}}async handleFormSubmit(t,e){let i=new FormData(e),o=a=>String(i.get(a)||"").trim();if(t==="add-tx"||t==="modal-tx"){let a=Math.abs(j(o("amount")));if(a<=0){this.showToast("Amount must be greater than zero.","err");return}let n=o("type")==="income"?"income":"expense",l=o("editingId"),s=o("description")||"Untitled Transaction",c=o("categoryId")||this.state.envelopes[0]?.id||"groceries",p=o("accountId")||z;if(!l&&n==="expense"&&!this.txModal.manualCategorySelected){let h=st(s,this.getRules(),this.state.envelopes);h&&(c=h.categoryId,h.accountId&&!o("accountId")&&(p=h.accountId))}let u={id:l||`tx_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,date:o("date")||`${this.state.settings.activeMonth}-15`,description:s,amountCents:a,type:n,categoryId:n==="income"?"income":c,accountId:p,tags:o("tags").split(",").map(h=>h.trim()).filter(Boolean),notes:o("notes")||void 0};l?this.state.transactions=this.state.transactions.map(h=>h.id===l?u:h):this.state.transactions=[u,...this.state.transactions],this.txModal={open:!1,editingId:null,manualCategorySelected:!1,autoMatchedHint:null},this.persist(),e.reset(),this.showToast(l?"Transaction updated.":"Transaction added.");return}if(t==="add-rule"){let a=o("keyword"),n=o("categoryId");if(!a||!n)return;let l={id:`rule_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,keyword:a,categoryId:n,accountId:o("accountId")||void 0,enabled:!0};this.state.rules=[l,...this.getRules()],this.persist(),e.reset(),this.showToast(`Added smart rule "${a}".`);return}if(t==="add-envelope"){let a=o("name");if(!a)return;let n={id:`env_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,name:a,color:o("color")||"#10b981",monthlyBudgetCents:Math.max(0,j(o("budget"))),rollover:i.get("rollover")==="on",essential:i.get("essential")==="on"};this.state.envelopes=[...this.state.envelopes,n],this.persist(),e.reset(),this.showToast(`Created envelope "${a}".`);return}if(t==="add-recurring"){let a=o("name"),n=Math.abs(j(o("amount")));if(!a||n<=0)return;let l=o("type")==="income"?"income":"expense",s=o("cadence"),c=K(s),p=Math.max(1,Math.min(12,Number(o("annualMonth"))||1)),u=i.get("isSubscription")==="on",h={id:`rec_${Date.now()}`,name:a,amountCents:n,type:l,categoryId:l==="income"?"income":o("categoryId")||this.state.envelopes[0]?.id||"housing",cadence:c,dayOfMonth:Math.max(1,Math.min(28,Number(o("day"))||1)),annualMonth:c==="annual"?p:void 0,accountId:o("accountId")||z,isSubscription:l==="expense"&&u,flaggedUnused:!1,tags:u?["subscriptions"]:[],active:!0,postedMonths:[]};this.state.recurringTemplates=[...this.state.recurringTemplates,h],this.persist(),e.reset(),this.showToast(`Added ${c} recurring bill "${a}".`);return}if(t==="add-debt"){let a=o("name"),n=Math.abs(j(o("balance"))),l=Math.abs(j(o("minPayment"))),s=Math.max(0,Number.parseFloat(o("apr"))||0);if(!a||n<=0)return;let c={id:`debt_${Date.now()}`,name:a,balanceCents:n,apr:s,minPaymentCents:l};this.state.debts=[...this.state.debts,c],this.persist(),e.reset(),this.showToast(`Added debt account "${a}".`);return}if(t==="add-goal"){let a=o("name"),n=Math.abs(j(o("target")));if(!a||n<=0)return;let l={id:`goal_${Date.now()}`,name:a,targetCents:n,currentCents:Math.max(0,j(o("current"))),monthlyContributionCents:Math.max(0,j(o("monthly"))),color:o("color")||"#22d3ee"};this.state.goals=[...this.state.goals,l],this.persist(),e.reset(),this.showToast(`Added savings goal "${a}".`)}}async handleCsvFileUpload(t){let e=await t.text(),i=Nt(e);if(i.length===0){this.showToast("CSV file appears empty.","err");return}let o=Lt(i[0]||[]);this.csvWizard={rows:i,hasHeader:!0,mapping:o,fileName:t.name},this.render()}async handleBackupFileUpload(t){let e=await t.text();try{let i;if(Ut(e)){let a=this.root.querySelector("#restore-passphrase")?.value.trim()||"";if(!a){this.showToast("This backup is encrypted. Enter its passphrase first, then re-select the file.","err");return}i=await zt(e,a)}else i=yt(e);this.state=i,this.ensureV2Defaults(),this.applyTheme(),this.persist(),this.showToast("Workspace restored from backup.")}catch(i){this.showToast(i.message,"err")}}render(){let t=this.state.settings.currency,e=this.state.settings.theme,i=this.state.settings.activeMonth,o=kt(i,this.state.envelopes,this.state.transactions),a=rt(this.state.recurringTemplates,i),n=[{id:"overview",label:"Overview"},{id:"budget",label:"Budget Envelopes"},{id:"transactions",label:`Transactions (${this.state.transactions.length})`},{id:"recurring",label:"Bills & Radar",badge:a>0?String(a):void 0},{id:"debt",label:"Debt Simulator"},{id:"forecast",label:"FIRE & Forecast"},{id:"data",label:"Import & Backup"}],l="";this.activeTab==="overview"?l=this.renderOverviewTab(o):this.activeTab==="budget"?l=this.renderBudgetTab(o):this.activeTab==="transactions"?l=this.renderTransactionsTab():this.activeTab==="recurring"?l=this.renderRecurringTab():this.activeTab==="debt"?l=this.renderDebtTab():this.activeTab==="forecast"?l=this.renderForecastTab(o):this.activeTab==="data"&&(l=this.renderDataTab()),this.root.innerHTML=`
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand">
            <div class="brand-mark">LM</div>
            <div>
              <div class="brand-title">LedgerMatrix <span class="version-pill">v2.0</span></div>
              <span class="brand-sub">100% Local-First Personal Finance Command Center</span>
            </div>
          </div>
          <div class="topbar-controls">
            <div class="month-switcher">
              <button type="button" class="btn btn-ghost btn-icon" data-action="prev-month" title="Previous Month" aria-label="Previous Month">&larr;</button>
              <span class="month-label tabular">${d(R(i,!0))}</span>
              <button type="button" class="btn btn-ghost btn-icon" data-action="next-month" title="Next Month" aria-label="Next Month">&rarr;</button>
            </div>
            <select class="compact-select" data-bind="currency-select" aria-label="Currency">
              ${ut.map(s=>`<option value="${s.code}" ${s.code===t?"selected":""}>${d(s.label)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm cmd-trigger-btn" data-action="open-cmd-palette" title="Command Palette (Ctrl+K)">
              Actions <kbd>Ctrl+K</kbd>
            </button>
            <button type="button" class="btn btn-sm" data-action="toggle-theme" title="Toggle Dark/Light Theme">
              ${e==="dark"?"&#9728; Light":"&#9790; Dark"}
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-tx-modal" title="Quick-add transaction (Shortcut: N)">
              + Transaction <kbd>N</kbd>
            </button>
          </div>
        </div>
        <nav class="nav-tabs" aria-label="Primary Navigation">
          ${n.map(s=>`<button type="button" class="nav-tab ${this.activeTab===s.id?"is-active":""}" data-tab="${s.id}">
                  <span>${d(s.label)}</span>
                  ${s.badge?`<span class="nav-pill-badge">${d(s.badge)}</span>`:""}
                </button>`).join("")}
        </nav>
      </header>

      <main class="main-container">
        ${l}
      </main>

      ${this.txModal.open?this.renderTxModal():""}
      ${this.cmdPalette.open?this.renderCommandPalette():""}

      <footer class="footer">
        LedgerMatrix v2.0 &bull; Press <kbd>Ctrl+K</kbd> for Quick Actions, <kbd>N</kbd> to add a transaction, <kbd>/</kbd> to search &bull; 100% Private Local Storage (${d(t)})
      </footer>
    `}renderToast(){if(!this.toast){this.toastEl.innerHTML="";return}this.toastEl.innerHTML=`
      <div class="toast ${this.toast.tone==="err"?"is-error":""}">
        <span class="toast-message">${d(this.toast.message)}</span>
        <div class="toast-actions">
          ${this.toast.undoSnapshot?'<button type="button" class="btn btn-primary btn-sm" data-action="undo-toast">Undo</button>':""}
          <button type="button" class="toast-close" data-action="dismiss-toast" aria-label="Dismiss notification">&times;</button>
        </div>
      </div>
    `}renderCommandPalette(){let t=this.getFilteredCommands(),e=Math.min(this.cmdPalette.selectedIndex,Math.max(0,t.length-1));return`
      <div class="modal-backdrop cmd-backdrop" role="dialog" aria-modal="true" aria-label="Command Palette">
        <div class="cmd-panel">
          <div class="cmd-search-row">
            <span class="cmd-search-icon" aria-hidden="true">&#8984;</span>
            <input
              id="cmd-palette-input"
              class="cmd-search-input"
              data-bind="cmd-palette-search"
              value="${d(this.cmdPalette.query)}"
              placeholder="Type a command... (Add Transaction, Recurring Bill, Switch Currency, Backup)"
              autocomplete="off"
            />
            <kbd>Esc</kbd>
          </div>
          <div class="cmd-list" role="listbox">
            ${t.length===0?`<div class="cmd-empty">No matching actions for "${d(this.cmdPalette.query)}".</div>`:t.map((i,o)=>`
                        <button
                          type="button"
                          class="cmd-item ${o===e?"is-selected":""}"
                          data-cmd-id="${d(i.id)}"
                          role="option"
                          aria-selected="${o===e?"true":"false"}"
                        >
                          <div class="cmd-item-copy">
                            <strong>${d(i.title)}</strong>
                            <span>${d(i.subtitle)}</span>
                          </div>
                          ${i.shortcut?`<kbd>${d(i.shortcut)}</kbd>`:'<span class="cmd-enter">&#8629;</span>'}
                        </button>
                      `).join("")}
          </div>
          <div class="cmd-footer">
            <span><kbd>&uarr;</kbd> <kbd>&darr;</kbd> Navigate</span>
            <span><kbd>Enter</kbd> Run</span>
            <span><kbd>Esc</kbd> Close</span>
          </div>
        </div>
      </div>
    `}renderTxModal(){let t=this.txModal.editingId&&this.state.transactions.find(n=>n.id===this.txModal.editingId)||null,e=t?.date||`${this.state.settings.activeMonth}-15`,i=t?.type??this.txModal.defaultType??"expense",o=this.getAccounts(),a=t?.accountId||o[0]?.id||z;return`
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="${t?"Edit Transaction":"Quick-Add Transaction"}">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 class="card-title">${t?"Edit Transaction":"Quick-Add Transaction"}</h2>
              <p class="card-subtitle">Smart keyword rules auto-select categories as you type &bull; Esc to close</p>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-tx-modal">&times;</button>
          </div>
          <form data-form="modal-tx">
            <input type="hidden" name="editingId" value="${d(t?.id||"")}" />
            <div class="form-grid">
              <div class="field field-full">
                <label for="modal-tx-desc">Description / Merchant</label>
                <input
                  id="modal-tx-desc"
                  name="description"
                  data-bind="modal-tx-desc"
                  value="${d(t?.description||"")}"
                  placeholder="Uber airport ride, Woolworths, Trader Joe's, Rent..."
                  required
                />
                <div id="modal-rule-hint" class="rule-hint"></div>
              </div>
              <div class="field">
                <label>Amount</label>
                <input name="amount" value="${t?d(H(t.amountCents)):""}" placeholder="45.50" required />
              </div>
              <div class="field">
                <label>Type</label>
                <select name="type">
                  <option value="expense" ${i!=="income"?"selected":""}>Expense</option>
                  <option value="income" ${i==="income"?"selected":""}>Income</option>
                </select>
              </div>
              <div class="field">
                <label>Date</label>
                <input name="date" type="date" value="${d(e)}" required />
              </div>
              <div class="field">
                <label>Account</label>
                <select id="modal-tx-account" name="accountId">
                  ${o.map(n=>`<option value="${d(n.id)}" ${a===n.id?"selected":""}>${d(n.name)}</option>`).join("")}
                </select>
              </div>
              <div class="field field-full">
                <label>Envelope Category</label>
                <select id="modal-tx-category" name="categoryId" data-bind="modal-tx-category">
                  ${this.state.envelopes.map(n=>`<option value="${d(n.id)}" ${t?.categoryId===n.id?"selected":""}>${d(n.name)}</option>`).join("")}
                </select>
              </div>
              <div class="field field-full">
                <label>Tags (comma-separated)</label>
                <input name="tags" value="${d(t?.tags.join(", ")||"")}" placeholder="groceries, recurring, work" />
              </div>
              <div class="field field-full">
                <label>Notes (optional)</label>
                <input name="notes" value="${d(t?.notes||"")}" placeholder="Optional memo..." />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn" data-action="close-tx-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">${t?"Save Changes":"Add Transaction"}</button>
            </div>
          </form>
        </div>
      </div>
    `}renderOverviewTab(t){let e=this.state.settings.currency,i=this.state.settings.activeMonth,o=this.state.transactions.length===0,a=this.getAccounts(),n=Wt(a,this.state.transactions),l=St(this.state.transactions,i,6),s=It(i,this.state.envelopes,this.state.transactions),c=gt(this.state.recurringTemplates,i,this.state.forecast.annualReturnPct),p=W(this.state.debts.map(w=>w.balanceCents)),u=this.state.forecast.liquidCashCents+this.state.forecast.investmentBalanceCents,h=u-p,v=mt(this.state.forecast.liquidCashCents,t.essentialSpendCents,this.state.forecast.targetRunwayMonths),M=v.monthlyEssentialExpensesCents>0,$=t.incomeCents>0||t.totalBudgetedCents>0||t.totalExpenseCents>0,C=t.readyToAssignCents<0?"text-rose":t.readyToAssignCents===0?$?"text-emerald":"":"text-cyan",g=t.netCashFlowCents<0?"text-rose":t.netCashFlowCents>0?"text-emerald":"",y=M?`${v.runwayMonths.toFixed(1)} mo`:"\u2014",I=M?v.status==="strong"?"text-emerald":v.status==="building"?"text-amber":"text-rose":"text-muted",A=t.envelopeSummaries.filter(w=>w.status==="overspent"),x=t.envelopeSummaries.some(w=>w.budgetedCents>0||w.spentCents>0||w.rolloverCents!==0);return`
      ${o?`
        <section class="onboarding-hero">
          <div class="onboarding-copy">
            <span class="onboarding-eyebrow">v2.0 &bull; 100% Private &bull; Runs Entirely in Your Browser</span>
            <h1>Welcome to LedgerMatrix</h1>
            <p>
              Starts completely clean at <strong>${d(f(0,e))}</strong> \u2014 zero cloud accounts, zero bank logins.
              Load the 6-month v2.0 sample budget to explore multi-account rollups, Subscription Radar, and the 30-year FIRE simulator, or press <kbd>Ctrl+K</kbd> anytime.
            </p>
          </div>
          <div class="onboarding-actions">
            <button type="button" class="btn btn-primary btn-lg" data-action="load-demo">Load Sample Budget</button>
            <button type="button" class="btn btn-lg" data-action="open-tx-modal-income">+ Add First Income</button>
            <button type="button" class="btn btn-lg" data-tab="data">Import Bank CSV</button>
          </div>
        </section>
      `:""}
      <section class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Ready to Assign</div>
          <div class="kpi-value tabular ${C}">${d(f(t.readyToAssignCents,e))}</div>
          <div class="kpi-meta">${$?`Income ${d(f(t.incomeCents,e))} &minus; Assigned ${d(f(t.totalBudgetedCents,e))}`:"Add income or set envelope budgets"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Monthly Net Cash Flow</div>
          <div class="kpi-value tabular ${g}">${d(t.netCashFlowCents===0?f(0,e):f(t.netCashFlowCents,e,{signed:!0}))}</div>
          <div class="kpi-meta">${t.incomeCents>0||t.totalExpenseCents>0?`Savings rate: ${t.savingsRatePct.toFixed(1)}% &bull; Spent ${d(f(t.totalExpenseCents,e))}`:"No transactions recorded this month"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Estimated Net Worth</div>
          <div class="kpi-value tabular ${h>0?"text-emerald":h<0?"text-rose":""}">${d(f(h,e))}</div>
          <div class="kpi-meta">${u>0||p>0?`Assets ${d(f(u,e))} &minus; Debt ${d(f(p,e))}`:"Set cash, investments & debts to track"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Emergency Runway</div>
          <div class="kpi-value tabular ${I}">${d(y)}</div>
          <div class="kpi-meta">${M?`Target: ${v.targetRunwayMonths} mo &bull; Essentials ${d(f(v.monthlyEssentialExpensesCents,e))}/mo`:`No data yet &bull; Target: ${v.targetRunwayMonths} mo`}</div>
        </div>
      </section>

      <section class="account-strip" aria-label="Account Balances">
        ${n.map(w=>`
              <button type="button" class="account-chip-card" data-filter-account="${d(w.account.id)}" title="Click to filter transactions for ${d(w.account.name)}">
                <div class="account-chip-top">
                  <span class="account-chip-name"><i class="dot" style="background:${d(w.account.color)}"></i>${d(w.account.name)}</span>
                  <span class="account-chip-type">${d(Bt[w.account.type])}</span>
                </div>
                <div class="account-chip-bal tabular ${w.balanceCents<0?"text-rose":w.balanceCents>0?"text-emerald":""}">
                  ${d(f(w.balanceCents,e))}
                </div>
                <div class="account-chip-meta">${w.transactionCount} transaction${w.transactionCount===1?"":"s"}</div>
              </button>
            `).join("")}
      </section>

      ${c.dueUnpostedCount>0?`
            <section class="radar-alert-banner">
              <div class="radar-alert-copy">
                <span class="badge badge-warning">Bills Radar</span>
                <strong>${c.dueUnpostedCount} recurring bill${c.dueUnpostedCount===1?"":"s"} due in ${d(R(i,!0))} (${d(f(c.dueUnpostedTotalCents,e))})</strong>
                <span class="text-muted">Annual recurring burn: ${d(f(c.totalAnnualBurnCents,e))}/yr</span>
              </div>
              <div class="radar-alert-actions">
                <button type="button" class="btn btn-primary btn-sm" data-action="post-recurring">Post Due Bills to Ledger</button>
                <button type="button" class="btn btn-sm" data-tab="recurring">Open Bills &amp; Radar</button>
              </div>
            </section>
          `:""}

      <section class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">6-Month Cash Flow</h2>
              <p class="card-subtitle">Income vs Expenses &amp; Net Savings trajectory</p>
            </div>
          </div>
          ${Vt(l,e)}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Spending Breakdown</h2>
              <p class="card-subtitle">Click any slice or category to filter transactions</p>
            </div>
          </div>
          ${Kt(s,e,this.filters.category)}
        </div>
      </section>

      <section class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Envelope Health Snapshot</h2>
              <p class="card-subtitle">${x?A.length>0?`${A.length} overspent alert(s)`:"All envelopes within target":"No monthly envelope budgets assigned yet"}</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="budget">Manage Envelopes</button>
          </div>
          ${x?`
                <div class="envelope-list">
                  ${t.envelopeSummaries.slice(0,5).map(w=>`
                      <div class="snapshot-envelope-row">
                        <div class="snapshot-envelope-head">
                          <span class="snapshot-envelope-label"><i class="dot" style="background:${d(w.envelope.color)}"></i>${d(w.envelope.name)}</span>
                          <span class="tabular snapshot-envelope-nums">
                            <strong>${d(f(w.spentCents,e))}</strong>
                            <span class="text-muted">/ ${d(f(w.budgetedCents+w.rolloverCents,e))}</span>
                          </span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill ${w.status}" style="width:${Math.min(100,w.utilizationPct)}%"></div>
                        </div>
                      </div>
                    `).join("")}
                </div>
              `:'<div class="chart-empty">Set your monthly envelope targets in <strong>Budget Envelopes</strong> or load the sample budget.</div>'}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Recent Transactions</h2>
              <p class="card-subtitle">Latest activity in ${d(R(i,!0))}</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="transactions">View All</button>
          </div>
          ${this.renderMiniTransactionsTable(i)}
        </div>
      </section>
    `}renderMiniTransactionsTable(t){let e=this.state.settings.currency,i=new Map(this.state.envelopes.map(n=>[n.id,n])),o=new Map(this.getAccounts().map(n=>[n.id,n])),a=this.state.transactions.filter(n=>q(n.date)===t).sort((n,l)=>l.date.localeCompare(n.date)).slice(0,6);return a.length===0?`<div class="chart-empty">No transactions in ${d(R(t,!0))}.</div>`:`
      <div class="table-wrap">
        <table class="data-table">
          <tbody>
            ${a.map(n=>{let l=i.get(n.categoryId),s=o.get(n.accountId||z);return`
                  <tr>
                    <td class="tabular text-muted" style="white-space:nowrap">${d(n.date)}</td>
                    <td>
                      <div style="font-weight:600">${d(n.description)}</div>
                      <small class="text-muted">${d(n.type==="income"?"Income":l?.name||n.categoryId)} &bull; ${d(s?.name||"Checking")}</small>
                    </td>
                    <td class="tabular" style="text-align:right;font-weight:700">
                      <span class="${n.type==="income"?"text-emerald":""}">
                        ${n.type==="income"?"+":"-"}${d(f(n.amountCents,e))}
                      </span>
                    </td>
                  </tr>
                `}).join("")}
          </tbody>
        </table>
      </div>
    `}renderBudgetTab(t){let e=this.state.settings.currency,i=rt(this.state.recurringTemplates,this.state.settings.activeMonth),o=t.readyToAssignCents<0?"is-overspent":t.readyToAssignCents===0?"is-balanced":"is-ready";return`
      <div class="card" style="margin-bottom:20px;">
        <div class="budget-hero-header">
          <div>
            <h2 class="card-title">Zero-Based Monthly Allocation</h2>
            <p class="card-subtitle">Give every dollar of income a job until Ready to Assign reaches zero.</p>
          </div>
          <div class="budget-hero-actions">
            ${i>0?`<button type="button" class="btn btn-primary" data-action="post-recurring">Post ${i} Due Bill${i===1?"":"s"}</button>`:this.state.recurringTemplates.length>0?'<span class="badge badge-healthy">All Recurring Posted</span>':'<button type="button" class="btn btn-sm" data-tab="recurring">Set Up Bills &amp; Radar</button>'}
          </div>
        </div>

        <div class="budget-summary-strip">
          <div class="budget-metric">
            <small>Monthly Income</small>
            <strong class="tabular">${d(f(t.incomeCents,e))}</strong>
          </div>
          <div class="budget-metric">
            <small>Total Assigned</small>
            <strong class="tabular">${d(f(t.totalBudgetedCents,e))}</strong>
          </div>
          <div class="budget-metric">
            <small>Total Spent</small>
            <strong class="tabular">${d(f(t.totalExpenseCents,e))}</strong>
          </div>
          <div class="budget-metric budget-metric-rta ${o}">
            <small>Ready to Assign</small>
            <strong class="tabular">${d(f(t.readyToAssignCents,e))}</strong>
          </div>
        </div>

        <div class="envelope-list">
          ${t.envelopeSummaries.map(a=>{let n=a.budgetedCents+a.rolloverCents,l=n===0&&a.spentCents===0?"Unassigned":a.status==="overspent"?"Overspent":a.status==="warning"?"Near Limit":"On Track",s=n===0&&a.spentCents===0?"badge-neutral":`badge-${a.status}`;return`
                <div class="envelope-card">
                  <div class="envelope-row-top">
                    <div class="envelope-name">
                      <i class="dot" style="background:${d(a.envelope.color)}"></i>
                      <span>${d(a.envelope.name)}</span>
                      <span class="badge ${s}">${l}</span>
                      ${a.envelope.essential?'<span class="badge badge-neutral">Essential</span>':""}
                    </div>
                    <div class="envelope-controls">
                      <label class="inline-budget-label">
                        <span>Budget</span>
                        <input
                          type="text"
                          class="inline-budget-input tabular"
                          data-bind="envelope-budget"
                          data-id="${d(a.envelope.id)}"
                          value="${d(H(a.budgetedCents))}"
                          aria-label="Monthly budget for ${d(a.envelope.name)}"
                        />
                      </label>
                      <button type="button" class="btn btn-sm ${a.envelope.rollover?"is-toggle-on":""}" data-action="toggle-rollover" data-id="${d(a.envelope.id)}">
                        Rollover: ${a.envelope.rollover?"ON":"OFF"}
                      </button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-envelope" data-id="${d(a.envelope.id)}">Remove</button>
                    </div>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${a.status}" style="width:${Math.min(100,a.utilizationPct)}%"></div>
                  </div>
                  <div class="envelope-meta tabular">
                    <span>Spent: <strong>${d(f(a.spentCents,e))}</strong></span>
                    <span>Rollover: <strong>${d(f(a.rolloverCents,e,{signed:!0}))}</strong></span>
                    <span>Pool: <strong>${d(f(n,e))}</strong></span>
                    <span class="${a.availableCents<0?"text-rose":a.availableCents>0?"text-emerald":"text-muted"}">
                      Available: <strong>${d(f(a.availableCents,e))}</strong>
                    </span>
                    <span class="envelope-util">${a.utilizationPct.toFixed(0)}% used</span>
                  </div>
                </div>
              `}).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Add Category Envelope</h2>
            <p class="card-subtitle">Create a custom spending or savings category with optional rollover.</p>
          </div>
        </div>
        <form data-form="add-envelope" class="form-grid">
          <div class="field field-full">
            <label>Envelope Name</label>
            <input name="name" placeholder="e.g. Travel Fund, Pet Care, or Home Maintenance" required />
          </div>
          <div class="field">
            <label>Monthly Budget</label>
            <input name="budget" placeholder="350.00" required />
          </div>
          <div class="field">
            <label>Accent Color</label>
            <input name="color" type="color" value="#10b981" style="height:38px;padding:3px;" />
          </div>
          <div class="field" style="justify-content:center;">
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="rollover" checked /> Enable Rollover</label>
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="essential" /> Essential Living Cost</label>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Add Envelope</button>
          </div>
        </form>
      </div>
    `}renderTransactionsTab(){let t=this.state.settings.currency,e=this.state.settings.activeMonth,i=this.getAccounts(),o=this.getRules(),a=new Map(this.state.envelopes.map(s=>[s.id,s])),n=new Map(i.map(s=>[s.id,s])),l=this.state.transactions.filter(s=>{if(this.filters.monthScope==="active"&&q(s.date)!==e||this.filters.type!=="all"&&s.type!==this.filters.type||this.filters.category&&s.categoryId!==this.filters.category||this.filters.account&&(s.accountId||z)!==this.filters.account||this.filters.tag&&!s.tags.some(c=>c.toLowerCase().includes(this.filters.tag.toLowerCase())))return!1;if(this.filters.search){let c=this.filters.search.toLowerCase(),p=a.get(s.categoryId)?.name.toLowerCase()||"",u=n.get(s.accountId||z)?.name.toLowerCase()||"";if(!(s.description.toLowerCase().includes(c)||p.includes(c)||u.includes(c)||s.tags.some(v=>v.toLowerCase().includes(c))))return!1}return!0}).sort((s,c)=>c.date.localeCompare(s.date));return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Multi-Account Transaction Ledger</h2>
            <p class="card-subtitle">Showing ${l.length} matching transaction(s) across Checking, Savings, Credit Card &amp; Investment</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" data-action="open-tx-modal">+ Quick Add <kbd>N</kbd></button>
            <button type="button" class="btn btn-sm" data-action="clear-filters">Reset Filters</button>
          </div>
        </div>

        <div class="filter-bar">
          <input placeholder="Search merchant, account, category... (/)" value="${d(this.filters.search)}" data-bind="filter-search" />
          <select data-bind="filter-account" aria-label="Filter by account">
            <option value="">All Accounts</option>
            ${i.map(s=>`<option value="${d(s.id)}" ${this.filters.account===s.id?"selected":""}>${d(s.name)}</option>`).join("")}
          </select>
          <select data-bind="filter-category" aria-label="Filter by category">
            <option value="">All Categories</option>
            <option value="income" ${this.filters.category==="income"?"selected":""}>Income</option>
            ${this.state.envelopes.map(s=>`<option value="${d(s.id)}" ${this.filters.category===s.id?"selected":""}>${d(s.name)}</option>`).join("")}
          </select>
          <select data-bind="filter-type" aria-label="Filter by type">
            <option value="all" ${this.filters.type==="all"?"selected":""}>All Types</option>
            <option value="expense" ${this.filters.type==="expense"?"selected":""}>Expenses Only</option>
            <option value="income" ${this.filters.type==="income"?"selected":""}>Income Only</option>
          </select>
          <select data-bind="filter-scope" aria-label="Filter by month scope">
            <option value="active" ${this.filters.monthScope==="active"?"selected":""}>Active Month (${d(R(e,!0))})</option>
            <option value="all" ${this.filters.monthScope==="all"?"selected":""}>All Months</option>
          </select>
        </div>

        ${l.length===0?'<div class="chart-empty">No transactions match the active filters. Press <kbd>N</kbd> to add one.</div>':`
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Account</th>
                      <th>Category</th>
                      <th>Tags</th>
                      <th style="text-align:right">Amount</th>
                      <th style="text-align:right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${l.map(s=>{let c=a.get(s.categoryId),p=n.get(s.accountId||z);return`
                          <tr>
                            <td class="tabular text-muted" style="white-space:nowrap">${d(s.date)}</td>
                            <td style="font-weight:600">${d(s.description)}</td>
                            <td>
                              <span class="account-pill">
                                <i class="dot" style="background:${d(p?.color||"#38bdf8")}"></i>${d(p?.name||"Checking")}
                              </span>
                            </td>
                            <td>
                              ${s.type==="income"?'<span class="badge badge-healthy">Income</span>':`<span><i class="dot" style="background:${d(c?.color||"#64748b")}"></i>${d(c?.name||s.categoryId)}</span>`}
                            </td>
                            <td>${s.tags.map(u=>`<span class="tag-chip">#${d(u)}</span>`).join("")}</td>
                            <td class="tabular" style="text-align:right;font-weight:700;white-space:nowrap">
                              <span class="${s.type==="income"?"text-emerald":""}">
                                ${s.type==="income"?"+":"-"}${d(f(s.amountCents,t))}
                              </span>
                            </td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                <button type="button" class="btn btn-sm" data-action="edit-tx" data-id="${d(s.id)}">Edit</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-tx" data-id="${d(s.id)}">Delete</button>
                              </div>
                            </td>
                          </tr>
                        `}).join("")}
                  </tbody>
                </table>
              </div>
            `}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Smart Auto-Categorization Keyword Rules</h2>
            <p class="card-subtitle">Automatically assign categories &amp; accounts when adding transactions or importing bank CSVs (use <code>/</code> for multiple aliases).</p>
          </div>
          <span class="badge badge-healthy">${o.filter(s=>s.enabled).length} Active Rule(s)</span>
        </div>

        ${o.length>0?`
              <div class="table-wrap" style="margin-bottom:16px;">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Keyword Match</th>
                      <th>Target Envelope</th>
                      <th>Default Account</th>
                      <th>Status</th>
                      <th style="text-align:right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${o.map(s=>{let c=a.get(s.categoryId),p=s.accountId?n.get(s.accountId):null;return`
                          <tr>
                            <td><code class="keyword-pill">${d(s.keyword)}</code></td>
                            <td><i class="dot" style="background:${d(c?.color||"#64748b")}"></i>${d(c?.name||s.categoryId)}</td>
                            <td class="text-muted">${d(p?.name||"Any")}</td>
                            <td>
                              <span class="badge ${s.enabled?"badge-healthy":"badge-neutral"}">${s.enabled?"Active":"Paused"}</span>
                            </td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                <button type="button" class="btn btn-sm" data-action="toggle-rule" data-id="${d(s.id)}">${s.enabled?"Pause":"Enable"}</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-rule" data-id="${d(s.id)}">Remove</button>
                              </div>
                            </td>
                          </tr>
                        `}).join("")}
                  </tbody>
                </table>
              </div>
            `:""}

        <form data-form="add-rule" class="form-grid">
          <div class="field">
            <label>Keyword(s) \u2014 separate with /</label>
            <input name="keyword" placeholder="e.g. uber / lyft or woolworths / trader joes" required />
          </div>
          <div class="field">
            <label>Auto-Assign Envelope</label>
            <select name="categoryId">
              ${this.state.envelopes.map(s=>`<option value="${d(s.id)}">${d(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Default Account (Optional)</label>
            <select name="accountId">
              <option value="">Keep Selected Account</option>
              ${i.map(s=>`<option value="${d(s.id)}">${d(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Add Smart Rule</button>
          </div>
        </form>
      </div>
    `}renderRecurringTab(){let t=this.state.settings.currency,e=this.state.settings.activeMonth,i=this.getAccounts(),o=new Map(this.state.envelopes.map(s=>[s.id,s])),a=new Map(i.map(s=>[s.id,s])),n=gt(this.state.recurringTemplates,e,this.state.forecast.annualReturnPct),l=Number.parseInt(e.split("-")[1]||"1",10)||1;return`
      <section class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Annual Recurring Burn</div>
          <div class="kpi-value tabular">${d(f(n.totalAnnualBurnCents,t))}<span class="kpi-unit">/yr</span></div>
          <div class="kpi-meta">${d(f(n.monthlyEquivalentBurnCents,t))}/mo avg across ${n.activeBillCount} active bill(s)</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Subscriptions Radar</div>
          <div class="kpi-value tabular text-cyan">${d(f(n.subscriptionAnnualBurnCents,t))}<span class="kpi-unit">/yr</span></div>
          <div class="kpi-meta">${n.subscriptionCount} active subscription(s) &bull; ${d(f(n.subscriptionMonthlyBurnCents,t))}/mo</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Due in ${d(R(e,!0))}</div>
          <div class="kpi-value tabular ${n.dueUnpostedCount>0?"text-amber":"text-emerald"}">${n.dueUnpostedCount} Pending</div>
          <div class="kpi-meta">${n.dueUnpostedCount>0?`${d(f(n.dueUnpostedTotalCents,t))} unposted bill total`:"All due bills posted to ledger"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Unused Sub Savings Estimator</div>
          <div class="kpi-value tabular ${n.unusedAnnualSavingsCents>0?"text-emerald":"text-muted"}">${d(f(n.unusedAnnualSavingsCents,t))}<span class="kpi-unit">/yr</span></div>
          <div class="kpi-meta">${n.unusedCount>0?`${n.unusedCount} flagged &bull; 10-yr invested: <strong>${d(f(n.unusedTenYearInvestedCents,t))}</strong>`:"Flag any unused subscription below to estimate savings"}</div>
        </div>
      </section>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Upcoming Due-Date Calendar Strip &mdash; ${d(R(e,!0))}</h2>
            <p class="card-subtitle">Chronological bill &amp; subscription timeline with 1-click duplicate-protected ledger posting.</p>
          </div>
          <button type="button" class="btn btn-primary" data-action="post-recurring">
            Post Due Bills to Ledger (${n.dueUnpostedCount} pending)
          </button>
        </div>

        ${n.upcomingEvents.length===0?`<div class="chart-empty">No recurring bills or subscriptions scheduled in ${d(R(e,!0))}. Add one below or load the sample budget.</div>`:`
              <div class="calendar-strip">
                ${n.upcomingEvents.map(s=>`
                      <div class="cal-event-card ${s.posted?"is-posted":"is-due"} ${s.flaggedUnused?"is-unused":""}">
                        <div class="cal-event-top">
                          <span class="cal-day-pill tabular">Day ${s.dayOfMonth}</span>
                          <span class="badge ${s.posted?"badge-healthy":"badge-warning"}">${s.posted?"Posted":"Due"}</span>
                        </div>
                        <div class="cal-event-name">${d(s.name)}</div>
                        <div class="cal-event-amount tabular ${s.type==="income"?"text-emerald":""}">
                          ${s.type==="income"?"+":"-"}${d(f(s.amountCents,t))}
                        </div>
                        <div class="cal-event-meta">
                          <span class="cadence-pill">${d(s.cadence)}</span>
                          ${s.flaggedUnused?'<span class="badge badge-overspent">Unused?</span>':s.isSubscription?'<span class="tag-chip">Sub</span>':""}
                        </div>
                      </div>
                    `).join("")}
              </div>
            `}
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Recurring Bills &amp; Subscription Ledger</h2>
            <p class="card-subtitle">Flag unused subscriptions to calculate annual savings and 10-year compounded opportunity cost.</p>
          </div>
        </div>

        ${this.state.recurringTemplates.length===0?'<div class="chart-empty">No recurring templates configured yet.</div>':`
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Bill / Subscription</th>
                      <th>Cadence &amp; Schedule</th>
                      <th>Category / Account</th>
                      <th style="text-align:right">Cycle Cost</th>
                      <th style="text-align:right">Annual Burn</th>
                      <th>Status</th>
                      <th style="text-align:right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${this.state.recurringTemplates.map(s=>{let c=K(s.cadence),p=at(s,e),u=s.postedMonths.includes(e),h=et(s),v=o.get(s.categoryId),M=a.get(s.accountId||z),$=c==="annual"?`${Zt[(s.annualMonth??1)-1]||"Jan"} Day ${s.dayOfMonth}`:c==="biweekly"?`Biweekly (Day ${s.dayOfMonth}${s.dayOfMonth<=14?` & ${s.dayOfMonth+14}`:""})`:`Monthly (Day ${s.dayOfMonth})`,C=s.active?p.length===0?'<span class="badge badge-neutral">Not Due</span>':u?'<span class="badge badge-healthy">Posted</span>':'<span class="badge badge-warning">Due</span>':'<span class="badge badge-neutral">Paused</span>';return`
                          <tr class="${s.flaggedUnused?"row-flagged-unused":""}">
                            <td>
                              <div style="font-weight:600">${d(s.name)}</div>
                              ${s.isSubscription?'<span class="tag-chip">Subscription</span>':""}
                              ${s.flaggedUnused?'<span class="badge badge-overspent">Flagged Unused</span>':""}
                            </td>
                            <td>
                              <span class="cadence-pill">${d(c)}</span>
                              <div class="text-muted" style="font-size:12px;margin-top:2px;">${d($)}</div>
                            </td>
                            <td>
                              <div>${d(s.type==="income"?"Income":v?.name||s.categoryId)}</div>
                              <small class="text-muted">${d(M?.name||"Checking")}</small>
                            </td>
                            <td class="tabular" style="text-align:right;font-weight:700">${d(f(s.amountCents,t))}</td>
                            <td class="tabular" style="text-align:right;font-weight:700">${d(f(h,t))}/yr</td>
                            <td>${C}</td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                ${s.type==="expense"?`<button type="button" class="btn btn-sm ${s.flaggedUnused?"is-toggle-on":""}" data-action="toggle-recurring-unused" data-id="${d(s.id)}" title="Flag as unused to include in savings estimator">${s.flaggedUnused?"Keep":"Unused?"}</button>`:""}
                                <button type="button" class="btn btn-sm" data-action="toggle-recurring-active" data-id="${d(s.id)}">${s.active?"Pause":"Resume"}</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-recurring" data-id="${d(s.id)}">Remove</button>
                              </div>
                            </td>
                          </tr>
                        `}).join("")}
                  </tbody>
                </table>
              </div>
            `}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Log Recurring Bill or Subscription</h2>
            <p class="card-subtitle">Track monthly, biweekly, or annual bills (Netflix, Rent, Internet, Gym, Cloud).</p>
          </div>
        </div>
        <form data-form="add-recurring" class="form-grid">
          <div class="field">
            <label for="recurring-name-input">Bill / Subscription Name</label>
            <input id="recurring-name-input" name="name" placeholder="Netflix, Rent, Fiber Internet, Gym..." required />
          </div>
          <div class="field">
            <label>Amount (per cycle)</label>
            <input name="amount" placeholder="22.99" required />
          </div>
          <div class="field">
            <label>Cadence</label>
            <select name="cadence">
              <option value="monthly">Monthly (12x/yr)</option>
              <option value="biweekly">Biweekly (26x/yr)</option>
              <option value="annual">Annual (1x/yr)</option>
            </select>
          </div>
          <div class="field">
            <label>Type</label>
            <select name="type">
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
          <div class="field">
            <label>Category</label>
            <select name="categoryId">
              ${this.state.envelopes.map(s=>`<option value="${d(s.id)}">${d(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Account</label>
            <select name="accountId">
              ${i.map(s=>`<option value="${d(s.id)}">${d(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Day of Month (1-28)</label>
            <input name="day" type="number" min="1" max="28" value="1" required />
          </div>
          <div class="field">
            <label>Renewal Month (if Annual)</label>
            <select name="annualMonth">
              ${Zt.map((s,c)=>`<option value="${c+1}" ${c+1===l?"selected":""}>${s}</option>`).join("")}
            </select>
          </div>
          <div class="field" style="justify-content:center;">
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="isSubscription" checked /> Subscription Radar Item</label>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Add Recurring Bill</button>
          </div>
        </form>
      </div>
    `}renderDebtTab(){let t=this.state.settings.currency,e=Math.round(this.state.settings.extraDebtPaymentCents/100),i=Pt(this.state.debts,this.state.settings.extraDebtPaymentCents,this.state.settings.activeMonth),o=this.state.debts.length>0,a=Math.max(0,i.interestSavedWithAvalancheCents),n=Math.max(0,i.monthsSavedWithAvalanche),l=o&&!i.avalanche.unpayable&&!i.snowball.unpayable?a>0||n>0?`
          <div class="avalanche-highlight">
            <div class="avalanche-highlight-badge">Recommended Strategy</div>
            <div class="avalanche-highlight-headline tabular">
              Avalanche saves <strong>${d(f(a,t))}</strong> in interest${n>0?` &amp; finishes <strong>${n} ${n===1?"month":"months"} faster</strong>`:" on the same payoff timeline"}
            </div>
            <p class="avalanche-highlight-sub">
              Attacking your highest-APR balance first shrinks monthly interest compounding while Snowball clears smaller low-APR balances first.
            </p>
          </div>
        `:`
          <div class="avalanche-highlight is-neutral">
            <div class="avalanche-highlight-badge">Strategy Comparison</div>
            <div class="avalanche-highlight-headline">
              Both strategies produce the same payoff timeline for your current accounts.
            </div>
            <p class="avalanche-highlight-sub">
              When your smallest debt also carries the highest APR, Snowball and Avalanche follow the exact same order.
            </p>
          </div>
        `:"",s=o&&i.avalanche.payoffOrder.length>1?`
          <div class="payoff-order-grid">
            <div class="payoff-order-box">
              <div class="payoff-order-title"><i class="dot" style="background:var(--accent-emerald)"></i>Avalanche Payoff Order</div>
              <ol class="payoff-order-list">
                ${i.avalanche.payoffOrder.map(c=>`<li><span>${d(c.name)}</span><strong class="tabular">Mo ${c.payoffMonthIndex} (${d(R(c.payoffDate,!0))})</strong></li>`).join("")}
              </ol>
            </div>
            <div class="payoff-order-box">
              <div class="payoff-order-title"><i class="dot" style="background:var(--accent-amber)"></i>Snowball Payoff Order</div>
              <ol class="payoff-order-list">
                ${i.snowball.payoffOrder.map(c=>`<li><span>${d(c.name)}</span><strong class="tabular">Mo ${c.payoffMonthIndex} (${d(R(c.payoffDate,!0))})</strong></li>`).join("")}
              </ol>
            </div>
          </div>
        `:"";return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Debt Snowball vs Debt Avalanche Simulator</h2>
            <p class="card-subtitle">Slide extra monthly payment to compare exact payoff dates, total interest, and savings.</p>
          </div>
        </div>

        <div class="slider-row">
          <strong>Extra Monthly Debt Payment</strong>
          <strong class="tabular text-emerald">${d(f(this.state.settings.extraDebtPaymentCents,t))}/mo</strong>
        </div>
        <input type="range" min="0" max="2500" step="25" value="${e}" data-bind="extra-debt-slider" />

        ${l}

        <div class="pill-summary">
          <div class="stat-pill">
            <small>Avalanche Payoff (Highest APR First)</small>
            <strong class="tabular text-emerald">${o?i.avalanche.unpayable?"Unpayable":`${i.avalanche.monthsToPayoff} mo (${R(i.avalanche.payoffDate,!0)})`:"\u2014"}</strong>
            <div class="kpi-meta tabular">Total interest: ${d(f(i.avalanche.totalInterestCents,t))}</div>
          </div>
          <div class="stat-pill">
            <small>Snowball Payoff (Smallest First)</small>
            <strong class="tabular text-amber">${o?i.snowball.unpayable?"Unpayable":`${i.snowball.monthsToPayoff} mo (${R(i.snowball.payoffDate,!0)})`:"\u2014"}</strong>
            <div class="kpi-meta tabular">Total interest: ${d(f(i.snowball.totalInterestCents,t))}</div>
          </div>
          <div class="stat-pill">
            <small>Total Debt Balance</small>
            <strong class="tabular">${d(f(i.avalanche.initialDebtCents,t))}</strong>
            <div class="kpi-meta tabular">${this.state.debts.length} active account${this.state.debts.length===1?"":"s"}</div>
          </div>
        </div>

        <div style="margin-top:18px;">
          ${Qt(i,t)}
        </div>

        ${s}
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Your Debt Accounts</h2></div>
          ${this.state.debts.length===0?'<div class="chart-empty">No debts added yet. Add credit cards or loans to run simulations.</div>':`
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr><th>Account</th><th style="text-align:right">Balance</th><th style="text-align:right">APR</th><th style="text-align:right">Min/mo</th><th></th></tr>
                    </thead>
                    <tbody>
                      ${this.state.debts.map(c=>`
                          <tr>
                            <td style="font-weight:600">${d(c.name)}</td>
                            <td class="tabular" style="text-align:right">${d(f(c.balanceCents,t))}</td>
                            <td class="tabular" style="text-align:right">${c.apr.toFixed(2)}%</td>
                            <td class="tabular" style="text-align:right">${d(f(c.minPaymentCents,t))}</td>
                            <td style="text-align:right"><button type="button" class="btn btn-danger btn-sm" data-action="delete-debt" data-id="${d(c.id)}">Remove</button></td>
                          </tr>
                        `).join("")}
                    </tbody>
                  </table>
                </div>
              `}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Add Debt Account</h2>
              <p class="card-subtitle">Balances recalculate Snowball and Avalanche curves immediately.</p>
            </div>
          </div>
          <form data-form="add-debt" class="form-grid">
            <div class="field field-full">
              <label>Account Name</label>
              <input name="name" placeholder="e.g. Visa Sapphire or Auto Loan" required />
            </div>
            <div class="field">
              <label>Current Balance</label>
              <input name="balance" placeholder="4500.00" required />
            </div>
            <div class="field">
              <label>APR (%)</label>
              <input name="apr" type="number" step="0.01" min="0" max="99" placeholder="19.99" required />
            </div>
            <div class="field">
              <label>Minimum Monthly Payment</label>
              <input name="minPayment" placeholder="125.00" required />
            </div>
            <div class="field" style="justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">Add Debt</button>
            </div>
          </form>
        </div>
      </div>
    `}renderForecastTab(t){let e=this.state.settings.currency,i=t.incomeCents,o=t.essentialSpendCents>0?Math.max(t.essentialSpendCents,t.totalExpenseCents):t.totalExpenseCents,a=Ft({startMonth:this.state.settings.activeMonth,monthlyIncomeCents:i,monthlyExpensesCents:o,assumptions:this.state.forecast,debts:this.state.debts,extraDebtPaymentCents:this.state.settings.extraDebtPaymentCents}),n=mt(this.state.forecast.liquidCashCents,t.essentialSpendCents,this.state.forecast.targetRunwayMonths),l=n.monthlyEssentialExpensesCents>0,s=this.state.forecast.safeWithdrawalRatePct??4,c=this.state.forecast.inflationPct??2.5,p=this.state.forecast.horizonYears??20;return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">FIRE / Net-Worth Projection &amp; What-If Simulator</h2>
            <p class="card-subtitle">${i>0||a.startingNetWorthCents>0?`Compounding ${p}-year trajectory \xB7 Real return ${a.realAnnualReturnPct.toFixed(2)}% (Nominal ${a.nominalAnnualReturnPct.toFixed(1)}% vs ${c.toFixed(1)}% inflation) \xB7 Saving ${d(f(a.monthlySavingsCents,e))}/mo`:"Add income, cash, or investment balances below (or load the sample budget) to project your Financial Independence date."}</p>
          </div>
          <div class="swr-preset-group" role="group" aria-label="Safe Withdrawal Rate Presets">
            <span class="text-muted" style="font-size:12px;font-weight:600;">SWR:</span>
            <button type="button" class="btn btn-sm ${Math.abs(s-3.5)<.05?"is-toggle-on":""}" data-action="set-swr" data-value="3.5">3.5% Conservative</button>
            <button type="button" class="btn btn-sm ${Math.abs(s-4)<.05?"is-toggle-on":""}" data-action="set-swr" data-value="4.0">4.0% Classic</button>
          </div>
        </div>

        <div class="pill-summary" style="margin-top:0;margin-bottom:18px;">
          <div class="stat-pill">
            <small>Projected FI Date (${s.toFixed(1)}% SWR)</small>
            <strong class="tabular ${a.fiDate?"text-emerald":"text-muted"}">${a.fiDate?`${d(R(a.fiDate,!0))} (${a.yearsToFi?.toFixed(1)} yr)`:"\u2014"}</strong>
            <div class="kpi-meta">${a.fiTargetCents>0?`Target: ${d(f(a.fiTargetCents,e))} (${(100/s).toFixed(1)}x spend)`:"Add income/expenses to compute FI target"}</div>
          </div>
          <div class="stat-pill">
            <small>Coast-FIRE Status (${p}-Yr Horizon)</small>
            <strong class="tabular ${a.isCoastFireToday?"text-emerald":a.coastFireDate?"text-cyan":"text-muted"}">${a.fiTargetCents===0?"\u2014":a.isCoastFireToday?"Coast-FIRE Reached!":a.coastFireDate?`Coast by ${d(R(a.coastFireDate,!0))}`:`Need ${d(f(a.coastFireTargetTodayCents,e))}`}</strong>
            <div class="kpi-meta">Coast number today: ${d(f(a.coastFireTargetTodayCents,e))}</div>
          </div>
          <div class="stat-pill">
            <small>Year-${p} Net Worth (Real)</small>
            <strong class="tabular ${a.endingRealNetWorthCents>0?"text-emerald":""}">${d(f(a.endingRealNetWorthCents,e))}</strong>
            <div class="kpi-meta tabular">Nominal: ${d(f(a.endingNominalNetWorthCents,e))}</div>
          </div>
          <div class="stat-pill">
            <small>Emergency Runway</small>
            <strong class="tabular ${l?"":"text-muted"}">${l?`${n.runwayMonths.toFixed(1)} / ${n.targetRunwayMonths} mo`:"\u2014"}</strong>
            <div class="kpi-meta">${l?n.gapCents===0?"Fully funded!":`Gap: ${d(f(n.gapCents,e))}`:"No data yet"}</div>
          </div>
        </div>

        <div class="fire-sliders-grid">
          <div>
            <div class="slider-row"><span>Projection Horizon</span><strong class="tabular text-cyan">${p} Years</strong></div>
            <input type="range" min="1" max="30" step="1" value="${p}" data-bind="forecast-horizon-years" />
          </div>
          <div>
            <div class="slider-row"><span>Monthly Savings Rate</span><strong class="tabular text-emerald">${this.state.forecast.savingsRatePct}% (${d(f(a.monthlySavingsCents,e))}/mo)</strong></div>
            <input type="range" min="0" max="80" step="1" value="${this.state.forecast.savingsRatePct}" data-bind="forecast-savings-rate" />
          </div>
          <div>
            <div class="slider-row"><span>Expected Annual Return</span><strong class="tabular text-cyan">${this.state.forecast.annualReturnPct.toFixed(1)}%</strong></div>
            <input type="range" min="0" max="15" step="0.5" value="${this.state.forecast.annualReturnPct}" data-bind="forecast-return-rate" />
          </div>
          <div>
            <div class="slider-row"><span>Inflation Rate</span><strong class="tabular text-amber">${c.toFixed(1)}%</strong></div>
            <input type="range" min="0" max="8" step="0.25" value="${c}" data-bind="forecast-inflation" />
          </div>
          <div>
            <div class="slider-row"><span>Safe Withdrawal Rate (SWR)</span><strong class="tabular">${s.toFixed(2)}%</strong></div>
            <input type="range" min="3" max="5" step="0.25" value="${s}" data-bind="forecast-swr" />
          </div>
          <div>
            <div class="slider-row"><span>Invest vs Cash Split</span><strong class="tabular">${this.state.forecast.investmentAllocationPct}% Invested</strong></div>
            <input type="range" min="0" max="100" step="5" value="${this.state.forecast.investmentAllocationPct}" data-bind="forecast-invest-alloc" />
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:18px;">
          <div class="field">
            <label>Current Liquid Cash</label>
            <input value="${d(H(this.state.forecast.liquidCashCents))}" data-bind="forecast-cash" />
          </div>
          <div class="field">
            <label>Current Investment Portfolio</label>
            <input value="${d(H(this.state.forecast.investmentBalanceCents))}" data-bind="forecast-invest" />
          </div>
          <div class="field">
            <label>Target Emergency Runway (Months)</label>
            <input type="number" min="1" max="24" value="${this.state.forecast.targetRunwayMonths}" data-bind="forecast-runway-target" />
          </div>
        </div>

        ${Xt(a,e)}

        <div class="milestone-rail">
          ${a.milestones.map(u=>`
                <div class="milestone-card ${u.reached?"is-reached":""}">
                  <div class="milestone-top">
                    <span class="milestone-label">${d(u.label)}</span>
                    <span class="badge ${u.reached?"badge-healthy":"badge-neutral"}">${u.reached?"On Track":`> ${p} yr`}</span>
                  </div>
                  <div class="milestone-target tabular">${d(f(u.targetCents,e))}</div>
                  <div class="milestone-eta">${u.reached&&u.date?`${d(R(u.date,!0))} (Yr ${u.yearOffset?.toFixed(1)})`:"Outside current horizon"}</div>
                </div>
              `).join("")}
        </div>
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Savings Goals Tracker</h2></div>
          <div class="envelope-list">
            ${this.state.goals.length===0?'<div class="chart-empty">Create savings goals to track milestones and ETA.</div>':this.state.goals.map(u=>{let h=Rt(u);return`
                        <div class="envelope-card">
                          <div class="envelope-row-top">
                            <div class="envelope-name">
                              <i class="dot" style="background:${d(u.color)}"></i>
                              <span>${d(u.name)}</span>
                            </div>
                            <button type="button" class="btn btn-danger btn-sm" data-action="delete-goal" data-id="${d(u.id)}">Remove</button>
                          </div>
                          <div class="progress-track">
                            <div class="progress-fill healthy" style="width:${h.progressPct}%;background:${d(u.color)}"></div>
                          </div>
                          <div class="envelope-meta tabular">
                            <span><strong>${d(f(u.currentCents,e))}</strong> / ${d(f(u.targetCents,e))} (${h.progressPct.toFixed(1)}%)</span>
                            <span>+${d(f(u.monthlyContributionCents,e))}/mo</span>
                            <span>${h.monthsToTarget===0?"Completed!":h.monthsToTarget===null?"Set monthly contribution":`ETA: ${h.monthsToTarget} mo`}</span>
                          </div>
                        </div>
                      `}).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Add Savings Goal</h2></div>
          <form data-form="add-goal" class="form-grid">
            <div class="field field-full"><label>Goal Name</label><input name="name" placeholder="e.g. 6-Month Emergency Reserve or Japan Trip" required /></div>
            <div class="field"><label>Target Amount</label><input name="target" placeholder="15000.00" required /></div>
            <div class="field"><label>Saved So Far</label><input name="current" placeholder="3500.00" value="0.00" /></div>
            <div class="field"><label>Monthly Contribution</label><input name="monthly" placeholder="450.00" value="250.00" /></div>
            <div class="field"><label>Color</label><input name="color" type="color" value="#22d3ee" style="height:38px;padding:3px;" /></div>
            <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Add Goal</button></div>
          </form>
        </div>
      </div>
    `}renderDataTab(){let t=this.csvWizard?.rows[0]||[],e=this.csvWizard?this.csvWizard.rows.slice(1,5):[],i=this.getRules().filter(a=>a.enabled).length,o=(a,n=!1)=>`
      ${n?`<option value="-1" ${a===-1?"selected":""}>\u2014 None \u2014</option>`:""}
      ${t.map((l,s)=>`<option value="${s}" ${a===s?"selected":""}>Col ${s+1}: ${d(l)}</option>`).join("")}
    `;return`
      <div class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Smart Bank CSV Import</h2>
              <p class="card-subtitle">RFC-4180 parser with auto column detection + ${i} smart keyword auto-categorization rule(s).</p>
            </div>
          </div>
          <div class="field" style="margin-bottom:14px;">
            <label>Select Bank CSV File</label>
            <input type="file" accept=".csv,text/csv" data-file="csv" />
          </div>

          ${this.csvWizard?`
                <div class="envelope-card">
                  <div style="font-weight:700;margin-bottom:10px;">Mapping: ${d(this.csvWizard.fileName)} (${Math.max(0,this.csvWizard.rows.length-1)} data rows)</div>
                  <div class="form-grid" style="margin-bottom:12px;">
                    <div class="field"><label>Date Column</label><select data-bind="csv-map-date">${o(this.csvWizard.mapping.dateCol)}</select></div>
                    <div class="field"><label>Description Column</label><select data-bind="csv-map-desc">${o(this.csvWizard.mapping.descriptionCol)}</select></div>
                    <div class="field"><label>Amount Column (Signed)</label><select data-bind="csv-map-amount">${o(this.csvWizard.mapping.amountCol,!0)}</select></div>
                    <div class="field"><label>Debit Column (Optional)</label><select data-bind="csv-map-debit">${o(this.csvWizard.mapping.debitCol,!0)}</select></div>
                    <div class="field"><label>Credit Column (Optional)</label><select data-bind="csv-map-credit">${o(this.csvWizard.mapping.creditCol,!0)}</select></div>
                    <div class="field"><label>Category Column (Optional)</label><select data-bind="csv-map-category">${o(this.csvWizard.mapping.categoryCol,!0)}</select></div>
                  </div>
                  ${e.length>0?`
                        <div class="table-wrap" style="margin-bottom:12px;">
                          <table class="data-table">
                            <thead><tr>${t.slice(0,6).map(a=>`<th>${d(a)}</th>`).join("")}</tr></thead>
                            <tbody>
                              ${e.map(a=>`<tr>${a.slice(0,6).map(n=>`<td>${d(n)}</td>`).join("")}</tr>`).join("")}
                            </tbody>
                          </table>
                        </div>
                      `:""}
                  <div style="display:flex;gap:10px;">
                    <button type="button" class="btn btn-primary" data-action="confirm-csv-import">Import Transactions</button>
                    <button type="button" class="btn" data-action="cancel-csv-import">Cancel</button>
                  </div>
                </div>
              `:""}

          <div style="margin-top:16px;">
            <button type="button" class="btn" data-action="export-csv">Export All Transactions as CSV</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Encrypted &amp; Plain JSON Workspace Backup</h2>
              <p class="card-subtitle">Portable v2.0 backups encrypted locally with Web Crypto AES-256-GCM + PBKDF2.</p>
            </div>
          </div>

          <div class="field" style="margin-bottom:12px;">
            <label>Encryption Passphrase (for encrypted export)</label>
            <input id="backup-passphrase" type="password" placeholder="Optional strong passphrase..." />
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;">
            <button type="button" class="btn btn-primary" data-action="export-encrypted">Export Encrypted Backup</button>
            <button type="button" class="btn" data-action="export-json">Export Plain JSON</button>
          </div>

          <div class="field" style="margin-bottom:10px;">
            <label>Restore Passphrase (only needed for encrypted backups)</label>
            <input id="restore-passphrase" type="password" placeholder="Enter passphrase before choosing encrypted file" />
          </div>
          <div class="field" style="margin-bottom:20px;">
            <label>Restore Workspace JSON</label>
            <input type="file" accept=".json,application/json" data-file="backup" />
          </div>

          <div style="border-top:1px solid var(--border-subtle);padding-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn" data-action="load-demo">Load Sample Budget</button>
            <button type="button" class="btn btn-danger" data-action="reset-blank">Reset to Blank Workspace</button>
          </div>
        </div>
      </div>
    `}};var te=document.getElementById("app");te&&new ct(te);
//# sourceMappingURL=app.js.map
