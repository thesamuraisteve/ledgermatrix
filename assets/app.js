var q={USD:{code:"USD",symbol:"$",label:"USD ($)",decimals:2},EUR:{code:"EUR",symbol:"\u20AC",label:"EUR (\u20AC)",decimals:2},GBP:{code:"GBP",symbol:"\xA3",label:"GBP (\xA3)",decimals:2},AUD:{code:"AUD",symbol:"A$",label:"AUD (A$)",decimals:2},JPY:{code:"JPY",symbol:"\xA5",label:"JPY (\xA5)",decimals:0}},rt=Object.values(q);function E(i){return!Number.isFinite(i)||i===0?0:(i<0?-1:1)*Math.round((Math.abs(i)+Number.EPSILON)*100)}function h(i){if(!Number.isFinite(i))return 0;let t=Math.round(i);return t===0?0:t}function A(i){let t=0;for(let s of i)t+=h(s);return t===0?0:t}function Y(i,t){if(!Number.isFinite(i)||!Number.isFinite(t)||i===0||t===0)return 0;let s=Math.round(t*1e3);return h(h(i)*s/12e5)}function R(i){let t=i.trim();if(!t)return 0;let s=/^\(.*\)$/.test(t),n=t.includes("-"),o=s||n,e=t.replace(/[^0-9.,]/g,"");if(!e)return 0;let a=e.lastIndexOf(","),r=e.lastIndexOf(".");a>r?e.length-a-1<=2?e=e.replace(/\./g,"").replace(",","."):e=e.replace(/,/g,""):e=e.replace(/,/g,"");let l=e.split("."),c=l[0]||"0",p="";l.length===2?p=l[1]||"":l.length>2&&(p=l.pop()||"",c=l.join(""));let m=Number.parseInt(c||"0",10);if(!Number.isFinite(m))return 0;let u=p.padEnd(3,"0"),g=Number.parseInt(u.slice(0,2),10)||0,C=(Number.parseInt(u.slice(2,3),10)||0)>=5?1:0,x=m*100+g+C;return x===0?0:o?-x:x}function z(i,t="USD"){let s=q[t]||q.USD,n=h(i),o=n<0,e=Math.abs(n)/100,a;if(e===0)a="0";else if(e>=1e6){let l=e/1e6;a=`${l.toFixed(l>=10?1:2).replace(/\.?0+$/,"")}M`}else if(e>=1e3){let l=e/1e3;a=`${l.toFixed(l>=100?0:1).replace(/\.0$/,"")}k`}else a=Math.round(e).toLocaleString("en-US",{maximumFractionDigits:0});return`${o&&a!=="0"?"-":""}${s.symbol}${a}`}function b(i,t="USD",s={}){if(s.compact){let p=z(i,t);return s.signed&&h(i)>0?`+${p}`:p}let n=q[t]||q.USD,o=h(i),e=o<0,r=Math.abs(o)/100,l;return n.decimals===0?l=Math.round(r).toLocaleString("en-US",{maximumFractionDigits:0}):l=r.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),`${e?"-":s.signed&&o>0?"+":""}${n.symbol}${l}`}function J(i,t){let s=h(i),n=h(t);return n<=0?s>0?100:0:Math.round(s/n*1e3)/10}function j(i){let t=h(i),s=t<0?"-":"",n=Math.abs(t),o=Math.floor(n/100),e=String(n%100).padStart(2,"0");return`${s}${o}.${e}`}var Bt=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function Q(){let i=new Date,t=i.getFullYear(),s=String(i.getMonth()+1).padStart(2,"0");return`${t}-${s}`}function H(i){return i.slice(0,7)}function I(i,t){let s=i.split("-"),n=Number.parseInt(s[0]||"2026",10),o=Number.parseInt(s[1]||"1",10)-1,e=new Date(Date.UTC(n,o+t,1)),a=e.getUTCFullYear(),r=String(e.getUTCMonth()+1).padStart(2,"0");return`${a}-${r}`}function F(i,t=!1){let s=i.split("-"),n=s[0]||"",o=Math.max(0,Math.min(11,(Number.parseInt(s[1]||"1",10)||1)-1)),e=Bt[o]||"Jan";return t?`${e} ${n}`:e}function Wt(i,t){let s=[];for(let n=t-1;n>=0;n--)s.push(I(i,-n));return s}function lt(i,t){let s=i.monthlyOverrides?.[t];return typeof s=="number"&&Number.isFinite(s)?h(s):h(i.monthlyBudgetCents)}function Nt(i,t,s){if(!i.rollover)return 0;let n=null;for(let l of t){let c=H(l.date);c<s&&(!n||c<n)&&(n=c)}if(i.monthlyOverrides)for(let l of Object.keys(i.monthlyOverrides))l<s&&(!n||l<n)&&(n=l);if(!n)return 0;let o=new Map;for(let l of t){if(l.type!=="expense"||l.categoryId!==i.id)continue;let c=H(l.date);c<s&&o.set(c,h((o.get(c)??0)+l.amountCents))}let e=0,a=n,r=0;for(;a<s&&r<120;){let l=lt(i,a),c=o.get(a)??0;e=h(e+l-c),a=I(a,1),r++}return e}function Lt(i,t){return i>t?"overspent":t>0&&i*100>=t*80?"warning":"healthy"}function ct(i,t,s){let n=s.filter(g=>H(g.date)===i),o=A(n.filter(g=>g.type==="income").map(g=>g.amountCents)),e=A(n.filter(g=>g.type==="expense").map(g=>g.amountCents)),a=h(o-e),r=new Map;for(let g of n)g.type==="expense"&&r.set(g.categoryId,h((r.get(g.categoryId)??0)+g.amountCents));let l=t.map(g=>{let M=lt(g,i),C=Nt(g,s,i),x=r.get(g.id)??0,$=h(M+C),f=h($-x),w=$>0?J(x,$):x>0?100:0,T=Lt(x,$);return{envelope:g,budgetedCents:M,rolloverCents:C,spentCents:x,availableCents:f,utilizationPct:w,status:T}}),c=A(l.map(g=>g.budgetedCents)),p=h(o-c),m=A(l.filter(g=>g.envelope.essential).map(g=>Math.max(g.spentCents,g.budgetedCents))),u=o>0?Math.round(a/o*1e3)/10:0;return{month:i,incomeCents:o,totalExpenseCents:e,netCashFlowCents:a,totalBudgetedCents:c,readyToAssignCents:p,envelopeSummaries:l,essentialSpendCents:m,savingsRatePct:u}}function dt(i,t,s=6){let n=Wt(t,s),o=new Map;for(let e of n)o.set(e,{income:0,expense:0});for(let e of i){let a=H(e.date),r=o.get(a);r&&(e.type==="income"?r.income=h(r.income+e.amountCents):r.expense=h(r.expense+e.amountCents))}return n.map(e=>{let a=o.get(e)||{income:0,expense:0};return{month:e,label:F(e),incomeCents:a.income,expenseCents:a.expense,netCents:h(a.income-a.expense)}})}function pt(i,t,s){let n=new Map(t.map(r=>[r.id,r])),o=new Map;for(let r of s)r.type==="expense"&&H(r.date)===i&&o.set(r.categoryId,h((o.get(r.categoryId)??0)+r.amountCents));let e=A([...o.values()]);if(e<=0)return[];let a=[];for(let[r,l]of o.entries()){if(l<=0)continue;let c=n.get(r);a.push({categoryId:r,name:c?.name??"Uncategorized",color:c?.color??"#64748b",spentCents:l,sharePct:J(l,e)})}return a.sort((r,l)=>l.spentCents-r.spentCents)}var Ot=600;function jt(i,t){return i.filter(s=>s.balanceCents>0).sort((s,n)=>t==="snowball"?s.balanceCents!==n.balanceCents?s.balanceCents-n.balanceCents:n.apr-s.apr:s.apr!==n.apr?n.apr-s.apr:s.balanceCents-n.balanceCents)}function X(i,t){return i<=0||t<=0?0:Y(i,t)}function ut(i,t,s,n){let o=i.filter(C=>h(C.balanceCents)>0),e=A(o.map(C=>C.balanceCents));if(o.length===0||e<=0)return{strategy:s,monthsToPayoff:0,payoffDate:n,totalInterestCents:0,totalPaidCents:0,initialDebtCents:0,unpayable:!1,schedule:[{monthIndex:0,monthLabel:F(n,!0),totalRemainingCents:0,interestPaidCents:0,principalPaidCents:0}],payoffOrder:[]};let a=o.map(C=>({id:C.id,name:C.name,balanceCents:h(C.balanceCents),apr:Math.max(0,C.apr),minPaymentCents:Math.max(0,h(C.minPaymentCents)),interestPaidCents:0,paidOffMonth:null})),r=h(A(a.map(C=>C.minPaymentCents))+Math.max(0,h(t))),l=[{monthIndex:0,monthLabel:F(n,!0),totalRemainingCents:e,interestPaidCents:0,principalPaidCents:0}],c=[],p=0,m=0,u=0,g=!1,M=0;for(;u<Ot;){let C=A(a.map(S=>S.balanceCents));if(C<=0)break;u++;let x=0,$=0;for(let S of a){if(S.balanceCents<=0)continue;let v=X(S.balanceCents,S.apr);S.balanceCents=h(S.balanceCents+v),S.interestPaidCents=h(S.interestPaidCents+v),x=h(x+v),p=h(p+v)}if(r<=0||u===1&&r<=x){g=!0;break}let f=r;for(let S of a){if(S.balanceCents<=0||f<=0)continue;let v=Math.min(S.balanceCents,S.minPaymentCents,f);S.balanceCents=h(S.balanceCents-v),f=h(f-v),$=h($+v),m=h(m+v),S.balanceCents===0&&S.paidOffMonth===null&&(S.paidOffMonth=u,c.push({debtId:S.id,name:S.name,payoffMonthIndex:u,payoffDate:I(n,u),interestPaidCents:S.interestPaidCents}))}for(;f>0;){let v=jt(a,s)[0];if(!v)break;let k=Math.min(v.balanceCents,f);v.balanceCents=h(v.balanceCents-k),f=h(f-k),$=h($+k),m=h(m+k),v.balanceCents===0&&v.paidOffMonth===null&&(v.paidOffMonth=u,c.push({debtId:v.id,name:v.name,payoffMonthIndex:u,payoffDate:I(n,u),interestPaidCents:v.interestPaidCents}))}let w=A(a.map(S=>S.balanceCents)),T=Math.max(0,h($-x));if(l.push({monthIndex:u,monthLabel:F(I(n,u),!0),totalRemainingCents:w,interestPaidCents:x,principalPaidCents:T}),w<=0)break;if(w>=C){if(M++,M>=2){g=!0;break}}else M=0}return A(a.map(C=>C.balanceCents))>0&&(g=!0),{strategy:s,monthsToPayoff:u,payoffDate:I(n,u),totalInterestCents:p,totalPaidCents:m,initialDebtCents:e,unpayable:g,schedule:l,payoffOrder:c}}function ht(i,t,s){let n=ut(i,t,"snowball",s),o=ut(i,t,"avalanche",s),e=h(n.totalInterestCents-o.totalInterestCents),a=n.monthsToPayoff-o.monthsToPayoff,r="tie";return e>0||a>0?r="avalanche":(e<0||a<0)&&(r="snowball"),{snowball:n,avalanche:o,interestSavedWithAvalancheCents:e,monthsSavedWithAvalanche:a,recommendedStrategy:r}}function mt(i){let t=Math.max(1,Math.min(60,i.horizonMonths??12)),{assumptions:s,monthlyIncomeCents:n,startMonth:o}=i,e=h(s.liquidCashCents),a=h(s.investmentBalanceCents),r=i.debts.map($=>({balance:Math.max(0,h($.balanceCents)),apr:Math.max(0,$.apr),minPay:Math.max(0,h($.minPaymentCents))})),l=h(A(r.map($=>$.minPay))+Math.max(0,h(i.extraDebtPaymentCents))),c=Math.max(0,Math.min(95,s.savingsRatePct)),p=h(Math.max(0,h(n))*Math.round(c*10)/1e3),m=Math.max(0,Math.min(100,s.investmentAllocationPct)),u=h(p*m/100),g=h(p-u),M=A(r.map($=>$.balance)),C=[{monthIndex:0,month:o,label:F(o),cashCents:e,investmentsCents:a,debtCents:M,netWorthCents:h(e+a-M),cumulativeSavingsCents:0}],x=0;for(let $=1;$<=t;$++){let f=Y(a,s.annualReturnPct);a=h(a+f+u),e=h(e+g),x=h(x+p);let w=l;for(let v of r){if(v.balance<=0)continue;let k=X(v.balance,v.apr);v.balance=h(v.balance+k);let D=Math.min(v.balance,v.minPay,w);v.balance=h(v.balance-D),w=h(w-D)}if(w>0){let v=[...r].filter(k=>k.balance>0).sort((k,D)=>D.apr-k.apr);for(let k of v){if(w<=0)break;let D=Math.min(k.balance,w);k.balance=h(k.balance-D),w=h(w-D)}}let T=A(r.map(v=>v.balance)),S=I(o,$);C.push({monthIndex:$,month:S,label:F(S),cashCents:e,investmentsCents:a,debtCents:T,netWorthCents:h(e+a-T),cumulativeSavingsCents:x})}return C}function Z(i,t,s){let n=Math.max(0,h(i)),o=Math.max(0,h(t)),e=Math.max(1,s),a=o>0?Math.round(n/o*10)/10:n>0?99:0,r=h(o*e),l=Math.max(0,h(r-n)),c="critical";return a>=e?c="strong":a>=e*.5&&(c="building"),{liquidCashCents:n,monthlyEssentialExpensesCents:o,runwayMonths:a,targetRunwayMonths:e,gapCents:l,status:c}}function gt(i){let t=Math.max(0,h(i.targetCents-i.currentCents)),s=Math.min(100,J(i.currentCents,i.targetCents)),n=t===0?0:i.monthlyContributionCents>0?Math.ceil(t/i.monthlyContributionCents):null;return{goal:i,progressPct:s,remainingCents:t,monthsToTarget:n}}function Ht(i){let t=i.charCodeAt(0)===65279?i.slice(1):i,s=!1,n=0,o=0;for(let e=0;e<t.length;e++){let a=t[e];if(a==='"'){if(s&&t[e+1]==='"'){e++;continue}s=!s;continue}if(!s){if(a===`
`||a==="\r")break;a===","?n++:a===";"&&o++}}return o>n&&n===0?";":","}function vt(i,t){if(!i)return[];let s=i.charCodeAt(0)===65279?i.slice(1):i,n=t??Ht(s),o=[],e=[],a="",r=!1,l=!1,c=0;for(;c<s.length;){let p=s[c];if(r){if(p==='"'){if(c+1<s.length&&s[c+1]==='"'){a+='"',c+=2;continue}r=!1,c++;continue}a+=p,c++;continue}if(p==='"'&&a.length===0&&!l){r=!0,l=!0,c++;continue}if(p===n){e.push(l?a:a.trim()),a="",l=!1,c++;continue}if(p==="\r"){c+1<s.length&&s[c+1]===`
`?c+=2:c++,e.push(l?a:a.trim()),o.push(e),e=[],a="",l=!1;continue}if(p===`
`){e.push(l?a:a.trim()),o.push(e),e=[],a="",l=!1,c++;continue}a+=p,c++}return(a.length>0||e.length>0||l)&&(e.push(l?a:a.trim()),o.push(e)),o.filter(p=>p.some(m=>m.trim().length>0))}function V(i,t){if(!t||!i)return i;let s=i[0];return s==="="||s==="@"||s==="	"||s==="\r"?`'${i}`:i}function Ut(i){return/[",\r\n]/.test(i)?`"${i.replace(/"/g,'""')}"`:i}function _t(i){return i.map(t=>t.map(s=>Ut(s)).join(",")).join(`\r
`)}function zt(i){let t=i.trim();if(!t)return null;let s=t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:$|[\sT])/);if(s){let e=Number.parseInt(s[1],10),a=Number.parseInt(s[2],10),r=Number.parseInt(s[3],10);return a>=1&&a<=12&&r>=1&&r<=31?`${String(e).padStart(4,"0")}-${String(a).padStart(2,"0")}-${String(r).padStart(2,"0")}`:null}let n=t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:$|\s)/);if(n){let e=Number.parseInt(n[1],10),a=Number.parseInt(n[2],10),r=Number.parseInt(n[3],10);if(r<100&&(r+=r>=70?1900:2e3),e>12&&a<=12){let l=e;e=a,a=l}return e>=1&&e<=12&&a>=1&&a<=31?`${r}-${String(e).padStart(2,"0")}-${String(a).padStart(2,"0")}`:null}let o=Date.parse(t);if(!Number.isNaN(o)){let e=new Date(o),a=e.getUTCFullYear(),r=String(e.getUTCMonth()+1).padStart(2,"0"),l=String(e.getUTCDate()).padStart(2,"0");return`${a}-${r}-${l}`}return null}function bt(i){let t=i.map(m=>m.trim().toLowerCase()),s=m=>{for(let u of m){let g=t.findIndex(M=>u.test(M));if(g!==-1)return g}return-1},n=s([/^date$/,/transaction\s*date/,/post.*date/,/booking.*date/,/date/]),o=s([/^description$/,/merchant/,/payee/,/memo/,/name/,/details/,/narrative/]),e=s([/^amount$/,/value/,/total/,/sum/]),a=s([/^debit$/,/withdrawal/,/outflow/,/charge/,/paid\s*out/]),r=s([/^credit$/,/deposit/,/inflow/,/paid\s*in/]),l=s([/^category$/,/envelope/,/group/]),c=s([/^type$/,/kind/,/direction/]),p=s([/^tags?$/,/labels?/]);return{dateCol:n!==-1?n:0,descriptionCol:o!==-1?o:Math.min(1,Math.max(0,i.length-1)),amountCol:e!==-1?e:a===-1?Math.min(2,Math.max(0,i.length-1)):-1,debitCol:a,creditCol:r,categoryCol:l,typeCol:c,tagsCol:p}}function ft(i,t,s,n){let o=n.hasHeader!==!1?1:0,e=[],a=[],r=0,l=new Map(s.map(p=>[p.name.trim().toLowerCase(),p.id])),c=new Set(s.map(p=>p.id));for(let p=o;p<i.length;p++){let m=i[p],u=t.dateCol>=0?m[t.dateCol]??"":"",g=zt(u);if(!g){r++,a.push(`Row ${p+1}: unrecognized date "${u}"`);continue}let M=(t.descriptionCol>=0?m[t.descriptionCol]??"":"").replace(/\r?\n/g," ").trim()||"Imported Transaction",C=0;if(t.debitCol>=0||t.creditCol>=0){let w=t.debitCol>=0?m[t.debitCol]??"":"",T=t.creditCol>=0?m[t.creditCol]??"":"",S=Math.abs(R(w));C=Math.abs(R(T))-S}else t.amountCol>=0&&(C=R(m[t.amountCol]??""));if(C===0){r++;continue}let x=C>0?"income":"expense";if(t.typeCol>=0){let w=(m[t.typeCol]??"").trim().toLowerCase();w==="income"||w==="credit"||w==="inflow"?x="income":(w==="expense"||w==="debit"||w==="outflow")&&(x="expense")}let $=n.fallbackCategoryId;if(t.categoryCol>=0){let w=(m[t.categoryCol]??"").trim(),T=w.toLowerCase();c.has(w)?$=w:l.has(T)&&($=l.get(T))}let f=t.tagsCol>=0?(m[t.tagsCol]??"").split(/[;|]/).map(w=>w.trim()).filter(Boolean):[];e.push({id:`tx_csv_${Date.now()}_${p}_${Math.random().toString(36).slice(2,7)}`,date:g,description:M,amountCents:Math.abs(C),type:x,categoryId:x==="income"?"income":$,tags:f})}return{transactions:e,skippedRows:r,errors:a}}function yt(i,t){let s=new Map(t.map(a=>[a.id,a.name])),o=[["Date","Description","Type","Amount","Category","Tags","Notes"]],e=[...i].sort((a,r)=>r.date.localeCompare(a.date));for(let a of e){let r=a.type==="expense"?`-${j(a.amountCents)}`:j(a.amountCents);o.push([a.date,V(a.description,!0),a.type,r,V(a.type==="income"?"Income":s.get(a.categoryId)??a.categoryId,!0),V(a.tags.join("; "),!0),V(a.notes??"",!0)])}return _t(o)}function tt(i){let t="";for(let s=0;s<i.length;s++)t+=String.fromCharCode(i[s]);return btoa(t)}function et(i){let t=atob(i),s=new Uint8Array(t.length);for(let n=0;n<t.length;n++)s[n]=t.charCodeAt(n);return s}async function Ct(i,t,s){let n=new TextEncoder,o=await globalThis.crypto.subtle.importKey("raw",n.encode(i),"PBKDF2",!1,["deriveKey"]);return globalThis.crypto.subtle.deriveKey({name:"PBKDF2",salt:t,iterations:s,hash:"SHA-256"},o,{name:"AES-GCM",length:256},!1,["encrypt","decrypt"])}async function xt(i,t){if(!t||t.length<4)throw new Error("Passphrase must be at least 4 characters.");let s=12e4,n=globalThis.crypto.getRandomValues(new Uint8Array(16)),o=globalThis.crypto.getRandomValues(new Uint8Array(12)),e=await Ct(t,n,s),a=new TextEncoder().encode(JSON.stringify(i)),r=await globalThis.crypto.subtle.encrypt({name:"AES-GCM",iv:o},e,a),l={format:"ledgermatrix-encrypted-v1",salt:tt(n),iv:tt(o),ciphertext:tt(new Uint8Array(r)),iterations:s};return JSON.stringify(l,null,2)}function $t(i){try{return JSON.parse(i)?.format==="ledgermatrix-encrypted-v1"}catch{return!1}}async function Mt(i,t){let s=JSON.parse(i);if(s.format!=="ledgermatrix-encrypted-v1"||!s.salt||!s.iv||!s.ciphertext)throw new Error("Invalid encrypted LedgerMatrix backup file.");let n=et(s.salt),o=et(s.iv),e=et(s.ciphertext),a=await Ct(t,n,s.iterations??12e4),r;try{r=await globalThis.crypto.subtle.decrypt({name:"AES-GCM",iv:o},a,e)}catch{throw new Error("Incorrect passphrase or corrupted encrypted backup.")}let l=new TextDecoder().decode(r);return st(l)}function st(i){let t=JSON.parse(i);if(!t||typeof t!="object"||!t.settings||!Array.isArray(t.envelopes)||!Array.isArray(t.transactions))throw new Error("Invalid LedgerMatrix workspace JSON structure.");return{version:typeof t.version=="number"?t.version:1,settings:{currency:t.settings.currency??"USD",theme:t.settings.theme??"dark",activeMonth:t.settings.activeMonth??new Date().toISOString().slice(0,7),extraDebtPaymentCents:Math.round(t.settings.extraDebtPaymentCents??0)},envelopes:t.envelopes,transactions:t.transactions,recurringTemplates:Array.isArray(t.recurringTemplates)?t.recurringTemplates:[],debts:Array.isArray(t.debts)?t.debts:[],goals:Array.isArray(t.goals)?t.goals:[],forecast:t.forecast??{liquidCashCents:0,investmentBalanceCents:0,savingsRatePct:20,annualReturnPct:7,investmentAllocationPct:70,targetRunwayMonths:6}}}function wt(i,t){let s=[],n=0,o=i.map(e=>{if(!e.active||e.postedMonths.includes(t))return n++,e;let a=String(Math.max(1,Math.min(28,Math.round(e.dayOfMonth)))).padStart(2,"0"),r=`${t}-${a}`;return s.push({id:`tx_rec_${e.id}_${t}_${Math.random().toString(36).slice(2,6)}`,date:r,description:e.name,amountCents:e.amountCents,type:e.type,categoryId:e.type==="income"?"income":e.categoryId,tags:[...e.tags,"recurring"].filter((l,c,p)=>p.indexOf(l)===c),recurringTemplateId:e.id}),{...e,postedMonths:[...e.postedMonths,t]}});return{createdTransactions:s,updatedTemplates:o,skippedCount:n}}function at(i,t){return i.filter(s=>s.active&&!s.postedMonths.includes(t)).length}function Tt(i={}){let t=i.zeroBudget===!0,s=n=>t?0:E(n);return[{id:"housing",name:"Housing & Utilities",color:"#38bdf8",monthlyBudgetCents:s(2100),rollover:!1,essential:!0},{id:"groceries",name:"Groceries",color:"#34d399",monthlyBudgetCents:s(650),rollover:!0,essential:!0},{id:"transport",name:"Transport & Transit",color:"#a78bfa",monthlyBudgetCents:s(320),rollover:!0,essential:!0},{id:"investments",name:"Investments & Index",color:"#10b981",monthlyBudgetCents:s(1200),rollover:!1,essential:!1},{id:"emergency",name:"Emergency Fund",color:"#22d3ee",monthlyBudgetCents:s(500),rollover:!0,essential:!1},{id:"dining",name:"Dining & Coffee",color:"#fbbf24",monthlyBudgetCents:s(300),rollover:!1,essential:!1},{id:"fun",name:"Fun & Subscriptions",color:"#f472b6",monthlyBudgetCents:s(280),rollover:!0,essential:!1},{id:"health",name:"Health & Fitness",color:"#fb7185",monthlyBudgetCents:s(200),rollover:!0,essential:!0}]}function U(i=Q()){return{version:1,settings:{currency:"USD",theme:"dark",activeMonth:i,extraDebtPaymentCents:0},envelopes:Tt({zeroBudget:!0}),transactions:[],recurringTemplates:[],debts:[],goals:[],forecast:{liquidCashCents:0,investmentBalanceCents:0,savingsRatePct:20,annualReturnPct:7,investmentAllocationPct:70,targetRunwayMonths:6}}}function St(i=Q()){let t=Tt(),s=[I(i,-5),I(i,-4),I(i,-3),I(i,-2),I(i,-1),i],n=[],o=1,e=(a,r,l,c,p,m,u)=>{n.push({id:`demo_tx_${o++}`,date:`${a}-${String(r).padStart(2,"0")}`,description:l,amountCents:E(c),type:p,categoryId:m,tags:u})};return s.forEach((a,r)=>{let l=r===s.length-1,c=r===2?950:r===5?450:0;e(a,1,"Bi-Weekly Payroll (Deposit 1)",3250,"income","income",["salary","recurring"]),e(a,15,"Bi-Weekly Payroll (Deposit 2)",3250,"income","income",["salary","recurring"]),c>0&&e(a,20,"Design Advisory Freelance",c,"income","income",["side-income"]),e(a,1,"Apartment Rent",1850,"expense","housing",["rent","recurring"]),e(a,8,"Electric & Fiber Internet",195+r%3*14,"expense","housing",["utilities"]),e(a,4,"Trader Joe's Weekly Run",162.45+r*4,"expense","groceries",["food"]),e(a,12,"Fresh Market Groceries",178.2-r*3,"expense","groceries",["food"]),e(a,19,"Costco Bulk Pantry",194.8+r%2*28,"expense","groceries",["food","bulk"]),l||e(a,26,"Local Produce & Bakery",88.5,"expense","groceries",["food"]),e(a,5,"Metro Pass & Fuel",148+r%2*22,"expense","transport",["commute"]),e(a,17,"Auto Insurance",124.5,"expense","transport",["insurance","recurring"]),e(a,3,"VTI / VXUS Automated Index Buy",1200,"expense","investments",["investing","recurring"]),e(a,4,"High-Yield Emergency Transfer",500,"expense","emergency",["savings"]),e(a,6,"Ramen & Izakaya Night",74.5,"expense","dining",["social"]),e(a,14,"Specialty Coffee & Lunches",92.3,"expense","dining",["coffee"]),e(a,21,"Weekend Bistro Dinner",l?158.9:86.4,"expense","dining",["social"]),e(a,9,"Cloud, Music & Streaming Bundle",54.99,"expense","fun",["subscriptions","recurring"]),e(a,18,l?"Concert Tickets & Indie Games":"Books & Cinema",l?185:112,"expense","fun",["leisure"]),e(a,10,"Climbing Gym Membership",89,"expense","health",["fitness","recurring"]),r%2===1&&e(a,22,"Dental / Pharmacy Copay",64,"expense","health",["medical"])}),{version:1,settings:{currency:"USD",theme:"dark",activeMonth:i,extraDebtPaymentCents:E(250)},envelopes:t,transactions:n,recurringTemplates:[{id:"rec_salary_1",name:"Bi-Weekly Payroll (Deposit 1)",amountCents:E(3250),type:"income",categoryId:"income",dayOfMonth:1,tags:["salary"],active:!0,postedMonths:[i]},{id:"rec_rent",name:"Apartment Rent",amountCents:E(1850),type:"expense",categoryId:"housing",dayOfMonth:1,tags:["rent"],active:!0,postedMonths:[i]},{id:"rec_index",name:"Automated Index Fund Buy",amountCents:E(1200),type:"expense",categoryId:"investments",dayOfMonth:3,tags:["investing"],active:!0,postedMonths:[i]},{id:"rec_subs",name:"Cloud, Music & Streaming Bundle",amountCents:E(54.99),type:"expense",categoryId:"fun",dayOfMonth:9,tags:["subscriptions"],active:!0,postedMonths:[]},{id:"rec_gym",name:"Climbing Gym Membership",amountCents:E(89),type:"expense",categoryId:"health",dayOfMonth:10,tags:["fitness"],active:!0,postedMonths:[]}],debts:[{id:"debt_card_1",name:"Sapphire Rewards Card",balanceCents:E(9800),apr:24.99,minPaymentCents:E(245)},{id:"debt_auto",name:"Used Hybrid Auto Loan",balanceCents:E(5400),apr:6.25,minPaymentCents:E(145)},{id:"debt_personal",name:"Credit Union Personal Loan",balanceCents:E(3200),apr:4.9,minPaymentCents:E(95)}],goals:[{id:"goal_ef",name:"6-Month Emergency Reserve",targetCents:E(2e4),currentCents:E(14800),monthlyContributionCents:E(500),color:"#22d3ee"},{id:"goal_japan",name:"Kyoto & Tokyo Autumn Trip",targetCents:E(4500),currentCents:E(2950),monthlyContributionCents:E(300),color:"#f472b6"},{id:"goal_home",name:"Home Down Payment Seed",targetCents:E(6e4),currentCents:E(26400),monthlyContributionCents:E(1200),color:"#10b981"}],forecast:{liquidCashCents:E(14800),investmentBalanceCents:E(42500),savingsRatePct:26,annualReturnPct:7.5,investmentAllocationPct:72,targetRunwayMonths:6}}}var kt="ledgermatrix:workspace:v1";function Et(){try{let i=globalThis.localStorage?.getItem(kt);if(!i)return U();let t=JSON.parse(i);if(!t||!t.settings||!Array.isArray(t.envelopes))return U();let s=U();return{version:t.version??1,settings:{...s.settings,...t.settings},envelopes:t.envelopes.length>0?t.envelopes:s.envelopes,transactions:Array.isArray(t.transactions)?t.transactions:[],recurringTemplates:Array.isArray(t.recurringTemplates)?t.recurringTemplates:[],debts:Array.isArray(t.debts)?t.debts:[],goals:Array.isArray(t.goals)?t.goals:[],forecast:{...s.forecast,...t.forecast??{}}}}catch{return U()}}function Pt(i){try{return globalThis.localStorage?.setItem(kt,JSON.stringify(i)),!0}catch{return!1}}function P(i){return i.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function nt(i,t,s=4){let n=Math.min(0,Number.isFinite(i)?i:0),o=Math.max(1e4,Number.isFinite(t)?t:1e4),a=Math.max(1e4,o-n)/100/s,r=Math.pow(10,Math.floor(Math.log10(Math.max(1,a)))),l=a/r,c=10;l<=1?c=1:l<=2?c=2:l<=2.5?c=2.5:l<=5&&(c=5);let p=Math.max(2500,Math.round(c*r*100)),m=n<0?Math.floor(n/p)*p:0,u=Math.max(m+p*s,Math.ceil(o/p)*p),g=[],M=Math.round((u-m)/p),C=M>6?2:1;for(let x=0;x<=M;x+=C)g.push(m+x*p);return g[g.length-1]!==u&&g.push(u),{min:m,max:u,ticks:g}}function At(i,t){let s=i.some(f=>f.incomeCents>0||f.expenseCents>0);if(i.length===0||!s)return'<div class="chart-empty">Add income or expenses to visualize your 6-month cash-flow trend.</div>';let n=620,o=252,e={top:22,right:20,bottom:38,left:60},a=n-e.left-e.right,r=o-e.top-e.bottom,l=Math.max(1e4,...i.map(f=>Math.max(f.incomeCents,f.expenseCents,Math.abs(f.netCents)))),c=nt(0,l,4),p=c.max-c.min||1,m=f=>e.top+r-(Math.max(c.min,f)-c.min)/p*r,u=[];for(let f of c.ticks){let w=m(f);u.push(`<line x1="${e.left}" y1="${w.toFixed(1)}" x2="${n-e.right}" y2="${w.toFixed(1)}" class="${f===0?"svg-axis-base":"svg-grid"}" />`,`<text x="${e.left-8}" y="${(w+4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${P(z(f,t))}</text>`)}let g=a/i.length,M=Math.min(24,Math.max(10,g*.28)),C=[],x=[],$=[];return i.forEach((f,w)=>{let T=e.left+g*w+g/2,S=m(f.incomeCents),v=Math.max(f.incomeCents>0?2:0,e.top+r-S),k=m(f.expenseCents),D=Math.max(f.expenseCents>0?2:0,e.top+r-k),_=m(Math.max(0,f.netCents)),W=`${f.label} \xB7 Income: ${b(f.incomeCents,t)} \xB7 Expense: ${b(f.expenseCents,t)} \xB7 Net: ${b(f.netCents,t,{signed:!0})}`;C.push(`<g class="chart-bar-group" data-tooltip="${P(W)}">`,`<rect x="${(T-M-2.5).toFixed(1)}" y="${S.toFixed(1)}" width="${M.toFixed(1)}" height="${v.toFixed(1)}" rx="4" class="bar-income"><title>${P(W)}</title></rect>`,`<rect x="${(T+2.5).toFixed(1)}" y="${k.toFixed(1)}" width="${M.toFixed(1)}" height="${D.toFixed(1)}" rx="4" class="bar-expense"><title>${P(W)}</title></rect>`,`<text x="${T.toFixed(1)}" y="${o-12}" text-anchor="middle" class="svg-axis-label">${P(f.label)}</text>`,"</g>"),x.push(`${T.toFixed(1)},${_.toFixed(1)}`),$.push(`<circle cx="${T.toFixed(1)}" cy="${_.toFixed(1)}" r="4.2" class="net-dot" data-tooltip="${P(W)}"><title>${P(W)}</title></circle>`)}),`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${n} ${o}" class="svg-chart" role="img" aria-label="Monthly Cash Flow Chart">
        ${u.join("")}
        ${C.join("")}
        <polyline points="${x.join(" ")}" fill="none" class="net-line" />
        ${$.join("")}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Income</span>
        <span><i class="dot" style="background:var(--accent-rose)"></i>Expenses</span>
        <span><i class="dot" style="background:var(--accent-cyan)"></i>Net Savings</span>
      </div>
    </div>
  `}function It(i,t,s=""){if(i.length===0)return'<div class="chart-empty">No expenses recorded for this month yet.</div>';let n=i.reduce((u,g)=>u+g.spentCents,0),o=210,e=o/2,a=o/2,r=74,l=2*Math.PI*r,c=0,p=i.map(u=>{let M=(n>0?u.spentCents/n:0)*l,C=s===u.categoryId,x=`${u.name}: ${b(u.spentCents,t)} (${u.sharePct.toFixed(1)}%) \u2014 Click to filter`,$=`<circle
      cx="${e}" cy="${a}" r="${r}"
      fill="none"
      stroke="${P(u.color)}"
      stroke-width="${C?28:24}"
      stroke-dasharray="${M.toFixed(2)} ${(l-M).toFixed(2)}"
      stroke-dashoffset="${(-c).toFixed(2)}"
      transform="rotate(-90 ${e} ${a})"
      class="donut-slice ${C?"is-selected":""}"
      data-filter-category="${P(u.categoryId)}"
      data-tooltip="${P(x)}"
    ><title>${P(x)}</title></circle>`;return c+=M,$}),m=i.map(u=>`
        <button type="button" class="donut-legend-row ${s===u.categoryId?"is-selected":""}" data-filter-category="${P(u.categoryId)}">
          <span class="legend-left">
            <i class="dot" style="background:${P(u.color)}"></i>
            <span class="legend-name">${P(u.name)}</span>
          </span>
          <span class="legend-right tabular">
            <strong>${P(b(u.spentCents,t))}</strong>
            <small>${u.sharePct.toFixed(1)}%</small>
          </span>
        </button>
      `).join("");return`
    <div class="donut-layout">
      <div class="donut-svg-box">
        <svg viewBox="0 0 ${o} ${o}" class="svg-donut" role="img" aria-label="Spending Breakdown Donut Chart">
          <circle cx="${e}" cy="${a}" r="${r}" fill="none" class="donut-track" stroke-width="24" />
          ${p.join("")}
          <text x="${e}" y="${a-6}" text-anchor="middle" class="donut-center-label">Total Spent</text>
          <text x="${e}" y="${a+16}" text-anchor="middle" class="donut-center-value tabular">${P(n>=1e6?z(n,t):b(n,t))}</text>
        </svg>
      </div>
      <div class="donut-legend">${m}</div>
    </div>
  `}function Ft(i,t){if(i.length<2)return'<div class="chart-empty">Configure forecast assumptions to generate a 12-month trajectory.</div>';let s=i.flatMap(v=>[v.netWorthCents,v.investmentsCents,v.cashCents]);if(!s.some(v=>v!==0))return'<div class="chart-empty">Enter your current cash, investments, or monthly income to project your 12-month net worth.</div>';let o=660,e=262,a={top:22,right:24,bottom:36,left:64},r=o-a.left-a.right,l=e-a.top-a.bottom,c=Math.min(0,...s),p=Math.max(1e4,...s),m=nt(c,p,4),u=m.max-m.min||1,g=v=>a.left+v/(i.length-1)*r,M=v=>a.top+l-(v-m.min)/u*l,C=[];for(let v of m.ticks){let k=M(v);C.push(`<line x1="${a.left}" y1="${k.toFixed(1)}" x2="${o-a.right}" y2="${k.toFixed(1)}" class="${v===0?"svg-axis-base":"svg-grid"}" />`,`<text x="${a.left-8}" y="${(k+4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${P(z(v,t))}</text>`)}let x=i.map((v,k)=>`${g(k).toFixed(1)},${M(v.netWorthCents).toFixed(1)}`),$=i.map((v,k)=>`${g(k).toFixed(1)},${M(v.investmentsCents).toFixed(1)}`),f=M(0).toFixed(1),w=`M ${g(0).toFixed(1)},${f} L ${x.join(" L ")} L ${g(i.length-1).toFixed(1)},${f} Z`,T=i.map((v,k)=>i.length>9&&k%2!==0&&k!==i.length-1?"":`<text x="${g(k).toFixed(1)}" y="${e-10}" text-anchor="middle" class="svg-axis-label">${P(v.label)}</text>`).join(""),S=i.map((v,k)=>{let D=`${v.month} \xB7 Net Worth: ${b(v.netWorthCents,t)} \xB7 Investments: ${b(v.investmentsCents,t)} \xB7 Cash: ${b(v.cashCents,t)}`;return`<circle cx="${g(k).toFixed(1)}" cy="${M(v.netWorthCents).toFixed(1)}" r="4" class="forecast-dot" data-tooltip="${P(D)}"><title>${P(D)}</title></circle>`}).join("");return`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${o} ${e}" class="svg-chart" role="img" aria-label="12-Month Net Worth Forecast">
        <defs>
          <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-emerald)" stop-opacity="0.32" />
            <stop offset="100%" stop-color="var(--accent-emerald)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${C.join("")}
        <path d="${w}" fill="url(#nwGrad)" />
        <polyline points="${$.join(" ")}" fill="none" class="forecast-inv-line" />
        <polyline points="${x.join(" ")}" fill="none" class="forecast-nw-line" />
        ${S}
        ${T}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Projected Net Worth</span>
        <span><i class="dot" style="background:var(--accent-violet)"></i>Investment Portfolio</span>
      </div>
    </div>
  `}function Dt(i,t){let s=Math.max(i.snowball.schedule.length-1,i.avalanche.schedule.length-1);if(s<=0)return'<div class="chart-empty">Add a debt account to simulate Snowball vs Avalanche payoff trajectories.</div>';let n=660,o=272,e={top:28,right:28,bottom:42,left:64},a=n-e.left-e.right,r=o-e.top-e.bottom,l=Math.max(1e4,i.snowball.initialDebtCents,i.avalanche.initialDebtCents),c=nt(0,l,4),p=c.max-c.min||1,m=y=>e.left+y/s*a,u=y=>e.top+r-(Math.max(0,y)-c.min)/p*r,g=[];for(let y of c.ticks){let B=u(y);g.push(`<line x1="${e.left}" y1="${B.toFixed(1)}" x2="${n-e.right}" y2="${B.toFixed(1)}" class="${y===0?"svg-axis-base":"svg-grid"}" />`,`<text x="${e.left-8}" y="${(B+4).toFixed(1)}" text-anchor="end" class="svg-axis-label tabular">${P(z(y,t))}</text>`)}let M=(y,B)=>B<y.length?y[B].totalRemainingCents:0,C=[],x=[],$=0,f=0;for(let y=0;y<=s;y++){let B=M(i.snowball.schedule,y),O=M(i.avalanche.schedule,y);C.push(`${m(y).toFixed(1)},${u(B).toFixed(1)}`),x.unshift(`${m(y).toFixed(1)},${u(O).toFixed(1)}`);let N=B-O;N>$&&($=N,f=y)}let w=$>0?`<polygon points="${[...C,...x].join(" ")}" class="debt-gap-fill" />`:"",T=i.snowball.schedule.map(y=>`${m(y.monthIndex).toFixed(1)},${u(y.totalRemainingCents).toFixed(1)}`),S=i.avalanche.schedule.map(y=>`${m(y.monthIndex).toFixed(1)},${u(y.totalRemainingCents).toFixed(1)}`),v=Math.max(1,Math.ceil(s/7)),k=[];for(let y=0;y<=s;y++){let B=y===0||y===i.avalanche.monthsToPayoff||y===i.snowball.monthsToPayoff||y===f;if(y%v!==0&&!B)continue;let O=M(i.snowball.schedule,y),N=M(i.avalanche.schedule,y),G=O-N,L=`Month ${y} \xB7 Avalanche: ${b(N,t)} \xB7 Snowball: ${b(O,t)}${G>0?` \xB7 Avalanche ahead by ${b(G,t)}`:""}`;y<i.snowball.schedule.length&&k.push(`<circle cx="${m(y).toFixed(1)}" cy="${u(O).toFixed(1)}" r="4.2" class="debt-snowball-dot" data-tooltip="${P(L)}"><title>${P(L)}</title></circle>`),y<i.avalanche.schedule.length&&k.push(`<circle cx="${m(y).toFixed(1)}" cy="${u(N).toFixed(1)}" r="3.8" class="debt-avalanche-dot" data-tooltip="${P(L)}"><title>${P(L)}</title></circle>`)}let D="";if(i.interestSavedWithAvalancheCents>0&&f>0){let y=m(f),B=u(M(i.snowball.schedule,f)),O=u(M(i.avalanche.schedule,f)),N=m(i.avalanche.monthsToPayoff),G=m(i.snowball.monthsToPayoff),L=u(0);if(D+=`
      <line x1="${y.toFixed(1)}" y1="${B.toFixed(1)}" x2="${y.toFixed(1)}" y2="${O.toFixed(1)}" class="debt-gap-guide" />
    `,i.monthsSavedWithAvalanche>0){let it=Math.max(e.left+68,Math.min(n-e.right-68,N));D+=`
        <line x1="${N.toFixed(1)}" y1="${(L-26).toFixed(1)}" x2="${N.toFixed(1)}" y2="${L.toFixed(1)}" class="debt-payoff-stem" />
        <rect x="${(it-64).toFixed(1)}" y="${(L-46).toFixed(1)}" width="128" height="20" rx="6" class="debt-callout-pill" />
        <text x="${it.toFixed(1)}" y="${(L-32.5).toFixed(1)}" text-anchor="middle" class="debt-callout-text">Avalanche done Mo ${i.avalanche.monthsToPayoff}</text>
      `,G-N>10&&(D+=`
          <circle cx="${G.toFixed(1)}" cy="${L.toFixed(1)}" r="5" class="debt-snowball-dot" />
        `)}}let _=[],W=Math.max(1,Math.ceil(s/6));for(let y=0;y<=s;y+=W)_.push(`<text x="${m(y).toFixed(1)}" y="${o-12}" text-anchor="middle" class="svg-axis-label">Mo ${y}</text>`);return s%W!==0&&s-Math.floor(s/W)*W>=W*.5&&_.push(`<text x="${m(s).toFixed(1)}" y="${o-12}" text-anchor="middle" class="svg-axis-label">Mo ${s}</text>`),`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${n} ${o}" class="svg-chart" role="img" aria-label="Debt Snowball vs Avalanche Comparison">
        ${g.join("")}
        ${w}
        <polyline points="${T.join(" ")}" fill="none" class="debt-snowball-line" />
        <polyline points="${S.join(" ")}" fill="none" class="debt-avalanche-line" />
        ${D}
        ${k.join("")}
        ${_.join("")}
      </svg>
      <div class="chart-legend">
        <span><i class="legend-swatch swatch-avalanche"></i>Avalanche (Highest APR First \u2014 Solid Emerald)</span>
        <span><i class="legend-swatch swatch-snowball"></i>Snowball (Smallest Balance First \u2014 Dashed Amber)</span>
      </div>
    </div>
  `}function d(i){return i.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function ot(i,t,s="text/plain;charset=utf-8"){let n=new Blob([t],{type:s}),o=URL.createObjectURL(n),e=document.createElement("a");e.href=o,e.download=i,document.body.appendChild(e),e.click(),e.remove(),URL.revokeObjectURL(o)}var Gt=3200,K=class{root;tooltipEl;toastEl;state;activeTab="overview";filters={search:"",category:"",type:"all",monthScope:"active",tag:""};csvWizard=null;txModal={open:!1,editingId:null};toast=null;toastTimer=null;toastSeq=0;constructor(t){this.root=t,this.state=Et(),this.applyTheme(),this.tooltipEl=document.createElement("div"),this.tooltipEl.className="floating-tooltip",document.body.appendChild(this.tooltipEl),this.toastEl=document.createElement("div"),this.toastEl.className="toast-container",this.toastEl.setAttribute("role","status"),this.toastEl.setAttribute("aria-live","polite"),document.body.appendChild(this.toastEl),this.bindGlobalEvents(),this.render()}applyTheme(){document.documentElement.dataset.theme=this.state.settings.theme}persist(){Pt(this.state)}cloneState(){return JSON.parse(JSON.stringify(this.state))}clearToastTimer(){this.toastTimer!==null&&(window.clearTimeout(this.toastTimer),this.toastTimer=null)}dismissToast(){this.clearToastTimer(),this.toast=null,this.renderToast()}showToast(t,s="ok",n){this.clearToastTimer();let o=++this.toastSeq;this.toast={id:o,message:t,tone:s,undoSnapshot:n},this.render(),this.renderToast(),this.toastTimer=window.setTimeout(()=>{this.toast?.id===o&&(this.toast=null,this.toastTimer=null,this.renderToast())},Gt)}openTxModal(t=null,s="expense"){this.txModal={open:!0,editingId:t,defaultType:s},this.render(),window.setTimeout(()=>{this.root.querySelector("#modal-tx-desc")?.focus()},0)}closeTxModal(){this.txModal.open&&(this.txModal={open:!1,editingId:null},this.render())}bindGlobalEvents(){window.addEventListener("keydown",t=>{if(t.key==="Escape"&&this.txModal.open){t.preventDefault(),this.closeTxModal();return}let s=(document.activeElement?.tagName||"").toLowerCase();s==="input"||s==="textarea"||s==="select"||document.activeElement?.isContentEditable||t.ctrlKey||t.metaKey||t.altKey||(t.key==="n"||t.key==="N"?(t.preventDefault(),this.openTxModal(null)):t.key==="/"&&(t.preventDefault(),this.activeTab="transactions",this.render(),this.root.querySelector('[data-bind="filter-search"]')?.focus()))}),this.root.addEventListener("mousemove",t=>{let n=t.target?.closest("[data-tooltip]");n?.dataset.tooltip?(this.tooltipEl.textContent=n.dataset.tooltip,this.tooltipEl.style.left=`${Math.min(window.innerWidth-330,t.clientX)}px`,this.tooltipEl.style.top=`${Math.max(48,t.clientY)}px`,this.tooltipEl.classList.add("is-visible")):this.tooltipEl.classList.remove("is-visible")}),this.root.addEventListener("mouseleave",()=>{this.tooltipEl.classList.remove("is-visible")}),this.toastEl.addEventListener("click",t=>{let n=t.target?.closest("[data-action]");n&&this.handleAction(n.dataset.action,n)}),this.root.addEventListener("click",t=>{let s=t.target;if(!s)return;if(s.classList.contains("modal-backdrop")){this.closeTxModal();return}let n=s.closest("[data-tab]");if(n){this.activeTab=n.dataset.tab,this.render();return}let o=s.closest("[data-filter-category]");if(o){let a=o.dataset.filterCategory||"";this.filters.category=this.filters.category===a?"":a,this.activeTab="transactions",this.render();return}let e=s.closest("[data-action]");e&&this.handleAction(e.dataset.action,e)}),this.root.addEventListener("submit",t=>{let s=t.target;s?.dataset.form&&(t.preventDefault(),this.handleFormSubmit(s.dataset.form,s))}),this.root.addEventListener("input",t=>{let s=t.target;if(!s?.dataset.bind)return;new Set(["filter-search","filter-tag","extra-debt-slider","forecast-savings-rate","forecast-return-rate","forecast-invest-alloc"]).has(s.dataset.bind)&&this.handleInputChange(s.dataset.bind,s,!0)}),this.root.addEventListener("change",t=>{let s=t.target;if(s){if(s.dataset.bind){this.handleInputChange(s.dataset.bind,s,!1);return}s.dataset.file==="csv"&&s instanceof HTMLInputElement&&s.files?.[0]&&this.handleCsvFileUpload(s.files[0]),s.dataset.file==="backup"&&s instanceof HTMLInputElement&&s.files?.[0]&&this.handleBackupFileUpload(s.files[0])}})}renderWithFocusPreservation(t,s){if(this.render(),!t)return;let n=this.root.querySelector(`[data-bind="${t}"]`);n&&(n.focus(),typeof s=="number"&&n.type!=="range"&&n.setSelectionRange(s,s))}async handleAction(t,s){let n=s.dataset.id||"";switch(t){case"toggle-theme":this.state.settings.theme=this.state.settings.theme==="dark"?"light":"dark",this.applyTheme(),this.persist(),this.render();break;case"undo-toast":this.toast?.undoSnapshot&&(this.state=this.toast.undoSnapshot,this.applyTheme(),this.persist(),this.showToast("Restored deleted item."));break;case"dismiss-toast":this.dismissToast();break;case"open-tx-modal":this.openTxModal(null,"expense");break;case"open-tx-modal-income":this.openTxModal(null,"income");break;case"edit-tx":this.openTxModal(n);break;case"close-tx-modal":this.closeTxModal();break;case"prev-month":this.state.settings.activeMonth=I(this.state.settings.activeMonth,-1),this.persist(),this.render();break;case"next-month":this.state.settings.activeMonth=I(this.state.settings.activeMonth,1),this.persist(),this.render();break;case"load-demo":{let o=this.state.settings.theme,e=this.state.settings.currency;this.state=St(this.state.settings.activeMonth),this.state.settings.theme=o,this.state.settings.currency=e,this.persist(),this.showToast("Loaded 6-month sample budget.");break}case"reset-blank":{let o=this.cloneState(),e=this.state.settings.theme,a=this.state.settings.currency;this.state=U(this.state.settings.activeMonth),this.state.settings.theme=e,this.state.settings.currency=a,this.persist(),this.showToast("Workspace reset to blank slate.","ok",o);break}case"delete-tx":{let o=this.state.transactions.find(a=>a.id===n);if(!o)return;let e=this.cloneState();this.state.transactions=this.state.transactions.filter(a=>a.id!==n),this.persist(),this.showToast(`Deleted "${o.description}".`,"ok",e);break}case"delete-envelope":{let o=this.state.envelopes.find(a=>a.id===n);if(!o)return;let e=this.cloneState();this.state.envelopes=this.state.envelopes.filter(a=>a.id!==n),this.persist(),this.showToast(`Removed envelope "${o.name}".`,"ok",e);break}case"toggle-rollover":this.state.envelopes=this.state.envelopes.map(o=>o.id===n?{...o,rollover:!o.rollover}:o),this.persist(),this.render();break;case"post-recurring":{let o=wt(this.state.recurringTemplates,this.state.settings.activeMonth);if(o.createdTransactions.length===0){this.showToast("All active recurring items are already posted for this month.");return}this.state.transactions=[...o.createdTransactions,...this.state.transactions],this.state.recurringTemplates=o.updatedTemplates,this.persist(),this.showToast(`Posted ${o.createdTransactions.length} recurring transaction(s).`);break}case"delete-recurring":{let o=this.state.recurringTemplates.find(a=>a.id===n);if(!o)return;let e=this.cloneState();this.state.recurringTemplates=this.state.recurringTemplates.filter(a=>a.id!==n),this.persist(),this.showToast(`Removed recurring template "${o.name}".`,"ok",e);break}case"delete-debt":{let o=this.state.debts.find(a=>a.id===n);if(!o)return;let e=this.cloneState();this.state.debts=this.state.debts.filter(a=>a.id!==n),this.persist(),this.showToast(`Removed debt "${o.name}".`,"ok",e);break}case"delete-goal":{let o=this.state.goals.find(a=>a.id===n);if(!o)return;let e=this.cloneState();this.state.goals=this.state.goals.filter(a=>a.id!==n),this.persist(),this.showToast(`Removed goal "${o.name}".`,"ok",e);break}case"clear-filters":this.filters={search:"",category:"",type:"all",monthScope:"active",tag:""},this.render();break;case"export-csv":{let o=yt(this.state.transactions,this.state.envelopes);ot(`ledgermatrix-transactions-${this.state.settings.activeMonth}.csv`,o,"text/csv;charset=utf-8"),this.showToast("Exported transactions CSV.");break}case"export-json":{let o=JSON.stringify(this.state,null,2);ot(`ledgermatrix-backup-${this.state.settings.activeMonth}.json`,o,"application/json"),this.showToast("Exported plain JSON workspace backup.");break}case"export-encrypted":{let o=this.root.querySelector("#backup-passphrase"),e=o?.value.trim()||"";if(e.length<4){this.showToast("Enter a passphrase (at least 4 characters) to encrypt.","err");return}try{let a=await xt(this.state,e);ot(`ledgermatrix-encrypted-${this.state.settings.activeMonth}.json`,a,"application/json"),o&&(o.value=""),this.showToast("Exported AES-256-GCM encrypted workspace backup.")}catch(a){this.showToast(a.message,"err")}break}case"confirm-csv-import":{if(!this.csvWizard)return;let o=this.state.envelopes[0]?.id||"groceries",e=ft(this.csvWizard.rows,this.csvWizard.mapping,this.state.envelopes,{hasHeader:this.csvWizard.hasHeader,fallbackCategoryId:o});this.state.transactions=[...e.transactions,...this.state.transactions],this.csvWizard=null,this.persist(),this.showToast(`Imported ${e.transactions.length} transactions (${e.skippedRows} skipped).`);break}case"cancel-csv-import":this.csvWizard=null,this.render();break}}handleInputChange(t,s,n){let o=s.value,e=s instanceof HTMLInputElement&&s.type!=="range"?s.selectionStart:null;switch(t){case"currency-select":this.state.settings.currency=o,this.persist(),this.render();return;case"filter-search":this.filters.search=o,this.renderWithFocusPreservation(n?t:void 0,e);return;case"filter-category":this.filters.category=o,this.render();return;case"filter-type":this.filters.type=o,this.render();return;case"filter-scope":this.filters.monthScope=o,this.render();return;case"filter-tag":this.filters.tag=o,this.renderWithFocusPreservation(n?t:void 0,e);return;case"envelope-budget":{let a=s.dataset.id;if(!a)return;let r=Math.max(0,R(o)),l=this.state.settings.activeMonth;this.state.envelopes=this.state.envelopes.map(c=>c.id!==a?c:{...c,monthlyBudgetCents:r,monthlyOverrides:{...c.monthlyOverrides??{},[l]:r}}),this.persist(),this.render();return}case"extra-debt-slider":this.state.settings.extraDebtPaymentCents=Math.max(0,Math.round(Number(o)*100)),this.persist(),this.renderWithFocusPreservation(n?t:void 0,null);return;case"forecast-savings-rate":this.state.forecast.savingsRatePct=Number(o),this.persist(),this.renderWithFocusPreservation(n?t:void 0,null);return;case"forecast-return-rate":this.state.forecast.annualReturnPct=Number(o),this.persist(),this.renderWithFocusPreservation(n?t:void 0,null);return;case"forecast-invest-alloc":this.state.forecast.investmentAllocationPct=Number(o),this.persist(),this.renderWithFocusPreservation(n?t:void 0,null);return;case"forecast-cash":this.state.forecast.liquidCashCents=Math.max(0,R(o)),this.persist(),this.render();return;case"forecast-invest":this.state.forecast.investmentBalanceCents=Math.max(0,R(o)),this.persist(),this.render();return;case"forecast-runway-target":this.state.forecast.targetRunwayMonths=Math.max(1,Number(o)||6),this.persist(),this.render();return;case"csv-map-date":case"csv-map-desc":case"csv-map-amount":case"csv-map-debit":case"csv-map-credit":case"csv-map-category":case"csv-map-type":if(this.csvWizard){let a=Number(o);t==="csv-map-date"&&(this.csvWizard.mapping.dateCol=a),t==="csv-map-desc"&&(this.csvWizard.mapping.descriptionCol=a),t==="csv-map-amount"&&(this.csvWizard.mapping.amountCol=a),t==="csv-map-debit"&&(this.csvWizard.mapping.debitCol=a),t==="csv-map-credit"&&(this.csvWizard.mapping.creditCol=a),t==="csv-map-category"&&(this.csvWizard.mapping.categoryCol=a),t==="csv-map-type"&&(this.csvWizard.mapping.typeCol=a),this.render()}return}}async handleFormSubmit(t,s){let n=new FormData(s),o=e=>String(n.get(e)||"").trim();if(t==="add-tx"||t==="modal-tx"){let e=Math.abs(R(o("amount")));if(e<=0){this.showToast("Amount must be greater than zero.","err");return}let a=o("type")==="income"?"income":"expense",r=o("editingId"),l={id:r||`tx_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,date:o("date")||`${this.state.settings.activeMonth}-15`,description:o("description")||"Untitled Transaction",amountCents:e,type:a,categoryId:a==="income"?"income":o("categoryId")||this.state.envelopes[0]?.id||"groceries",tags:o("tags").split(",").map(c=>c.trim()).filter(Boolean),notes:o("notes")||void 0};r?this.state.transactions=this.state.transactions.map(c=>c.id===r?l:c):this.state.transactions=[l,...this.state.transactions],this.txModal={open:!1,editingId:null},this.persist(),s.reset(),this.showToast(r?"Transaction updated.":"Transaction added.");return}if(t==="add-envelope"){let e=o("name");if(!e)return;let a={id:`env_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,name:e,color:o("color")||"#10b981",monthlyBudgetCents:Math.max(0,R(o("budget"))),rollover:n.get("rollover")==="on",essential:n.get("essential")==="on"};this.state.envelopes=[...this.state.envelopes,a],this.persist(),s.reset(),this.showToast(`Created envelope "${e}".`);return}if(t==="add-recurring"){let e=o("name"),a=Math.abs(R(o("amount")));if(!e||a<=0)return;let r=o("type")==="income"?"income":"expense",l={id:`rec_${Date.now()}`,name:e,amountCents:a,type:r,categoryId:r==="income"?"income":o("categoryId")||this.state.envelopes[0]?.id||"housing",dayOfMonth:Math.max(1,Math.min(28,Number(o("day"))||1)),tags:o("tags").split(",").map(c=>c.trim()).filter(Boolean),active:!0,postedMonths:[]};this.state.recurringTemplates=[...this.state.recurringTemplates,l],this.persist(),s.reset(),this.showToast(`Added recurring template "${e}".`);return}if(t==="add-debt"){let e=o("name"),a=Math.abs(R(o("balance"))),r=Math.abs(R(o("minPayment"))),l=Math.max(0,Number.parseFloat(o("apr"))||0);if(!e||a<=0)return;let c={id:`debt_${Date.now()}`,name:e,balanceCents:a,apr:l,minPaymentCents:r};this.state.debts=[...this.state.debts,c],this.persist(),s.reset(),this.showToast(`Added debt account "${e}".`);return}if(t==="add-goal"){let e=o("name"),a=Math.abs(R(o("target")));if(!e||a<=0)return;let r={id:`goal_${Date.now()}`,name:e,targetCents:a,currentCents:Math.max(0,R(o("current"))),monthlyContributionCents:Math.max(0,R(o("monthly"))),color:o("color")||"#22d3ee"};this.state.goals=[...this.state.goals,r],this.persist(),s.reset(),this.showToast(`Added savings goal "${e}".`)}}async handleCsvFileUpload(t){let s=await t.text(),n=vt(s);if(n.length===0){this.showToast("CSV file appears empty.","err");return}let o=bt(n[0]||[]);this.csvWizard={rows:n,hasHeader:!0,mapping:o,fileName:t.name},this.render()}async handleBackupFileUpload(t){let s=await t.text();try{let n;if($t(s)){let e=this.root.querySelector("#restore-passphrase")?.value.trim()||"";if(!e){this.showToast("This backup is encrypted. Enter its passphrase first, then re-select the file.","err");return}n=await Mt(s,e)}else n=st(s);this.state=n,this.applyTheme(),this.persist(),this.showToast("Workspace restored from backup.")}catch(n){this.showToast(n.message,"err")}}render(){let t=this.state.settings.currency,s=this.state.settings.theme,n=this.state.settings.activeMonth,o=ct(n,this.state.envelopes,this.state.transactions),e=[{id:"overview",label:"Overview"},{id:"budget",label:"Budget Envelopes"},{id:"transactions",label:`Transactions (${this.state.transactions.length})`},{id:"debt",label:"Debt Simulator"},{id:"forecast",label:"Forecast & Goals"},{id:"data",label:"Import & Backup"}],a="";this.activeTab==="overview"?a=this.renderOverviewTab(o):this.activeTab==="budget"?a=this.renderBudgetTab(o):this.activeTab==="transactions"?a=this.renderTransactionsTab():this.activeTab==="debt"?a=this.renderDebtTab():this.activeTab==="forecast"?a=this.renderForecastTab(o):this.activeTab==="data"&&(a=this.renderDataTab()),this.root.innerHTML=`
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand">
            <div class="brand-mark">LM</div>
            <div>
              <div class="brand-title">LedgerMatrix</div>
              <span class="brand-sub">100% Local-First Personal Finance</span>
            </div>
          </div>
          <div class="topbar-controls">
            <div class="month-switcher">
              <button type="button" class="btn btn-ghost btn-icon" data-action="prev-month" title="Previous Month" aria-label="Previous Month">&larr;</button>
              <span class="month-label tabular">${d(F(n,!0))}</span>
              <button type="button" class="btn btn-ghost btn-icon" data-action="next-month" title="Next Month" aria-label="Next Month">&rarr;</button>
            </div>
            <select class="compact-select" data-bind="currency-select" aria-label="Currency">
              ${rt.map(r=>`<option value="${r.code}" ${r.code===t?"selected":""}>${d(r.label)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm" data-action="toggle-theme" title="Toggle Dark/Light Theme">
              ${s==="dark"?"&#9728; Light":"&#9790; Dark"}
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-tx-modal" title="Quick-add transaction (Shortcut: N)">
              + Transaction <kbd>N</kbd>
            </button>
          </div>
        </div>
        <nav class="nav-tabs" aria-label="Primary Navigation">
          ${e.map(r=>`<button type="button" class="nav-tab ${this.activeTab===r.id?"is-active":""}" data-tab="${r.id}">${d(r.label)}</button>`).join("")}
        </nav>
      </header>

      <main class="main-container">
        ${a}
      </main>

      ${this.txModal.open?this.renderTxModal():""}

      <footer class="footer">
        LedgerMatrix &bull; Press <kbd>N</kbd> to add a transaction, <kbd>/</kbd> to search &bull; 100% Private In-Browser Storage (${d(t)})
      </footer>
    `}renderToast(){if(!this.toast){this.toastEl.innerHTML="";return}this.toastEl.innerHTML=`
      <div class="toast ${this.toast.tone==="err"?"is-error":""}">
        <span class="toast-message">${d(this.toast.message)}</span>
        <div class="toast-actions">
          ${this.toast.undoSnapshot?'<button type="button" class="btn btn-primary btn-sm" data-action="undo-toast">Undo</button>':""}
          <button type="button" class="toast-close" data-action="dismiss-toast" aria-label="Dismiss notification">&times;</button>
        </div>
      </div>
    `}renderTxModal(){let t=this.txModal.editingId&&this.state.transactions.find(o=>o.id===this.txModal.editingId)||null,s=t?.date||`${this.state.settings.activeMonth}-15`,n=t?.type??this.txModal.defaultType??"expense";return`
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="${t?"Edit Transaction":"Quick-Add Transaction"}">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 class="card-title">${t?"Edit Transaction":"Quick-Add Transaction"}</h2>
              <p class="card-subtitle">Press Esc to close anytime</p>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="close-tx-modal">&times;</button>
          </div>
          <form data-form="modal-tx">
            <input type="hidden" name="editingId" value="${d(t?.id||"")}" />
            <div class="form-grid">
              <div class="field" style="grid-column:1 / -1;">
                <label for="modal-tx-desc">Description / Merchant</label>
                <input id="modal-tx-desc" name="description" value="${d(t?.description||"")}" placeholder="Trader Joe's, Rent, Bi-Weekly Salary..." required />
              </div>
              <div class="field">
                <label>Amount</label>
                <input name="amount" value="${t?d(j(t.amountCents)):""}" placeholder="45.50" required />
              </div>
              <div class="field">
                <label>Type</label>
                <select name="type">
                  <option value="expense" ${n!=="income"?"selected":""}>Expense</option>
                  <option value="income" ${n==="income"?"selected":""}>Income</option>
                </select>
              </div>
              <div class="field">
                <label>Date</label>
                <input name="date" type="date" value="${d(s)}" required />
              </div>
              <div class="field">
                <label>Envelope Category</label>
                <select name="categoryId">
                  ${this.state.envelopes.map(o=>`<option value="${d(o.id)}" ${t?.categoryId===o.id?"selected":""}>${d(o.name)}</option>`).join("")}
                </select>
              </div>
              <div class="field" style="grid-column:1 / -1;">
                <label>Tags (comma-separated)</label>
                <input name="tags" value="${d(t?.tags.join(", ")||"")}" placeholder="groceries, recurring, work" />
              </div>
              <div class="field" style="grid-column:1 / -1;">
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
    `}renderOverviewTab(t){let s=this.state.settings.currency,n=this.state.settings.activeMonth,o=this.state.transactions.length===0,e=dt(this.state.transactions,n,6),a=pt(n,this.state.envelopes,this.state.transactions),r=A(this.state.debts.map(T=>T.balanceCents)),l=this.state.forecast.liquidCashCents+this.state.forecast.investmentBalanceCents,c=l-r,p=Z(this.state.forecast.liquidCashCents,t.essentialSpendCents,this.state.forecast.targetRunwayMonths),m=p.monthlyEssentialExpensesCents>0,u=t.incomeCents>0||t.totalBudgetedCents>0||t.totalExpenseCents>0,g=t.readyToAssignCents<0?"text-rose":t.readyToAssignCents===0?u?"text-emerald":"":"text-cyan",M=t.netCashFlowCents<0?"text-rose":t.netCashFlowCents>0?"text-emerald":"",C=m?`${p.runwayMonths.toFixed(1)} mo`:"\u2014",x=m?p.status==="strong"?"text-emerald":p.status==="building"?"text-amber":"text-rose":"text-muted",$=t.envelopeSummaries.filter(T=>T.status==="overspent"),f=t.envelopeSummaries.some(T=>T.budgetedCents>0||T.spentCents>0||T.rolloverCents!==0);return`
      ${o?`
        <section class="onboarding-hero">
          <div class="onboarding-copy">
            <span class="onboarding-eyebrow">100% Private &bull; Runs Entirely in Your Browser</span>
            <h1>Welcome to LedgerMatrix</h1>
            <p>
              Your data stays 100% in your browser \u2014 no bank logins, no cloud accounts, zero tracking.
              Load a realistic 6-month sample budget to explore every chart, or add your first income transaction.
            </p>
          </div>
          <div class="onboarding-actions">
            <button type="button" class="btn btn-primary btn-lg" data-action="load-demo">Load 6-Month Sample Budget</button>
            <button type="button" class="btn btn-lg" data-action="open-tx-modal-income">+ Add First Income</button>
            <button type="button" class="btn btn-lg" data-tab="data">Import Bank CSV</button>
          </div>
        </section>
      `:""}
      <section class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Ready to Assign</div>
          <div class="kpi-value tabular ${g}">${d(b(t.readyToAssignCents,s))}</div>
          <div class="kpi-meta">${u?`Income ${d(b(t.incomeCents,s))} &minus; Assigned ${d(b(t.totalBudgetedCents,s))}`:"Add income or set envelope budgets"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Monthly Net Cash Flow</div>
          <div class="kpi-value tabular ${M}">${d(t.netCashFlowCents===0?b(0,s):b(t.netCashFlowCents,s,{signed:!0}))}</div>
          <div class="kpi-meta">${t.incomeCents>0||t.totalExpenseCents>0?`Savings rate: ${t.savingsRatePct.toFixed(1)}% &bull; Spent ${d(b(t.totalExpenseCents,s))}`:"No transactions recorded this month"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Estimated Net Worth</div>
          <div class="kpi-value tabular ${c>0?"text-emerald":c<0?"text-rose":""}">${d(b(c,s))}</div>
          <div class="kpi-meta">${l>0||r>0?`Assets ${d(b(l,s))} &minus; Debt ${d(b(r,s))}`:"Set cash, investments & debts to track"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Emergency Runway</div>
          <div class="kpi-value tabular ${x}">${d(C)}</div>
          <div class="kpi-meta">${m?`Target: ${p.targetRunwayMonths} mo &bull; Essentials ${d(b(p.monthlyEssentialExpensesCents,s))}/mo`:`No data yet &bull; Target: ${p.targetRunwayMonths} mo`}</div>
        </div>
      </section>

      <section class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">6-Month Cash Flow</h2>
              <p class="card-subtitle">Income vs Expenses & Net Savings trajectory</p>
            </div>
          </div>
          ${At(e,s)}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Spending Breakdown</h2>
              <p class="card-subtitle">Click any slice or category to filter transactions</p>
            </div>
          </div>
          ${It(a,s,this.filters.category)}
        </div>
      </section>

      <section class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Envelope Health Snapshot</h2>
              <p class="card-subtitle">${f?$.length>0?`${$.length} overspent alert(s)`:"All envelopes within target":"No monthly envelope budgets assigned yet"}</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="budget">Manage Envelopes</button>
          </div>
          ${f?`
                <div class="envelope-list">
                  ${t.envelopeSummaries.slice(0,5).map(T=>`
                      <div class="snapshot-envelope-row">
                        <div class="snapshot-envelope-head">
                          <span class="snapshot-envelope-label"><i class="dot" style="background:${d(T.envelope.color)}"></i>${d(T.envelope.name)}</span>
                          <span class="tabular snapshot-envelope-nums">
                            <strong>${d(b(T.spentCents,s))}</strong>
                            <span class="text-muted">/ ${d(b(T.budgetedCents+T.rolloverCents,s))}</span>
                          </span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill ${T.status}" style="width:${Math.min(100,T.utilizationPct)}%"></div>
                        </div>
                      </div>
                    `).join("")}
                </div>
              `:'<div class="chart-empty">Set your monthly envelope targets in <strong>Budget Envelopes</strong> or load the 6-month sample budget.</div>'}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Recent Transactions</h2>
              <p class="card-subtitle">Latest activity in ${d(F(n,!0))}</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="transactions">View All</button>
          </div>
          ${this.renderMiniTransactionsTable(n)}
        </div>
      </section>
    `}renderMiniTransactionsTable(t){let s=this.state.settings.currency,n=new Map(this.state.envelopes.map(e=>[e.id,e])),o=this.state.transactions.filter(e=>H(e.date)===t).sort((e,a)=>a.date.localeCompare(e.date)).slice(0,6);return o.length===0?`<div class="chart-empty">No transactions in ${d(F(t,!0))}.</div>`:`
      <div class="table-wrap">
        <table class="data-table">
          <tbody>
            ${o.map(e=>{let a=n.get(e.categoryId);return`
                  <tr>
                    <td class="tabular text-muted" style="white-space:nowrap">${d(e.date)}</td>
                    <td>
                      <div style="font-weight:600">${d(e.description)}</div>
                      <small class="text-muted">${d(e.type==="income"?"Income":a?.name||e.categoryId)}</small>
                    </td>
                    <td class="tabular" style="text-align:right;font-weight:700">
                      <span class="${e.type==="income"?"text-emerald":""}">
                        ${e.type==="income"?"+":"-"}${d(b(e.amountCents,s))}
                      </span>
                    </td>
                  </tr>
                `}).join("")}
          </tbody>
        </table>
      </div>
    `}renderBudgetTab(t){let s=this.state.settings.currency,n=at(this.state.recurringTemplates,this.state.settings.activeMonth),o=t.readyToAssignCents<0?"is-overspent":t.readyToAssignCents===0?"is-balanced":"is-ready";return`
      <div class="card" style="margin-bottom:20px;">
        <div class="budget-hero-header">
          <div>
            <h2 class="card-title">Zero-Based Monthly Allocation</h2>
            <p class="card-subtitle">Give every dollar of income a job until Ready to Assign reaches zero.</p>
          </div>
          <div class="budget-hero-actions">
            ${n>0?`<button type="button" class="btn btn-primary" data-action="post-recurring">Post ${n} Recurring Bill${n===1?"":"s"}</button>`:this.state.recurringTemplates.length>0?'<span class="badge badge-healthy">All Recurring Posted</span>':'<button type="button" class="btn btn-sm" data-tab="transactions">Set Up Recurring Bills</button>'}
          </div>
        </div>

        <div class="budget-summary-strip">
          <div class="budget-metric">
            <small>Monthly Income</small>
            <strong class="tabular">${d(b(t.incomeCents,s))}</strong>
          </div>
          <div class="budget-metric">
            <small>Total Assigned</small>
            <strong class="tabular">${d(b(t.totalBudgetedCents,s))}</strong>
          </div>
          <div class="budget-metric">
            <small>Total Spent</small>
            <strong class="tabular">${d(b(t.totalExpenseCents,s))}</strong>
          </div>
          <div class="budget-metric budget-metric-rta ${o}">
            <small>Ready to Assign</small>
            <strong class="tabular">${d(b(t.readyToAssignCents,s))}</strong>
          </div>
        </div>

        <div class="envelope-list">
          ${t.envelopeSummaries.map(e=>{let a=e.budgetedCents+e.rolloverCents,r=a===0&&e.spentCents===0?"Unassigned":e.status==="overspent"?"Overspent":e.status==="warning"?"Near Limit":"On Track",l=a===0&&e.spentCents===0?"badge-neutral":`badge-${e.status}`;return`
                <div class="envelope-card">
                  <div class="envelope-row-top">
                    <div class="envelope-name">
                      <i class="dot" style="background:${d(e.envelope.color)}"></i>
                      <span>${d(e.envelope.name)}</span>
                      <span class="badge ${l}">${r}</span>
                      ${e.envelope.essential?'<span class="badge badge-neutral">Essential</span>':""}
                    </div>
                    <div class="envelope-controls">
                      <label class="inline-budget-label">
                        <span>Budget</span>
                        <input
                          type="text"
                          class="inline-budget-input tabular"
                          data-bind="envelope-budget"
                          data-id="${d(e.envelope.id)}"
                          value="${d(j(e.budgetedCents))}"
                          aria-label="Monthly budget for ${d(e.envelope.name)}"
                        />
                      </label>
                      <button type="button" class="btn btn-sm ${e.envelope.rollover?"is-toggle-on":""}" data-action="toggle-rollover" data-id="${d(e.envelope.id)}">
                        Rollover: ${e.envelope.rollover?"ON":"OFF"}
                      </button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-envelope" data-id="${d(e.envelope.id)}">Remove</button>
                    </div>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${e.status}" style="width:${Math.min(100,e.utilizationPct)}%"></div>
                  </div>
                  <div class="envelope-meta tabular">
                    <span>Spent: <strong>${d(b(e.spentCents,s))}</strong></span>
                    <span>Rollover: <strong>${d(b(e.rolloverCents,s,{signed:!0}))}</strong></span>
                    <span>Pool: <strong>${d(b(a,s))}</strong></span>
                    <span class="${e.availableCents<0?"text-rose":e.availableCents>0?"text-emerald":"text-muted"}">
                      Available: <strong>${d(b(e.availableCents,s))}</strong>
                    </span>
                    <span class="envelope-util">${e.utilizationPct.toFixed(0)}% used</span>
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
    `}renderTransactionsTab(){let t=this.state.settings.currency,s=this.state.settings.activeMonth,n=new Map(this.state.envelopes.map(a=>[a.id,a])),o=this.state.transactions.filter(a=>{if(this.filters.monthScope==="active"&&H(a.date)!==s||this.filters.type!=="all"&&a.type!==this.filters.type||this.filters.category&&a.categoryId!==this.filters.category||this.filters.tag&&!a.tags.some(r=>r.toLowerCase().includes(this.filters.tag.toLowerCase())))return!1;if(this.filters.search){let r=this.filters.search.toLowerCase(),l=n.get(a.categoryId)?.name.toLowerCase()||"";if(!(a.description.toLowerCase().includes(r)||l.includes(r)||a.tags.some(p=>p.toLowerCase().includes(r))))return!1}return!0}).sort((a,r)=>r.date.localeCompare(a.date)),e=at(this.state.recurringTemplates,s);return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Transaction Ledger</h2>
            <p class="card-subtitle">Showing ${o.length} matching transaction(s)</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" data-action="open-tx-modal">+ Quick Add <kbd>N</kbd></button>
            <button type="button" class="btn btn-sm" data-action="clear-filters">Reset Filters</button>
          </div>
        </div>

        <div class="filter-bar">
          <input placeholder="Search merchant, category, tag... (/)" value="${d(this.filters.search)}" data-bind="filter-search" />
          <select data-bind="filter-category">
            <option value="">All Categories</option>
            <option value="income" ${this.filters.category==="income"?"selected":""}>Income</option>
            ${this.state.envelopes.map(a=>`<option value="${d(a.id)}" ${this.filters.category===a.id?"selected":""}>${d(a.name)}</option>`).join("")}
          </select>
          <select data-bind="filter-type">
            <option value="all" ${this.filters.type==="all"?"selected":""}>All Types</option>
            <option value="expense" ${this.filters.type==="expense"?"selected":""}>Expenses Only</option>
            <option value="income" ${this.filters.type==="income"?"selected":""}>Income Only</option>
          </select>
          <select data-bind="filter-scope">
            <option value="active" ${this.filters.monthScope==="active"?"selected":""}>Active Month (${d(F(s,!0))})</option>
            <option value="all" ${this.filters.monthScope==="all"?"selected":""}>All Months</option>
          </select>
          <input placeholder="Filter tag..." value="${d(this.filters.tag)}" data-bind="filter-tag" />
        </div>

        ${o.length===0?'<div class="chart-empty">No transactions match the active filters. Press <kbd>N</kbd> to add one.</div>':`
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Tags</th>
                      <th style="text-align:right">Amount</th>
                      <th style="text-align:right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${o.map(a=>{let r=n.get(a.categoryId);return`
                          <tr>
                            <td class="tabular text-muted" style="white-space:nowrap">${d(a.date)}</td>
                            <td style="font-weight:600">${d(a.description)}</td>
                            <td>
                              ${a.type==="income"?'<span class="badge badge-healthy">Income</span>':`<span><i class="dot" style="background:${d(r?.color||"#64748b")}"></i>${d(r?.name||a.categoryId)}</span>`}
                            </td>
                            <td>${a.tags.map(l=>`<span class="tag-chip">#${d(l)}</span>`).join("")}</td>
                            <td class="tabular" style="text-align:right;font-weight:700;white-space:nowrap">
                              <span class="${a.type==="income"?"text-emerald":""}">
                                ${a.type==="income"?"+":"-"}${d(b(a.amountCents,t))}
                              </span>
                            </td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                <button type="button" class="btn btn-sm" data-action="edit-tx" data-id="${d(a.id)}">Edit</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-tx" data-id="${d(a.id)}">Delete</button>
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
            <h2 class="card-title">Recurring Bills & Income Templates</h2>
            <p class="card-subtitle">Post recurring monthly templates with a single click (duplicate-protected per month).</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="post-recurring">
            Post Recurring for ${d(F(s,!0))} (${e} pending)
          </button>
        </div>

        ${this.state.recurringTemplates.length>0?`
              <div class="table-wrap" style="margin-bottom:16px;">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Template</th>
                      <th>Day</th>
                      <th>Type / Category</th>
                      <th style="text-align:right">Amount</th>
                      <th>Status (${d(s)})</th>
                      <th style="text-align:right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${this.state.recurringTemplates.map(a=>{let r=a.postedMonths.includes(s);return`
                          <tr>
                            <td style="font-weight:600">${d(a.name)}</td>
                            <td class="tabular">Day ${a.dayOfMonth}</td>
                            <td>${d(a.type==="income"?"Income":n.get(a.categoryId)?.name||a.categoryId)}</td>
                            <td class="tabular" style="text-align:right;font-weight:700">${d(b(a.amountCents,t))}</td>
                            <td><span class="badge ${r?"badge-healthy":"badge-warning"}">${r?"Posted":"Pending"}</span></td>
                            <td style="text-align:right"><button type="button" class="btn btn-danger btn-sm" data-action="delete-recurring" data-id="${d(a.id)}">Remove</button></td>
                          </tr>
                        `}).join("")}
                  </tbody>
                </table>
              </div>
            `:""}

        <form data-form="add-recurring" class="form-grid">
          <div class="field"><label>Template Name</label><input name="name" placeholder="Rent / Payroll / Netflix" required /></div>
          <div class="field"><label>Amount</label><input name="amount" placeholder="1200.00" required /></div>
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
              ${this.state.envelopes.map(a=>`<option value="${d(a.id)}">${d(a.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Day of Month (1-28)</label><input name="day" type="number" min="1" max="28" value="1" required /></div>
          <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn">Add Template</button></div>
        </form>
      </div>
    `}renderDebtTab(){let t=this.state.settings.currency,s=Math.round(this.state.settings.extraDebtPaymentCents/100),n=ht(this.state.debts,this.state.settings.extraDebtPaymentCents,this.state.settings.activeMonth),o=this.state.debts.length>0,e=Math.max(0,n.interestSavedWithAvalancheCents),a=Math.max(0,n.monthsSavedWithAvalanche),r=o&&!n.avalanche.unpayable&&!n.snowball.unpayable?e>0||a>0?`
          <div class="avalanche-highlight">
            <div class="avalanche-highlight-badge">Recommended Strategy</div>
            <div class="avalanche-highlight-headline tabular">
              Avalanche saves <strong>${d(b(e,t))}</strong> in interest${a>0?` &amp; finishes <strong>${a} ${a===1?"month":"months"} faster</strong>`:" on the same payoff timeline"}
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
        `:"",l=o&&n.avalanche.payoffOrder.length>1?`
          <div class="payoff-order-grid">
            <div class="payoff-order-box">
              <div class="payoff-order-title"><i class="dot" style="background:var(--accent-emerald)"></i>Avalanche Payoff Order</div>
              <ol class="payoff-order-list">
                ${n.avalanche.payoffOrder.map(c=>`<li><span>${d(c.name)}</span><strong class="tabular">Mo ${c.payoffMonthIndex} (${d(F(c.payoffDate,!0))})</strong></li>`).join("")}
              </ol>
            </div>
            <div class="payoff-order-box">
              <div class="payoff-order-title"><i class="dot" style="background:var(--accent-amber)"></i>Snowball Payoff Order</div>
              <ol class="payoff-order-list">
                ${n.snowball.payoffOrder.map(c=>`<li><span>${d(c.name)}</span><strong class="tabular">Mo ${c.payoffMonthIndex} (${d(F(c.payoffDate,!0))})</strong></li>`).join("")}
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
          <strong class="tabular text-emerald">${d(b(this.state.settings.extraDebtPaymentCents,t))}/mo</strong>
        </div>
        <input type="range" min="0" max="2500" step="25" value="${s}" data-bind="extra-debt-slider" />

        ${r}

        <div class="pill-summary">
          <div class="stat-pill">
            <small>Avalanche Payoff (Highest APR First)</small>
            <strong class="tabular text-emerald">${o?n.avalanche.unpayable?"Unpayable":`${n.avalanche.monthsToPayoff} mo (${F(n.avalanche.payoffDate,!0)})`:"\u2014"}</strong>
            <div class="kpi-meta tabular">Total interest: ${d(b(n.avalanche.totalInterestCents,t))}</div>
          </div>
          <div class="stat-pill">
            <small>Snowball Payoff (Smallest First)</small>
            <strong class="tabular text-amber">${o?n.snowball.unpayable?"Unpayable":`${n.snowball.monthsToPayoff} mo (${F(n.snowball.payoffDate,!0)})`:"\u2014"}</strong>
            <div class="kpi-meta tabular">Total interest: ${d(b(n.snowball.totalInterestCents,t))}</div>
          </div>
          <div class="stat-pill">
            <small>Total Debt Balance</small>
            <strong class="tabular">${d(b(n.avalanche.initialDebtCents,t))}</strong>
            <div class="kpi-meta tabular">${this.state.debts.length} active account${this.state.debts.length===1?"":"s"}</div>
          </div>
        </div>

        <div style="margin-top:18px;">
          ${Dt(n,t)}
        </div>

        ${l}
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
                            <td class="tabular" style="text-align:right">${d(b(c.balanceCents,t))}</td>
                            <td class="tabular" style="text-align:right">${c.apr.toFixed(2)}%</td>
                            <td class="tabular" style="text-align:right">${d(b(c.minPaymentCents,t))}</td>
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
    `}renderForecastTab(t){let s=this.state.settings.currency,n=t.incomeCents,o=mt({startMonth:this.state.settings.activeMonth,monthlyIncomeCents:n,assumptions:this.state.forecast,debts:this.state.debts,extraDebtPaymentCents:this.state.settings.extraDebtPaymentCents,horizonMonths:12}),e=o[0],a=o[o.length-1],r=a.netWorthCents-e.netWorthCents,l=Z(this.state.forecast.liquidCashCents,t.essentialSpendCents,this.state.forecast.targetRunwayMonths),c=l.monthlyEssentialExpensesCents>0;return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">12-Month Net-Worth & Savings Runway Forecast</h2>
            <p class="card-subtitle">${n>0?`Compounding model based on ${d(b(n,s))}/mo active income, expected return, and debt payoff.`:"Add an income transaction or set cash & investment balances below to model your 12-month trajectory."}</p>
          </div>
          <span class="badge ${r>0?"badge-healthy":"badge-neutral"} tabular">12-Mo Change: ${d(r===0?b(0,s):b(r,s,{signed:!0}))}</span>
        </div>

        <div class="three-col-grid" style="margin-bottom:16px;">
          <div>
            <div class="slider-row"><span>Savings Rate</span><strong class="tabular text-emerald">${this.state.forecast.savingsRatePct}%</strong></div>
            <input type="range" min="0" max="80" step="1" value="${this.state.forecast.savingsRatePct}" data-bind="forecast-savings-rate" />
          </div>
          <div>
            <div class="slider-row"><span>Annual Investment Return</span><strong class="tabular text-cyan">${this.state.forecast.annualReturnPct.toFixed(1)}%</strong></div>
            <input type="range" min="0" max="15" step="0.5" value="${this.state.forecast.annualReturnPct}" data-bind="forecast-return-rate" />
          </div>
          <div>
            <div class="slider-row"><span>Invest vs Cash Split</span><strong class="tabular">${this.state.forecast.investmentAllocationPct}% Invested</strong></div>
            <input type="range" min="0" max="100" step="5" value="${this.state.forecast.investmentAllocationPct}" data-bind="forecast-invest-alloc" />
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:18px;">
          <div class="field">
            <label>Current Liquid Cash</label>
            <input value="${d(j(this.state.forecast.liquidCashCents))}" data-bind="forecast-cash" />
          </div>
          <div class="field">
            <label>Current Investment Portfolio</label>
            <input value="${d(j(this.state.forecast.investmentBalanceCents))}" data-bind="forecast-invest" />
          </div>
          <div class="field">
            <label>Target Emergency Runway (Months)</label>
            <input type="number" min="1" max="24" value="${this.state.forecast.targetRunwayMonths}" data-bind="forecast-runway-target" />
          </div>
        </div>

        ${Ft(o,s)}

        <div class="pill-summary">
          <div class="stat-pill"><small>Starting Net Worth</small><strong class="tabular">${d(b(e.netWorthCents,s))}</strong></div>
          <div class="stat-pill"><small>Projected 12-Mo Net Worth</small><strong class="tabular ${a.netWorthCents>0?"text-emerald":""}">${d(b(a.netWorthCents,s))}</strong></div>
          <div class="stat-pill"><small>Emergency Runway</small><strong class="tabular ${c?"":"text-muted"}">${c?`${l.runwayMonths.toFixed(1)} / ${l.targetRunwayMonths} mo`:"\u2014"}</strong></div>
          <div class="stat-pill"><small>Runway Gap</small><strong class="tabular ${c?"":"text-muted"}">${c?l.gapCents===0?"Funded!":d(b(l.gapCents,s)):"No data yet"}</strong></div>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Savings Goals Tracker</h2></div>
          <div class="envelope-list">
            ${this.state.goals.length===0?'<div class="chart-empty">Create savings goals to track milestones and ETA.</div>':this.state.goals.map(p=>{let m=gt(p);return`
                        <div class="envelope-card">
                          <div class="envelope-row-top">
                            <div class="envelope-name">
                              <i class="dot" style="background:${d(p.color)}"></i>
                              <span>${d(p.name)}</span>
                            </div>
                            <button type="button" class="btn btn-danger btn-sm" data-action="delete-goal" data-id="${d(p.id)}">Remove</button>
                          </div>
                          <div class="progress-track">
                            <div class="progress-fill healthy" style="width:${m.progressPct}%;background:${d(p.color)}"></div>
                          </div>
                          <div class="envelope-meta tabular">
                            <span><strong>${d(b(p.currentCents,s))}</strong> / ${d(b(p.targetCents,s))} (${m.progressPct.toFixed(1)}%)</span>
                            <span>+${d(b(p.monthlyContributionCents,s))}/mo</span>
                            <span>${m.monthsToTarget===0?"Completed!":m.monthsToTarget===null?"Set monthly contribution":`ETA: ${m.monthsToTarget} mo`}</span>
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
    `}renderDataTab(){let t=this.csvWizard?.rows[0]||[],s=this.csvWizard?this.csvWizard.rows.slice(1,5):[],n=(o,e=!1)=>`
      ${e?`<option value="-1" ${o===-1?"selected":""}>\u2014 None \u2014</option>`:""}
      ${t.map((a,r)=>`<option value="${r}" ${o===r?"selected":""}>Col ${r+1}: ${d(a)}</option>`).join("")}
    `;return`
      <div class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Smart Bank CSV Import</h2>
              <p class="card-subtitle">RFC-4180 compliant parser with automatic column detection & debit/credit support.</p>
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
                    <div class="field"><label>Date Column</label><select data-bind="csv-map-date">${n(this.csvWizard.mapping.dateCol)}</select></div>
                    <div class="field"><label>Description Column</label><select data-bind="csv-map-desc">${n(this.csvWizard.mapping.descriptionCol)}</select></div>
                    <div class="field"><label>Amount Column (Signed)</label><select data-bind="csv-map-amount">${n(this.csvWizard.mapping.amountCol,!0)}</select></div>
                    <div class="field"><label>Debit Column (Optional)</label><select data-bind="csv-map-debit">${n(this.csvWizard.mapping.debitCol,!0)}</select></div>
                    <div class="field"><label>Credit Column (Optional)</label><select data-bind="csv-map-credit">${n(this.csvWizard.mapping.creditCol,!0)}</select></div>
                    <div class="field"><label>Category Column (Optional)</label><select data-bind="csv-map-category">${n(this.csvWizard.mapping.categoryCol,!0)}</select></div>
                  </div>
                  ${s.length>0?`
                        <div class="table-wrap" style="margin-bottom:12px;">
                          <table class="data-table">
                            <thead><tr>${t.slice(0,6).map(o=>`<th>${d(o)}</th>`).join("")}</tr></thead>
                            <tbody>
                              ${s.map(o=>`<tr>${o.slice(0,6).map(e=>`<td>${d(e)}</td>`).join("")}</tr>`).join("")}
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
              <h2 class="card-title">Encrypted & Plain JSON Workspace Backup</h2>
              <p class="card-subtitle">Portable backups encrypted locally with Web Crypto AES-256-GCM + PBKDF2.</p>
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
            <button type="button" class="btn" data-action="load-demo">Load 6-Month Sample Budget</button>
            <button type="button" class="btn btn-danger" data-action="reset-blank">Reset to Blank Workspace</button>
          </div>
        </div>
      </div>
    `}};var Rt=document.getElementById("app");Rt&&new K(Rt);
//# sourceMappingURL=app.js.map
