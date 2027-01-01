var H={USD:{code:"USD",symbol:"$",label:"USD ($)",decimals:2},EUR:{code:"EUR",symbol:"\u20AC",label:"EUR (\u20AC)",decimals:2},GBP:{code:"GBP",symbol:"\xA3",label:"GBP (\xA3)",decimals:2},AUD:{code:"AUD",symbol:"A$",label:"AUD (A$)",decimals:2},JPY:{code:"JPY",symbol:"\xA5",label:"JPY (\xA5)",decimals:0}},K=Object.values(H);function x(o){return!Number.isFinite(o)||o===0?0:(o<0?-1:1)*Math.round((Math.abs(o)+Number.EPSILON)*100)}function u(o){if(!Number.isFinite(o))return 0;let t=Math.round(o);return t===0?0:t}function I(o){let t=0;for(let s of o)t+=u(s);return t===0?0:t}function L(o,t){if(!Number.isFinite(o)||!Number.isFinite(t)||o===0||t===0)return 0;let s=Math.round(t*1e3);return u(u(o)*s/12e5)}function A(o){let t=o.trim();if(!t)return 0;let s=/^\(.*\)$/.test(t),i=t.includes("-"),a=s||i,n=t.replace(/[^0-9.,]/g,"");if(!n)return 0;let e=n.lastIndexOf(","),r=n.lastIndexOf(".");e>r?n.length-e-1<=2?n=n.replace(/\./g,"").replace(",","."):n=n.replace(/,/g,""):n=n.replace(/,/g,"");let l=n.split("."),c=l[0]||"0",h="";l.length===2?h=l[1]||"":l.length>2&&(h=l.pop()||"",c=l.join(""));let f=Number.parseInt(c||"0",10);if(!Number.isFinite(f))return 0;let v=h.padEnd(3,"0"),m=Number.parseInt(v.slice(0,2),10)||0,y=(Number.parseInt(v.slice(2,3),10)||0)>=5?1:0,p=f*100+m+y;return p===0?0:a?-p:p}function b(o,t="USD",s={}){let i=H[t]||H.USD,a=u(o),n=a<0,r=Math.abs(a)/100,l;return s.compact&&r>=1e3?r>=1e6?l=`${(r/1e6).toFixed(2)}M`:l=`${(r/1e3).toFixed(1)}k`:i.decimals===0?l=Math.round(r).toLocaleString("en-US",{maximumFractionDigits:0}):l=r.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),`${n?"-":s.signed&&a>0?"+":""}${i.symbol}${l}`}function N(o,t){let s=u(o),i=u(t);return i<=0?s>0?100:0:Math.round(s/i*1e3)/10}function R(o){let t=u(o),s=t<0?"-":"",i=Math.abs(t),a=Math.floor(i/100),n=String(i%100).padStart(2,"0");return`${s}${a}.${n}`}var wt=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function z(){let o=new Date,t=o.getFullYear(),s=String(o.getMonth()+1).padStart(2,"0");return`${t}-${s}`}function W(o){return o.slice(0,7)}function E(o,t){let s=o.split("-"),i=Number.parseInt(s[0]||"2026",10),a=Number.parseInt(s[1]||"1",10)-1,n=new Date(Date.UTC(i,a+t,1)),e=n.getUTCFullYear(),r=String(n.getUTCMonth()+1).padStart(2,"0");return`${e}-${r}`}function D(o,t=!1){let s=o.split("-"),i=s[0]||"",a=Math.max(0,Math.min(11,(Number.parseInt(s[1]||"1",10)||1)-1)),n=wt[a]||"Jan";return t?`${n} ${i}`:n}function Tt(o,t){let s=[];for(let i=t-1;i>=0;i--)s.push(E(o,-i));return s}function Q(o,t){let s=o.monthlyOverrides?.[t];return typeof s=="number"&&Number.isFinite(s)?u(s):u(o.monthlyBudgetCents)}function St(o,t,s){if(!o.rollover)return 0;let i=null;for(let l of t){let c=W(l.date);c<s&&(!i||c<i)&&(i=c)}if(o.monthlyOverrides)for(let l of Object.keys(o.monthlyOverrides))l<s&&(!i||l<i)&&(i=l);if(!i)return 0;let a=new Map;for(let l of t){if(l.type!=="expense"||l.categoryId!==o.id)continue;let c=W(l.date);c<s&&a.set(c,u((a.get(c)??0)+l.amountCents))}let n=0,e=i,r=0;for(;e<s&&r<120;){let l=Q(o,e),c=a.get(e)??0;n=u(n+l-c),e=E(e,1),r++}return n}function kt(o,t){return o>t?"overspent":t>0&&o*100>=t*80?"warning":"healthy"}function X(o,t,s){let i=s.filter(m=>W(m.date)===o),a=I(i.filter(m=>m.type==="income").map(m=>m.amountCents)),n=I(i.filter(m=>m.type==="expense").map(m=>m.amountCents)),e=u(a-n),r=new Map;for(let m of i)m.type==="expense"&&r.set(m.categoryId,u((r.get(m.categoryId)??0)+m.amountCents));let l=t.map(m=>{let w=Q(m,o),y=St(m,s,o),p=r.get(m.id)??0,C=u(w+y),T=u(C-p),$=C>0?N(p,C):p>0?100:0,F=kt(p,C);return{envelope:m,budgetedCents:w,rolloverCents:y,spentCents:p,availableCents:T,utilizationPct:$,status:F}}),c=I(l.map(m=>m.budgetedCents)),h=u(a-c),f=I(l.filter(m=>m.envelope.essential).map(m=>Math.max(m.spentCents,m.budgetedCents))),v=a>0?Math.round(e/a*1e3)/10:0;return{month:o,incomeCents:a,totalExpenseCents:n,netCashFlowCents:e,totalBudgetedCents:c,readyToAssignCents:h,envelopeSummaries:l,essentialSpendCents:f,savingsRatePct:v}}function Z(o,t,s=6){let i=Tt(t,s),a=new Map;for(let n of i)a.set(n,{income:0,expense:0});for(let n of o){let e=W(n.date),r=a.get(e);r&&(n.type==="income"?r.income=u(r.income+n.amountCents):r.expense=u(r.expense+n.amountCents))}return i.map(n=>{let e=a.get(n)||{income:0,expense:0};return{month:n,label:D(n),incomeCents:e.income,expenseCents:e.expense,netCents:u(e.income-e.expense)}})}function tt(o,t,s){let i=new Map(t.map(r=>[r.id,r])),a=new Map;for(let r of s)r.type==="expense"&&W(r.date)===o&&a.set(r.categoryId,u((a.get(r.categoryId)??0)+r.amountCents));let n=I([...a.values()]);if(n<=0)return[];let e=[];for(let[r,l]of a.entries()){if(l<=0)continue;let c=i.get(r);e.push({categoryId:r,name:c?.name??"Uncategorized",color:c?.color??"#64748b",spentCents:l,sharePct:N(l,n)})}return e.sort((r,l)=>l.spentCents-r.spentCents)}var Pt=600;function It(o,t){return o.filter(s=>s.balanceCents>0).sort((s,i)=>t==="snowball"?s.balanceCents!==i.balanceCents?s.balanceCents-i.balanceCents:i.apr-s.apr:s.apr!==i.apr?i.apr-s.apr:s.balanceCents-i.balanceCents)}function U(o,t){return o<=0||t<=0?0:L(o,t)}function et(o,t,s,i){let a=o.filter(y=>u(y.balanceCents)>0),n=I(a.map(y=>y.balanceCents));if(a.length===0||n<=0)return{strategy:s,monthsToPayoff:0,payoffDate:i,totalInterestCents:0,totalPaidCents:0,initialDebtCents:0,unpayable:!1,schedule:[{monthIndex:0,monthLabel:D(i,!0),totalRemainingCents:0,interestPaidCents:0,principalPaidCents:0}],payoffOrder:[]};let e=a.map(y=>({id:y.id,name:y.name,balanceCents:u(y.balanceCents),apr:Math.max(0,y.apr),minPaymentCents:Math.max(0,u(y.minPaymentCents)),interestPaidCents:0,paidOffMonth:null})),r=u(I(e.map(y=>y.minPaymentCents))+Math.max(0,u(t))),l=[{monthIndex:0,monthLabel:D(i,!0),totalRemainingCents:n,interestPaidCents:0,principalPaidCents:0}],c=[],h=0,f=0,v=0,m=!1,w=0;for(;v<Pt;){let y=I(e.map(M=>M.balanceCents));if(y<=0)break;v++;let p=0,C=0;for(let M of e){if(M.balanceCents<=0)continue;let g=U(M.balanceCents,M.apr);M.balanceCents=u(M.balanceCents+g),M.interestPaidCents=u(M.interestPaidCents+g),p=u(p+g),h=u(h+g)}if(r<=0||v===1&&r<=p){m=!0;break}let T=r;for(let M of e){if(M.balanceCents<=0||T<=0)continue;let g=Math.min(M.balanceCents,M.minPaymentCents,T);M.balanceCents=u(M.balanceCents-g),T=u(T-g),C=u(C+g),f=u(f+g),M.balanceCents===0&&M.paidOffMonth===null&&(M.paidOffMonth=v,c.push({debtId:M.id,name:M.name,payoffMonthIndex:v,payoffDate:E(i,v),interestPaidCents:M.interestPaidCents}))}for(;T>0;){let g=It(e,s)[0];if(!g)break;let S=Math.min(g.balanceCents,T);g.balanceCents=u(g.balanceCents-S),T=u(T-S),C=u(C+S),f=u(f+S),g.balanceCents===0&&g.paidOffMonth===null&&(g.paidOffMonth=v,c.push({debtId:g.id,name:g.name,payoffMonthIndex:v,payoffDate:E(i,v),interestPaidCents:g.interestPaidCents}))}let $=I(e.map(M=>M.balanceCents)),F=Math.max(0,u(C-p));if(l.push({monthIndex:v,monthLabel:D(E(i,v),!0),totalRemainingCents:$,interestPaidCents:p,principalPaidCents:F}),$<=0)break;if($>=y){if(w++,w>=2){m=!0;break}}else w=0}return I(e.map(y=>y.balanceCents))>0&&(m=!0),{strategy:s,monthsToPayoff:v,payoffDate:E(i,v),totalInterestCents:h,totalPaidCents:f,initialDebtCents:n,unpayable:m,schedule:l,payoffOrder:c}}function st(o,t,s){let i=et(o,t,"snowball",s),a=et(o,t,"avalanche",s),n=u(i.totalInterestCents-a.totalInterestCents),e=i.monthsToPayoff-a.monthsToPayoff,r="tie";return n>0||e>0?r="avalanche":(n<0||e<0)&&(r="snowball"),{snowball:i,avalanche:a,interestSavedWithAvalancheCents:n,monthsSavedWithAvalanche:e,recommendedStrategy:r}}function at(o){let t=Math.max(1,Math.min(60,o.horizonMonths??12)),{assumptions:s,monthlyIncomeCents:i,startMonth:a}=o,n=u(s.liquidCashCents),e=u(s.investmentBalanceCents),r=o.debts.map(C=>({balance:Math.max(0,u(C.balanceCents)),apr:Math.max(0,C.apr),minPay:Math.max(0,u(C.minPaymentCents))})),l=u(I(r.map(C=>C.minPay))+Math.max(0,u(o.extraDebtPaymentCents))),c=Math.max(0,Math.min(95,s.savingsRatePct)),h=u(Math.max(0,u(i))*Math.round(c*10)/1e3),f=Math.max(0,Math.min(100,s.investmentAllocationPct)),v=u(h*f/100),m=u(h-v),w=I(r.map(C=>C.balance)),y=[{monthIndex:0,month:a,label:D(a),cashCents:n,investmentsCents:e,debtCents:w,netWorthCents:u(n+e-w),cumulativeSavingsCents:0}],p=0;for(let C=1;C<=t;C++){let T=L(e,s.annualReturnPct);e=u(e+T+v),n=u(n+m),p=u(p+h);let $=l;for(let g of r){if(g.balance<=0)continue;let S=U(g.balance,g.apr);g.balance=u(g.balance+S);let P=Math.min(g.balance,g.minPay,$);g.balance=u(g.balance-P),$=u($-P)}if($>0){let g=[...r].filter(S=>S.balance>0).sort((S,P)=>P.apr-S.apr);for(let S of g){if($<=0)break;let P=Math.min(S.balance,$);S.balance=u(S.balance-P),$=u($-P)}}let F=I(r.map(g=>g.balance)),M=E(a,C);y.push({monthIndex:C,month:M,label:D(M),cashCents:n,investmentsCents:e,debtCents:F,netWorthCents:u(n+e-F),cumulativeSavingsCents:p})}return y}function _(o,t,s){let i=Math.max(0,u(o)),a=Math.max(0,u(t)),n=Math.max(1,s),e=a>0?Math.round(i/a*10)/10:i>0?99:0,r=u(a*n),l=Math.max(0,u(r-i)),c="critical";return e>=n?c="strong":e>=n*.5&&(c="building"),{liquidCashCents:i,monthlyEssentialExpensesCents:a,runwayMonths:e,targetRunwayMonths:n,gapCents:l,status:c}}function nt(o){let t=Math.max(0,u(o.targetCents-o.currentCents)),s=Math.min(100,N(o.currentCents,o.targetCents)),i=t===0?0:o.monthlyContributionCents>0?Math.ceil(t/o.monthlyContributionCents):null;return{goal:o,progressPct:s,remainingCents:t,monthsToTarget:i}}function Et(o){let t=o.charCodeAt(0)===65279?o.slice(1):o,s=!1,i=0,a=0;for(let n=0;n<t.length;n++){let e=t[n];if(e==='"'){if(s&&t[n+1]==='"'){n++;continue}s=!s;continue}if(!s){if(e===`
`||e==="\r")break;e===","?i++:e===";"&&a++}}return a>i&&i===0?";":","}function it(o,t){if(!o)return[];let s=o.charCodeAt(0)===65279?o.slice(1):o,i=t??Et(s),a=[],n=[],e="",r=!1,l=!1,c=0;for(;c<s.length;){let h=s[c];if(r){if(h==='"'){if(c+1<s.length&&s[c+1]==='"'){e+='"',c+=2;continue}r=!1,c++;continue}e+=h,c++;continue}if(h==='"'&&e.length===0&&!l){r=!0,l=!0,c++;continue}if(h===i){n.push(l?e:e.trim()),e="",l=!1,c++;continue}if(h==="\r"){c+1<s.length&&s[c+1]===`
`?c+=2:c++,n.push(l?e:e.trim()),a.push(n),n=[],e="",l=!1;continue}if(h===`
`){n.push(l?e:e.trim()),a.push(n),n=[],e="",l=!1,c++;continue}e+=h,c++}return(e.length>0||n.length>0||l)&&(n.push(l?e:e.trim()),a.push(n)),a.filter(h=>h.some(f=>f.trim().length>0))}function j(o,t){if(!t||!o)return o;let s=o[0];return s==="="||s==="@"||s==="	"||s==="\r"?`'${o}`:o}function At(o){return/[",\r\n]/.test(o)?`"${o.replace(/"/g,'""')}"`:o}function Dt(o){return o.map(t=>t.map(s=>At(s)).join(",")).join(`\r
`)}function Ft(o){let t=o.trim();if(!t)return null;let s=t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:$|[\sT])/);if(s){let n=Number.parseInt(s[1],10),e=Number.parseInt(s[2],10),r=Number.parseInt(s[3],10);return e>=1&&e<=12&&r>=1&&r<=31?`${String(n).padStart(4,"0")}-${String(e).padStart(2,"0")}-${String(r).padStart(2,"0")}`:null}let i=t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:$|\s)/);if(i){let n=Number.parseInt(i[1],10),e=Number.parseInt(i[2],10),r=Number.parseInt(i[3],10);if(r<100&&(r+=r>=70?1900:2e3),n>12&&e<=12){let l=n;n=e,e=l}return n>=1&&n<=12&&e>=1&&e<=31?`${r}-${String(n).padStart(2,"0")}-${String(e).padStart(2,"0")}`:null}let a=Date.parse(t);if(!Number.isNaN(a)){let n=new Date(a),e=n.getUTCFullYear(),r=String(n.getUTCMonth()+1).padStart(2,"0"),l=String(n.getUTCDate()).padStart(2,"0");return`${e}-${r}-${l}`}return null}function ot(o){let t=o.map(f=>f.trim().toLowerCase()),s=f=>{for(let v of f){let m=t.findIndex(w=>v.test(w));if(m!==-1)return m}return-1},i=s([/^date$/,/transaction\s*date/,/post.*date/,/booking.*date/,/date/]),a=s([/^description$/,/merchant/,/payee/,/memo/,/name/,/details/,/narrative/]),n=s([/^amount$/,/value/,/total/,/sum/]),e=s([/^debit$/,/withdrawal/,/outflow/,/charge/,/paid\s*out/]),r=s([/^credit$/,/deposit/,/inflow/,/paid\s*in/]),l=s([/^category$/,/envelope/,/group/]),c=s([/^type$/,/kind/,/direction/]),h=s([/^tags?$/,/labels?/]);return{dateCol:i!==-1?i:0,descriptionCol:a!==-1?a:Math.min(1,Math.max(0,o.length-1)),amountCol:n!==-1?n:e===-1?Math.min(2,Math.max(0,o.length-1)):-1,debitCol:e,creditCol:r,categoryCol:l,typeCol:c,tagsCol:h}}function rt(o,t,s,i){let a=i.hasHeader!==!1?1:0,n=[],e=[],r=0,l=new Map(s.map(h=>[h.name.trim().toLowerCase(),h.id])),c=new Set(s.map(h=>h.id));for(let h=a;h<o.length;h++){let f=o[h],v=t.dateCol>=0?f[t.dateCol]??"":"",m=Ft(v);if(!m){r++,e.push(`Row ${h+1}: unrecognized date "${v}"`);continue}let w=(t.descriptionCol>=0?f[t.descriptionCol]??"":"").replace(/\r?\n/g," ").trim()||"Imported Transaction",y=0;if(t.debitCol>=0||t.creditCol>=0){let $=t.debitCol>=0?f[t.debitCol]??"":"",F=t.creditCol>=0?f[t.creditCol]??"":"",M=Math.abs(A($));y=Math.abs(A(F))-M}else t.amountCol>=0&&(y=A(f[t.amountCol]??""));if(y===0){r++;continue}let p=y>0?"income":"expense";if(t.typeCol>=0){let $=(f[t.typeCol]??"").trim().toLowerCase();$==="income"||$==="credit"||$==="inflow"?p="income":($==="expense"||$==="debit"||$==="outflow")&&(p="expense")}let C=i.fallbackCategoryId;if(t.categoryCol>=0){let $=(f[t.categoryCol]??"").trim(),F=$.toLowerCase();c.has($)?C=$:l.has(F)&&(C=l.get(F))}let T=t.tagsCol>=0?(f[t.tagsCol]??"").split(/[;|]/).map($=>$.trim()).filter(Boolean):[];n.push({id:`tx_csv_${Date.now()}_${h}_${Math.random().toString(36).slice(2,7)}`,date:m,description:w,amountCents:Math.abs(y),type:p,categoryId:p==="income"?"income":C,tags:T})}return{transactions:n,skippedRows:r,errors:e}}function lt(o,t){let s=new Map(t.map(e=>[e.id,e.name])),a=[["Date","Description","Type","Amount","Category","Tags","Notes"]],n=[...o].sort((e,r)=>r.date.localeCompare(e.date));for(let e of n){let r=e.type==="expense"?`-${R(e.amountCents)}`:R(e.amountCents);a.push([e.date,j(e.description,!0),e.type,r,j(e.type==="income"?"Income":s.get(e.categoryId)??e.categoryId,!0),j(e.tags.join("; "),!0),j(e.notes??"",!0)])}return Dt(a)}function q(o){let t="";for(let s=0;s<o.length;s++)t+=String.fromCharCode(o[s]);return btoa(t)}function G(o){let t=atob(o),s=new Uint8Array(t.length);for(let i=0;i<t.length;i++)s[i]=t.charCodeAt(i);return s}async function ct(o,t,s){let i=new TextEncoder,a=await globalThis.crypto.subtle.importKey("raw",i.encode(o),"PBKDF2",!1,["deriveKey"]);return globalThis.crypto.subtle.deriveKey({name:"PBKDF2",salt:t,iterations:s,hash:"SHA-256"},a,{name:"AES-GCM",length:256},!1,["encrypt","decrypt"])}async function dt(o,t){if(!t||t.length<4)throw new Error("Passphrase must be at least 4 characters.");let s=12e4,i=globalThis.crypto.getRandomValues(new Uint8Array(16)),a=globalThis.crypto.getRandomValues(new Uint8Array(12)),n=await ct(t,i,s),e=new TextEncoder().encode(JSON.stringify(o)),r=await globalThis.crypto.subtle.encrypt({name:"AES-GCM",iv:a},n,e),l={format:"ledgermatrix-encrypted-v1",salt:q(i),iv:q(a),ciphertext:q(new Uint8Array(r)),iterations:s};return JSON.stringify(l,null,2)}function pt(o){try{return JSON.parse(o)?.format==="ledgermatrix-encrypted-v1"}catch{return!1}}async function ut(o,t){let s=JSON.parse(o);if(s.format!=="ledgermatrix-encrypted-v1"||!s.salt||!s.iv||!s.ciphertext)throw new Error("Invalid encrypted LedgerMatrix backup file.");let i=G(s.salt),a=G(s.iv),n=G(s.ciphertext),e=await ct(t,i,s.iterations??12e4),r;try{r=await globalThis.crypto.subtle.decrypt({name:"AES-GCM",iv:a},e,n)}catch{throw new Error("Incorrect passphrase or corrupted encrypted backup.")}let l=new TextDecoder().decode(r);return J(l)}function J(o){let t=JSON.parse(o);if(!t||typeof t!="object"||!t.settings||!Array.isArray(t.envelopes)||!Array.isArray(t.transactions))throw new Error("Invalid LedgerMatrix workspace JSON structure.");return{version:typeof t.version=="number"?t.version:1,settings:{currency:t.settings.currency??"USD",theme:t.settings.theme??"dark",activeMonth:t.settings.activeMonth??new Date().toISOString().slice(0,7),extraDebtPaymentCents:Math.round(t.settings.extraDebtPaymentCents??0)},envelopes:t.envelopes,transactions:t.transactions,recurringTemplates:Array.isArray(t.recurringTemplates)?t.recurringTemplates:[],debts:Array.isArray(t.debts)?t.debts:[],goals:Array.isArray(t.goals)?t.goals:[],forecast:t.forecast??{liquidCashCents:0,investmentBalanceCents:0,savingsRatePct:20,annualReturnPct:7,investmentAllocationPct:70,targetRunwayMonths:6}}}function mt(o,t){let s=[],i=0,a=o.map(n=>{if(!n.active||n.postedMonths.includes(t))return i++,n;let e=String(Math.max(1,Math.min(28,Math.round(n.dayOfMonth)))).padStart(2,"0"),r=`${t}-${e}`;return s.push({id:`tx_rec_${n.id}_${t}_${Math.random().toString(36).slice(2,6)}`,date:r,description:n.name,amountCents:n.amountCents,type:n.type,categoryId:n.type==="income"?"income":n.categoryId,tags:[...n.tags,"recurring"].filter((l,c,h)=>h.indexOf(l)===c),recurringTemplateId:n.id}),{...n,postedMonths:[...n.postedMonths,t]}});return{createdTransactions:s,updatedTemplates:a,skippedCount:i}}function V(o,t){return o.filter(s=>s.active&&!s.postedMonths.includes(t)).length}function ht(){return[{id:"housing",name:"Housing & Utilities",color:"#38bdf8",monthlyBudgetCents:x(2100),rollover:!1,essential:!0},{id:"groceries",name:"Groceries",color:"#34d399",monthlyBudgetCents:x(650),rollover:!0,essential:!0},{id:"transport",name:"Transport & Transit",color:"#a78bfa",monthlyBudgetCents:x(320),rollover:!0,essential:!0},{id:"investments",name:"Investments & Index",color:"#10b981",monthlyBudgetCents:x(1200),rollover:!1,essential:!1},{id:"emergency",name:"Emergency Fund",color:"#22d3ee",monthlyBudgetCents:x(500),rollover:!0,essential:!1},{id:"dining",name:"Dining & Coffee",color:"#fbbf24",monthlyBudgetCents:x(300),rollover:!1,essential:!1},{id:"fun",name:"Fun & Subscriptions",color:"#f472b6",monthlyBudgetCents:x(280),rollover:!0,essential:!1},{id:"health",name:"Health & Fitness",color:"#fb7185",monthlyBudgetCents:x(200),rollover:!0,essential:!0}]}function B(o=z()){return{version:1,settings:{currency:"USD",theme:"dark",activeMonth:o,extraDebtPaymentCents:x(250)},envelopes:ht(),transactions:[],recurringTemplates:[],debts:[],goals:[],forecast:{liquidCashCents:x(5e3),investmentBalanceCents:x(15e3),savingsRatePct:22,annualReturnPct:7,investmentAllocationPct:70,targetRunwayMonths:6}}}function gt(o=z()){let t=ht(),s=[E(o,-5),E(o,-4),E(o,-3),E(o,-2),E(o,-1),o],i=[],a=1,n=(e,r,l,c,h,f,v)=>{i.push({id:`demo_tx_${a++}`,date:`${e}-${String(r).padStart(2,"0")}`,description:l,amountCents:x(c),type:h,categoryId:f,tags:v})};return s.forEach((e,r)=>{let l=r===s.length-1,c=r===2?950:r===5?450:0;n(e,1,"Bi-Weekly Payroll (Deposit 1)",3250,"income","income",["salary","recurring"]),n(e,15,"Bi-Weekly Payroll (Deposit 2)",3250,"income","income",["salary","recurring"]),c>0&&n(e,20,"Design Advisory Freelance",c,"income","income",["side-income"]),n(e,1,"Apartment Rent",1850,"expense","housing",["rent","recurring"]),n(e,8,"Electric & Fiber Internet",195+r%3*14,"expense","housing",["utilities"]),n(e,4,"Trader Joe's Weekly Run",162.45+r*4,"expense","groceries",["food"]),n(e,12,"Fresh Market Groceries",178.2-r*3,"expense","groceries",["food"]),n(e,19,"Costco Bulk Pantry",194.8+r%2*28,"expense","groceries",["food","bulk"]),l||n(e,26,"Local Produce & Bakery",88.5,"expense","groceries",["food"]),n(e,5,"Metro Pass & Fuel",148+r%2*22,"expense","transport",["commute"]),n(e,17,"Auto Insurance",124.5,"expense","transport",["insurance","recurring"]),n(e,3,"VTI / VXUS Automated Index Buy",1200,"expense","investments",["investing","recurring"]),n(e,4,"High-Yield Emergency Transfer",500,"expense","emergency",["savings"]),n(e,6,"Ramen & Izakaya Night",74.5,"expense","dining",["social"]),n(e,14,"Specialty Coffee & Lunches",92.3,"expense","dining",["coffee"]),n(e,21,"Weekend Bistro Dinner",l?158.9:86.4,"expense","dining",["social"]),n(e,9,"Cloud, Music & Streaming Bundle",54.99,"expense","fun",["subscriptions","recurring"]),n(e,18,l?"Concert Tickets & Indie Games":"Books & Cinema",l?185:112,"expense","fun",["leisure"]),n(e,10,"Climbing Gym Membership",89,"expense","health",["fitness","recurring"]),r%2===1&&n(e,22,"Dental / Pharmacy Copay",64,"expense","health",["medical"])}),{version:1,settings:{currency:"USD",theme:"dark",activeMonth:o,extraDebtPaymentCents:x(350)},envelopes:t,transactions:i,recurringTemplates:[{id:"rec_salary_1",name:"Bi-Weekly Payroll (Deposit 1)",amountCents:x(3250),type:"income",categoryId:"income",dayOfMonth:1,tags:["salary"],active:!0,postedMonths:[o]},{id:"rec_rent",name:"Apartment Rent",amountCents:x(1850),type:"expense",categoryId:"housing",dayOfMonth:1,tags:["rent"],active:!0,postedMonths:[o]},{id:"rec_index",name:"Automated Index Fund Buy",amountCents:x(1200),type:"expense",categoryId:"investments",dayOfMonth:3,tags:["investing"],active:!0,postedMonths:[o]},{id:"rec_subs",name:"Cloud, Music & Streaming Bundle",amountCents:x(54.99),type:"expense",categoryId:"fun",dayOfMonth:9,tags:["subscriptions"],active:!0,postedMonths:[]},{id:"rec_gym",name:"Climbing Gym Membership",amountCents:x(89),type:"expense",categoryId:"health",dayOfMonth:10,tags:["fitness"],active:!0,postedMonths:[]}],debts:[{id:"debt_card_1",name:"Sapphire Rewards Card",balanceCents:x(4850),apr:23.99,minPaymentCents:x(145)},{id:"debt_auto",name:"Hybrid Auto Loan",balanceCents:x(11200),apr:6.45,minPaymentCents:x(285)},{id:"debt_store",name:"Laptop 18-Mo Financing",balanceCents:x(1650),apr:14.9,minPaymentCents:x(95)}],goals:[{id:"goal_ef",name:"6-Month Emergency Reserve",targetCents:x(2e4),currentCents:x(14800),monthlyContributionCents:x(500),color:"#22d3ee"},{id:"goal_japan",name:"Kyoto & Tokyo Autumn Trip",targetCents:x(4500),currentCents:x(2950),monthlyContributionCents:x(300),color:"#f472b6"},{id:"goal_home",name:"Home Down Payment Seed",targetCents:x(6e4),currentCents:x(26400),monthlyContributionCents:x(1200),color:"#10b981"}],forecast:{liquidCashCents:x(14800),investmentBalanceCents:x(42500),savingsRatePct:26,annualReturnPct:7.5,investmentAllocationPct:72,targetRunwayMonths:6}}}var vt="ledgermatrix:workspace:v1";function bt(){try{let o=globalThis.localStorage?.getItem(vt);if(!o)return B();let t=JSON.parse(o);if(!t||!t.settings||!Array.isArray(t.envelopes))return B();let s=B();return{version:t.version??1,settings:{...s.settings,...t.settings},envelopes:t.envelopes.length>0?t.envelopes:s.envelopes,transactions:Array.isArray(t.transactions)?t.transactions:[],recurringTemplates:Array.isArray(t.recurringTemplates)?t.recurringTemplates:[],debts:Array.isArray(t.debts)?t.debts:[],goals:Array.isArray(t.goals)?t.goals:[],forecast:{...s.forecast,...t.forecast??{}}}}catch{return B()}}function ft(o){try{return globalThis.localStorage?.setItem(vt,JSON.stringify(o)),!0}catch{return!1}}function k(o){return o.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function yt(o,t){if(o.length===0)return'<div class="chart-empty">Add transactions to visualize monthly cash flow.</div>';let s=620,i=250,a={top:24,right:20,bottom:38,left:66},n=s-a.left-a.right,e=i-a.top-a.bottom,r=Math.max(1e4,...o.map(p=>Math.max(p.incomeCents,p.expenseCents,Math.abs(p.netCents)))),l=Math.ceil(r/1e5)*1e5||r*1.15,c=p=>a.top+e-Math.max(0,p)/l*e,h=[];for(let p=0;p<=4;p++){let C=l*p/4,T=c(C);h.push(`<line x1="${a.left}" y1="${T.toFixed(1)}" x2="${s-a.right}" y2="${T.toFixed(1)}" class="svg-grid" />`,`<text x="${a.left-8}" y="${(T+4).toFixed(1)}" text-anchor="end" class="svg-axis-label">${k(b(C,t,{compact:!0}))}</text>`)}let f=n/o.length,v=Math.min(24,Math.max(10,f*.28)),m=[],w=[],y=[];return o.forEach((p,C)=>{let T=a.left+f*C+f/2,$=c(p.incomeCents),F=Math.max(1,a.top+e-$),M=c(p.expenseCents),g=Math.max(1,a.top+e-M),S=c(Math.max(0,p.netCents)),P=`${p.label} \u2022 Income: ${b(p.incomeCents,t)} \u2022 Expense: ${b(p.expenseCents,t)} \u2022 Net: ${b(p.netCents,t,{signed:!0})}`;m.push(`<g class="chart-bar-group" data-tooltip="${k(P)}">`,`<rect x="${(T-v-2).toFixed(1)}" y="${$.toFixed(1)}" width="${v.toFixed(1)}" height="${F.toFixed(1)}" rx="4" class="bar-income"><title>${k(P)}</title></rect>`,`<rect x="${(T+2).toFixed(1)}" y="${M.toFixed(1)}" width="${v.toFixed(1)}" height="${g.toFixed(1)}" rx="4" class="bar-expense"><title>${k(P)}</title></rect>`,`<text x="${T.toFixed(1)}" y="${i-12}" text-anchor="middle" class="svg-axis-label">${k(p.label)}</text>`,"</g>"),w.push(`${T.toFixed(1)},${S.toFixed(1)}`),y.push(`<circle cx="${T.toFixed(1)}" cy="${S.toFixed(1)}" r="4" class="net-dot" data-tooltip="${k(P)}"><title>${k(P)}</title></circle>`)}),`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${s} ${i}" class="svg-chart" role="img" aria-label="Monthly Cash Flow Chart">
        ${h.join("")}
        ${m.join("")}
        <polyline points="${w.join(" ")}" fill="none" class="net-line" />
        ${y.join("")}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Income</span>
        <span><i class="dot" style="background:var(--accent-rose)"></i>Expenses</span>
        <span><i class="dot" style="background:var(--accent-cyan)"></i>Net Savings</span>
      </div>
    </div>
  `}function Ct(o,t,s=""){if(o.length===0)return'<div class="chart-empty">No expenses recorded for this month yet.</div>';let i=o.reduce((v,m)=>v+m.spentCents,0),a=210,n=a/2,e=a/2,r=74,l=2*Math.PI*r,c=0,h=o.map(v=>{let w=(i>0?v.spentCents/i:0)*l,y=s===v.categoryId,p=`${v.name}: ${b(v.spentCents,t)} (${v.sharePct.toFixed(1)}%) \u2014 Click to filter`,C=`<circle
      cx="${n}" cy="${e}" r="${r}"
      fill="none"
      stroke="${k(v.color)}"
      stroke-width="${y?28:24}"
      stroke-dasharray="${w.toFixed(2)} ${(l-w).toFixed(2)}"
      stroke-dashoffset="${(-c).toFixed(2)}"
      transform="rotate(-90 ${n} ${e})"
      class="donut-slice ${y?"is-selected":""}"
      data-filter-category="${k(v.categoryId)}"
      data-tooltip="${k(p)}"
    ><title>${k(p)}</title></circle>`;return c+=w,C}),f=o.map(v=>`
        <button type="button" class="donut-legend-row ${s===v.categoryId?"is-selected":""}" data-filter-category="${k(v.categoryId)}">
          <span class="legend-left">
            <i class="dot" style="background:${k(v.color)}"></i>
            <span class="legend-name">${k(v.name)}</span>
          </span>
          <span class="legend-right tabular">
            <strong>${k(b(v.spentCents,t))}</strong>
            <small>${v.sharePct.toFixed(1)}%</small>
          </span>
        </button>
      `).join("");return`
    <div class="donut-layout">
      <div class="donut-svg-box">
        <svg viewBox="0 0 ${a} ${a}" class="svg-donut" role="img" aria-label="Spending Breakdown Donut Chart">
          <circle cx="${n}" cy="${e}" r="${r}" fill="none" class="donut-track" stroke-width="24" />
          ${h.join("")}
          <text x="${n}" y="${e-6}" text-anchor="middle" class="donut-center-label">Total Spent</text>
          <text x="${n}" y="${e+16}" text-anchor="middle" class="donut-center-value">${k(b(i,t,{compact:i>=1e7}))}</text>
        </svg>
      </div>
      <div class="donut-legend">${f}</div>
    </div>
  `}function xt(o,t){if(o.length<2)return'<div class="chart-empty">Configure forecast assumptions to generate a 12-month trajectory.</div>';let s=660,i=260,a={top:22,right:24,bottom:36,left:72},n=s-a.left-a.right,e=i-a.top-a.bottom,r=o.flatMap(g=>[g.netWorthCents,g.investmentsCents,g.cashCents]),l=Math.min(0,...r),c=Math.max(1e4,...r),h=Math.max(1e4,c-l),f=c+h*.08,v=l<0?l-h*.08:0,m=f-v||1,w=g=>a.left+g/(o.length-1)*n,y=g=>a.top+e-(g-v)/m*e,p=[];for(let g=0;g<=4;g++){let S=v+m*g/4,P=y(S);p.push(`<line x1="${a.left}" y1="${P.toFixed(1)}" x2="${s-a.right}" y2="${P.toFixed(1)}" class="svg-grid" />`,`<text x="${a.left-8}" y="${(P+4).toFixed(1)}" text-anchor="end" class="svg-axis-label">${k(b(S,t,{compact:!0}))}</text>`)}let C=o.map((g,S)=>`${w(S).toFixed(1)},${y(g.netWorthCents).toFixed(1)}`),T=o.map((g,S)=>`${w(S).toFixed(1)},${y(g.investmentsCents).toFixed(1)}`),$=`M ${w(0).toFixed(1)},${(a.top+e).toFixed(1)} L ${C.join(" L ")} L ${w(o.length-1).toFixed(1)},${(a.top+e).toFixed(1)} Z`,F=o.map((g,S)=>o.length>9&&S%2!==0&&S!==o.length-1?"":`<text x="${w(S).toFixed(1)}" y="${i-10}" text-anchor="middle" class="svg-axis-label">${k(g.label)}</text>`).join(""),M=o.map((g,S)=>{let P=`${g.month} \u2022 Net Worth: ${b(g.netWorthCents,t)} \u2022 Investments: ${b(g.investmentsCents,t)} \u2022 Cash: ${b(g.cashCents,t)}`;return`<circle cx="${w(S).toFixed(1)}" cy="${y(g.netWorthCents).toFixed(1)}" r="4" class="forecast-dot" data-tooltip="${k(P)}"><title>${k(P)}</title></circle>`}).join("");return`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${s} ${i}" class="svg-chart" role="img" aria-label="12-Month Net Worth Forecast">
        <defs>
          <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-emerald)" stop-opacity="0.34" />
            <stop offset="100%" stop-color="var(--accent-emerald)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${p.join("")}
        <path d="${$}" fill="url(#nwGrad)" />
        <polyline points="${T.join(" ")}" fill="none" class="forecast-inv-line" />
        <polyline points="${C.join(" ")}" fill="none" class="forecast-nw-line" />
        ${M}
        ${F}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Projected Net Worth</span>
        <span><i class="dot" style="background:var(--accent-violet)"></i>Investment Portfolio</span>
      </div>
    </div>
  `}function $t(o,t){let s=Math.max(o.snowball.schedule.length-1,o.avalanche.schedule.length-1);if(s<=0)return'<div class="chart-empty">Add a debt account to simulate Snowball vs Avalanche payoff trajectories.</div>';let i=640,a=240,n={top:20,right:24,bottom:36,left:72},e=i-n.left-n.right,r=a-n.top-n.bottom,l=Math.max(1e4,o.snowball.initialDebtCents,o.avalanche.initialDebtCents),c=p=>n.left+p/s*e,h=p=>n.top+r-Math.max(0,p)/l*r,f=[];for(let p=0;p<=4;p++){let C=l*p/4,T=h(C);f.push(`<line x1="${n.left}" y1="${T.toFixed(1)}" x2="${i-n.right}" y2="${T.toFixed(1)}" class="svg-grid" />`,`<text x="${n.left-8}" y="${(T+4).toFixed(1)}" text-anchor="end" class="svg-axis-label">${k(b(C,t,{compact:!0}))}</text>`)}let v=o.snowball.schedule.map(p=>`${c(p.monthIndex).toFixed(1)},${h(p.totalRemainingCents).toFixed(1)}`),m=o.avalanche.schedule.map(p=>`${c(p.monthIndex).toFixed(1)},${h(p.totalRemainingCents).toFixed(1)}`),w=[],y=Math.max(1,Math.ceil(s/6));for(let p=0;p<=s;p+=y)w.push(`<text x="${c(p).toFixed(1)}" y="${a-10}" text-anchor="middle" class="svg-axis-label">Mo ${p}</text>`);return`
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${i} ${a}" class="svg-chart" role="img" aria-label="Debt Snowball vs Avalanche Comparison">
        ${f.join("")}
        <polyline points="${v.join(" ")}" fill="none" class="debt-snowball-line" />
        <polyline points="${m.join(" ")}" fill="none" class="debt-avalanche-line" />
        ${w.join("")}
      </svg>
      <div class="chart-legend">
        <span><i class="dot" style="background:var(--accent-amber)"></i>Snowball (Smallest Balance First)</span>
        <span><i class="dot" style="background:var(--accent-emerald)"></i>Avalanche (Highest APR First)</span>
      </div>
    </div>
  `}function d(o){return o.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Y(o,t,s="text/plain;charset=utf-8"){let i=new Blob([t],{type:s}),a=URL.createObjectURL(i),n=document.createElement("a");n.href=a,n.download=o,document.body.appendChild(n),n.click(),n.remove(),URL.revokeObjectURL(a)}var O=class{root;tooltipEl;state;activeTab="overview";filters={search:"",category:"",type:"all",monthScope:"active",tag:""};csvWizard=null;txModal={open:!1,editingId:null};toast=null;toastTimer=null;toastSeq=0;constructor(t){this.root=t,this.state=bt(),this.applyTheme(),this.tooltipEl=document.createElement("div"),this.tooltipEl.className="floating-tooltip",document.body.appendChild(this.tooltipEl),this.bindGlobalEvents(),this.render()}applyTheme(){document.documentElement.dataset.theme=this.state.settings.theme}persist(){ft(this.state)}cloneState(){return JSON.parse(JSON.stringify(this.state))}showToast(t,s="ok",i){this.toastTimer!==null&&window.clearTimeout(this.toastTimer);let a=++this.toastSeq;this.toast={id:a,message:t,tone:s,undoSnapshot:i},this.render(),this.toastTimer=window.setTimeout(()=>{this.toast?.id===a&&(this.toast=null,this.toastTimer=null,this.render())},i?6500:4e3)}openTxModal(t=null){this.txModal={open:!0,editingId:t},this.render(),window.setTimeout(()=>{this.root.querySelector("#modal-tx-desc")?.focus()},0)}closeTxModal(){this.txModal.open&&(this.txModal={open:!1,editingId:null},this.render())}bindGlobalEvents(){window.addEventListener("keydown",t=>{if(t.key==="Escape"&&this.txModal.open){t.preventDefault(),this.closeTxModal();return}let s=(document.activeElement?.tagName||"").toLowerCase();s==="input"||s==="textarea"||s==="select"||document.activeElement?.isContentEditable||t.ctrlKey||t.metaKey||t.altKey||(t.key==="n"||t.key==="N"?(t.preventDefault(),this.openTxModal(null)):t.key==="/"&&(t.preventDefault(),this.activeTab="transactions",this.render(),this.root.querySelector('[data-bind="filter-search"]')?.focus()))}),this.root.addEventListener("mousemove",t=>{let i=t.target?.closest("[data-tooltip]");i?.dataset.tooltip?(this.tooltipEl.textContent=i.dataset.tooltip,this.tooltipEl.style.left=`${Math.min(window.innerWidth-330,t.clientX)}px`,this.tooltipEl.style.top=`${Math.max(48,t.clientY)}px`,this.tooltipEl.classList.add("is-visible")):this.tooltipEl.classList.remove("is-visible")}),this.root.addEventListener("mouseleave",()=>{this.tooltipEl.classList.remove("is-visible")}),this.root.addEventListener("click",t=>{let s=t.target;if(!s)return;if(s.classList.contains("modal-backdrop")){this.closeTxModal();return}let i=s.closest("[data-tab]");if(i){this.activeTab=i.dataset.tab,this.render();return}let a=s.closest("[data-filter-category]");if(a){let e=a.dataset.filterCategory||"";this.filters.category=this.filters.category===e?"":e,this.activeTab="transactions",this.render();return}let n=s.closest("[data-action]");n&&this.handleAction(n.dataset.action,n)}),this.root.addEventListener("submit",t=>{let s=t.target;s?.dataset.form&&(t.preventDefault(),this.handleFormSubmit(s.dataset.form,s))}),this.root.addEventListener("input",t=>{let s=t.target;if(!s?.dataset.bind)return;new Set(["filter-search","filter-tag","extra-debt-slider","forecast-savings-rate","forecast-return-rate","forecast-invest-alloc"]).has(s.dataset.bind)&&this.handleInputChange(s.dataset.bind,s,!0)}),this.root.addEventListener("change",t=>{let s=t.target;if(s){if(s.dataset.bind){this.handleInputChange(s.dataset.bind,s,!1);return}s.dataset.file==="csv"&&s instanceof HTMLInputElement&&s.files?.[0]&&this.handleCsvFileUpload(s.files[0]),s.dataset.file==="backup"&&s instanceof HTMLInputElement&&s.files?.[0]&&this.handleBackupFileUpload(s.files[0])}})}renderWithFocusPreservation(t,s){if(this.render(),!t)return;let i=this.root.querySelector(`[data-bind="${t}"]`);i&&(i.focus(),typeof s=="number"&&i.type!=="range"&&i.setSelectionRange(s,s))}async handleAction(t,s){let i=s.dataset.id||"";switch(t){case"toggle-theme":this.state.settings.theme=this.state.settings.theme==="dark"?"light":"dark",this.applyTheme(),this.persist(),this.render();break;case"undo-toast":this.toast?.undoSnapshot&&(this.state=this.toast.undoSnapshot,this.applyTheme(),this.persist(),this.toast=null,this.showToast("Restored deleted item."));break;case"dismiss-toast":this.toast=null,this.render();break;case"open-tx-modal":this.openTxModal(null);break;case"edit-tx":this.openTxModal(i);break;case"close-tx-modal":this.closeTxModal();break;case"prev-month":this.state.settings.activeMonth=E(this.state.settings.activeMonth,-1),this.persist(),this.render();break;case"next-month":this.state.settings.activeMonth=E(this.state.settings.activeMonth,1),this.persist(),this.render();break;case"load-demo":{let a=this.state.settings.theme,n=this.state.settings.currency;this.state=gt(this.state.settings.activeMonth),this.state.settings.theme=a,this.state.settings.currency=n,this.persist(),this.showToast("Loaded realistic 6-month demo workspace.");break}case"reset-blank":{let a=this.cloneState(),n=this.state.settings.theme,e=this.state.settings.currency;this.state=B(this.state.settings.activeMonth),this.state.settings.theme=n,this.state.settings.currency=e,this.persist(),this.showToast("Workspace reset to blank slate.","ok",a);break}case"delete-tx":{let a=this.state.transactions.find(e=>e.id===i);if(!a)return;let n=this.cloneState();this.state.transactions=this.state.transactions.filter(e=>e.id!==i),this.persist(),this.showToast(`Deleted "${a.description}".`,"ok",n);break}case"delete-envelope":{let a=this.state.envelopes.find(e=>e.id===i);if(!a)return;let n=this.cloneState();this.state.envelopes=this.state.envelopes.filter(e=>e.id!==i),this.persist(),this.showToast(`Removed envelope "${a.name}".`,"ok",n);break}case"toggle-rollover":this.state.envelopes=this.state.envelopes.map(a=>a.id===i?{...a,rollover:!a.rollover}:a),this.persist(),this.render();break;case"post-recurring":{let a=mt(this.state.recurringTemplates,this.state.settings.activeMonth);if(a.createdTransactions.length===0){this.showToast("All active recurring items are already posted for this month.");return}this.state.transactions=[...a.createdTransactions,...this.state.transactions],this.state.recurringTemplates=a.updatedTemplates,this.persist(),this.showToast(`Posted ${a.createdTransactions.length} recurring transaction(s).`);break}case"delete-recurring":{let a=this.state.recurringTemplates.find(e=>e.id===i);if(!a)return;let n=this.cloneState();this.state.recurringTemplates=this.state.recurringTemplates.filter(e=>e.id!==i),this.persist(),this.showToast(`Removed recurring template "${a.name}".`,"ok",n);break}case"delete-debt":{let a=this.state.debts.find(e=>e.id===i);if(!a)return;let n=this.cloneState();this.state.debts=this.state.debts.filter(e=>e.id!==i),this.persist(),this.showToast(`Removed debt "${a.name}".`,"ok",n);break}case"delete-goal":{let a=this.state.goals.find(e=>e.id===i);if(!a)return;let n=this.cloneState();this.state.goals=this.state.goals.filter(e=>e.id!==i),this.persist(),this.showToast(`Removed goal "${a.name}".`,"ok",n);break}case"clear-filters":this.filters={search:"",category:"",type:"all",monthScope:"active",tag:""},this.render();break;case"export-csv":{let a=lt(this.state.transactions,this.state.envelopes);Y(`ledgermatrix-transactions-${this.state.settings.activeMonth}.csv`,a,"text/csv;charset=utf-8"),this.showToast("Exported transactions CSV.");break}case"export-json":{let a=JSON.stringify(this.state,null,2);Y(`ledgermatrix-backup-${this.state.settings.activeMonth}.json`,a,"application/json"),this.showToast("Exported plain JSON workspace backup.");break}case"export-encrypted":{let a=this.root.querySelector("#backup-passphrase"),n=a?.value.trim()||"";if(n.length<4){this.showToast("Enter a passphrase (at least 4 characters) to encrypt.","err");return}try{let e=await dt(this.state,n);Y(`ledgermatrix-encrypted-${this.state.settings.activeMonth}.json`,e,"application/json"),a&&(a.value=""),this.showToast("Exported AES-256-GCM encrypted workspace backup.")}catch(e){this.showToast(e.message,"err")}break}case"confirm-csv-import":{if(!this.csvWizard)return;let a=this.state.envelopes[0]?.id||"groceries",n=rt(this.csvWizard.rows,this.csvWizard.mapping,this.state.envelopes,{hasHeader:this.csvWizard.hasHeader,fallbackCategoryId:a});this.state.transactions=[...n.transactions,...this.state.transactions],this.csvWizard=null,this.persist(),this.showToast(`Imported ${n.transactions.length} transactions (${n.skippedRows} skipped).`);break}case"cancel-csv-import":this.csvWizard=null,this.render();break}}handleInputChange(t,s,i){let a=s.value,n=s instanceof HTMLInputElement&&s.type!=="range"?s.selectionStart:null;switch(t){case"currency-select":this.state.settings.currency=a,this.persist(),this.render();return;case"filter-search":this.filters.search=a,this.renderWithFocusPreservation(i?t:void 0,n);return;case"filter-category":this.filters.category=a,this.render();return;case"filter-type":this.filters.type=a,this.render();return;case"filter-scope":this.filters.monthScope=a,this.render();return;case"filter-tag":this.filters.tag=a,this.renderWithFocusPreservation(i?t:void 0,n);return;case"envelope-budget":{let e=s.dataset.id;if(!e)return;let r=Math.max(0,A(a)),l=this.state.settings.activeMonth;this.state.envelopes=this.state.envelopes.map(c=>c.id!==e?c:{...c,monthlyBudgetCents:r,monthlyOverrides:{...c.monthlyOverrides??{},[l]:r}}),this.persist(),this.render();return}case"extra-debt-slider":this.state.settings.extraDebtPaymentCents=Math.max(0,Math.round(Number(a)*100)),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-savings-rate":this.state.forecast.savingsRatePct=Number(a),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-return-rate":this.state.forecast.annualReturnPct=Number(a),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-invest-alloc":this.state.forecast.investmentAllocationPct=Number(a),this.persist(),this.renderWithFocusPreservation(i?t:void 0,null);return;case"forecast-cash":this.state.forecast.liquidCashCents=Math.max(0,A(a)),this.persist(),this.render();return;case"forecast-invest":this.state.forecast.investmentBalanceCents=Math.max(0,A(a)),this.persist(),this.render();return;case"forecast-runway-target":this.state.forecast.targetRunwayMonths=Math.max(1,Number(a)||6),this.persist(),this.render();return;case"csv-map-date":case"csv-map-desc":case"csv-map-amount":case"csv-map-debit":case"csv-map-credit":case"csv-map-category":case"csv-map-type":if(this.csvWizard){let e=Number(a);t==="csv-map-date"&&(this.csvWizard.mapping.dateCol=e),t==="csv-map-desc"&&(this.csvWizard.mapping.descriptionCol=e),t==="csv-map-amount"&&(this.csvWizard.mapping.amountCol=e),t==="csv-map-debit"&&(this.csvWizard.mapping.debitCol=e),t==="csv-map-credit"&&(this.csvWizard.mapping.creditCol=e),t==="csv-map-category"&&(this.csvWizard.mapping.categoryCol=e),t==="csv-map-type"&&(this.csvWizard.mapping.typeCol=e),this.render()}return}}async handleFormSubmit(t,s){let i=new FormData(s),a=n=>String(i.get(n)||"").trim();if(t==="add-tx"||t==="modal-tx"){let n=Math.abs(A(a("amount")));if(n<=0){this.showToast("Amount must be greater than zero.","err");return}let e=a("type")==="income"?"income":"expense",r=a("editingId"),l={id:r||`tx_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,date:a("date")||`${this.state.settings.activeMonth}-15`,description:a("description")||"Untitled Transaction",amountCents:n,type:e,categoryId:e==="income"?"income":a("categoryId")||this.state.envelopes[0]?.id||"groceries",tags:a("tags").split(",").map(c=>c.trim()).filter(Boolean),notes:a("notes")||void 0};r?this.state.transactions=this.state.transactions.map(c=>c.id===r?l:c):this.state.transactions=[l,...this.state.transactions],this.txModal={open:!1,editingId:null},this.persist(),s.reset(),this.showToast(r?"Transaction updated.":"Transaction added.");return}if(t==="add-envelope"){let n=a("name");if(!n)return;let e={id:`env_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,name:n,color:a("color")||"#10b981",monthlyBudgetCents:Math.max(0,A(a("budget"))),rollover:i.get("rollover")==="on",essential:i.get("essential")==="on"};this.state.envelopes=[...this.state.envelopes,e],this.persist(),s.reset(),this.showToast(`Created envelope "${n}".`);return}if(t==="add-recurring"){let n=a("name"),e=Math.abs(A(a("amount")));if(!n||e<=0)return;let r=a("type")==="income"?"income":"expense",l={id:`rec_${Date.now()}`,name:n,amountCents:e,type:r,categoryId:r==="income"?"income":a("categoryId")||this.state.envelopes[0]?.id||"housing",dayOfMonth:Math.max(1,Math.min(28,Number(a("day"))||1)),tags:a("tags").split(",").map(c=>c.trim()).filter(Boolean),active:!0,postedMonths:[]};this.state.recurringTemplates=[...this.state.recurringTemplates,l],this.persist(),s.reset(),this.showToast(`Added recurring template "${n}".`);return}if(t==="add-debt"){let n=a("name"),e=Math.abs(A(a("balance"))),r=Math.abs(A(a("minPayment"))),l=Math.max(0,Number.parseFloat(a("apr"))||0);if(!n||e<=0)return;let c={id:`debt_${Date.now()}`,name:n,balanceCents:e,apr:l,minPaymentCents:r};this.state.debts=[...this.state.debts,c],this.persist(),s.reset(),this.showToast(`Added debt account "${n}".`);return}if(t==="add-goal"){let n=a("name"),e=Math.abs(A(a("target")));if(!n||e<=0)return;let r={id:`goal_${Date.now()}`,name:n,targetCents:e,currentCents:Math.max(0,A(a("current"))),monthlyContributionCents:Math.max(0,A(a("monthly"))),color:a("color")||"#22d3ee"};this.state.goals=[...this.state.goals,r],this.persist(),s.reset(),this.showToast(`Added savings goal "${n}".`)}}async handleCsvFileUpload(t){let s=await t.text(),i=it(s);if(i.length===0){this.showToast("CSV file appears empty.","err");return}let a=ot(i[0]||[]);this.csvWizard={rows:i,hasHeader:!0,mapping:a,fileName:t.name},this.render()}async handleBackupFileUpload(t){let s=await t.text();try{let i;if(pt(s)){let n=this.root.querySelector("#restore-passphrase")?.value.trim()||"";if(!n){this.showToast("This backup is encrypted. Enter its passphrase first, then re-select the file.","err");return}i=await ut(s,n)}else i=J(s);this.state=i,this.applyTheme(),this.persist(),this.showToast("Workspace restored from backup.")}catch(i){this.showToast(i.message,"err")}}render(){let t=this.state.settings.currency,s=this.state.settings.theme,i=this.state.settings.activeMonth,a=X(i,this.state.envelopes,this.state.transactions),n=[{id:"overview",label:"Overview"},{id:"budget",label:"Budget Envelopes"},{id:"transactions",label:`Transactions (${this.state.transactions.length})`},{id:"debt",label:"Debt Simulator"},{id:"forecast",label:"Forecast & Goals"},{id:"data",label:"Import & Backup"}],e="";this.activeTab==="overview"?e=this.renderOverviewTab(a):this.activeTab==="budget"?e=this.renderBudgetTab(a):this.activeTab==="transactions"?e=this.renderTransactionsTab():this.activeTab==="debt"?e=this.renderDebtTab():this.activeTab==="forecast"?e=this.renderForecastTab(a):this.activeTab==="data"&&(e=this.renderDataTab()),this.root.innerHTML=`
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
              <span class="month-label tabular">${d(D(i,!0))}</span>
              <button type="button" class="btn btn-ghost btn-icon" data-action="next-month" title="Next Month" aria-label="Next Month">&rarr;</button>
            </div>
            <select class="compact-select" data-bind="currency-select" aria-label="Currency">
              ${K.map(r=>`<option value="${r.code}" ${r.code===t?"selected":""}>${d(r.label)}</option>`).join("")}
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
          ${n.map(r=>`<button type="button" class="nav-tab ${this.activeTab===r.id?"is-active":""}" data-tab="${r.id}">${d(r.label)}</button>`).join("")}
        </nav>
      </header>

      <main class="main-container">
        ${e}
      </main>

      ${this.txModal.open?this.renderTxModal():""}
      ${this.renderToast()}

      <footer class="footer">
        LedgerMatrix v1.0.0 &bull; Press <kbd>N</kbd> to add a transaction, <kbd>/</kbd> to search &bull; 100% Private In-Browser Storage (${d(t)})
      </footer>
    `}renderToast(){return this.toast?`
      <div class="toast-container" role="status" aria-live="polite">
        <div class="toast ${this.toast.tone==="err"?"is-error":""}">
          <span>${d(this.toast.message)}</span>
          <div style="display:flex;gap:6px;align-items:center;">
            ${this.toast.undoSnapshot?'<button type="button" class="btn btn-primary btn-sm" data-action="undo-toast">Undo</button>':""}
            <button type="button" class="btn btn-ghost btn-sm" data-action="dismiss-toast" aria-label="Dismiss">&times;</button>
          </div>
        </div>
      </div>
    `:""}renderTxModal(){let t=this.txModal.editingId&&this.state.transactions.find(i=>i.id===this.txModal.editingId)||null,s=t?.date||`${this.state.settings.activeMonth}-15`;return`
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
                <input name="amount" value="${t?d(R(t.amountCents)):""}" placeholder="45.50" required />
              </div>
              <div class="field">
                <label>Type</label>
                <select name="type">
                  <option value="expense" ${t?.type!=="income"?"selected":""}>Expense</option>
                  <option value="income" ${t?.type==="income"?"selected":""}>Income</option>
                </select>
              </div>
              <div class="field">
                <label>Date</label>
                <input name="date" type="date" value="${d(s)}" required />
              </div>
              <div class="field">
                <label>Envelope Category</label>
                <select name="categoryId">
                  ${this.state.envelopes.map(i=>`<option value="${d(i.id)}" ${t?.categoryId===i.id?"selected":""}>${d(i.name)}</option>`).join("")}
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
    `}renderOverviewTab(t){let s=this.state.settings.currency,i=this.state.settings.activeMonth,a=this.state.transactions.length===0,n=Z(this.state.transactions,i,6),e=tt(i,this.state.envelopes,this.state.transactions),r=I(this.state.debts.map(m=>m.balanceCents)),l=this.state.forecast.liquidCashCents+this.state.forecast.investmentBalanceCents-r,c=_(this.state.forecast.liquidCashCents,t.essentialSpendCents,this.state.forecast.targetRunwayMonths),h=t.readyToAssignCents<0?"text-rose":t.readyToAssignCents===0?"text-emerald":"text-cyan",f=t.envelopeSummaries.filter(m=>m.status==="overspent");return`
      ${a?`
        <section class="onboarding-hero">
          <div>
            <h1>Welcome to LedgerMatrix</h1>
            <p>
              Your 100% private, local-first personal finance command center. No bank logins, no cloud servers,
              zero tracking. Explore a full 6-month interactive workspace with one click or start recording your own budget.
            </p>
          </div>
          <div class="onboarding-actions">
            <button type="button" class="btn btn-primary" data-action="load-demo">Load Realistic Demo</button>
            <button type="button" class="btn" data-action="open-tx-modal">+ Add First Transaction</button>
            <button type="button" class="btn" data-tab="data">Import Bank CSV</button>
          </div>
        </section>
      `:""}
      <section class="kpi-grid">
        <div class="card">
          <div class="kpi-label">Ready to Assign</div>
          <div class="kpi-value tabular ${h}">${d(b(t.readyToAssignCents,s))}</div>
          <div class="kpi-meta">Income ${d(b(t.incomeCents,s))} &minus; Assigned ${d(b(t.totalBudgetedCents,s))}</div>
        </div>
        <div class="card">
          <div class="kpi-label">Monthly Net Cash Flow</div>
          <div class="kpi-value tabular ${t.netCashFlowCents>=0?"text-emerald":"text-rose"}">${d(b(t.netCashFlowCents,s,{signed:!0}))}</div>
          <div class="kpi-meta">Savings rate: ${t.savingsRatePct.toFixed(1)}% &bull; Spent ${d(b(t.totalExpenseCents,s))}</div>
        </div>
        <div class="card">
          <div class="kpi-label">Estimated Net Worth</div>
          <div class="kpi-value tabular">${d(b(l,s))}</div>
          <div class="kpi-meta">Assets ${d(b(this.state.forecast.liquidCashCents+this.state.forecast.investmentBalanceCents,s))} &minus; Debt ${d(b(r,s))}</div>
        </div>
        <div class="card">
          <div class="kpi-label">Emergency Runway</div>
          <div class="kpi-value tabular ${c.status==="strong"?"text-emerald":c.status==="building"?"text-amber":"text-rose"}">${c.runwayMonths.toFixed(1)} mo</div>
          <div class="kpi-meta">Target: ${c.targetRunwayMonths} mo &bull; Essentials ${d(b(c.monthlyEssentialExpensesCents,s))}/mo</div>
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
          ${yt(n,s)}
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Spending Breakdown</h2>
              <p class="card-subtitle">Click any slice or category to filter transactions</p>
            </div>
          </div>
          ${Ct(e,s,this.filters.category)}
        </div>
      </section>

      <section class="two-col-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Envelope Health Snapshot</h2>
              <p class="card-subtitle">${f.length>0?`${f.length} overspent alert(s)`:"All envelopes within target"}</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="budget">Manage Envelopes</button>
          </div>
          <div class="envelope-list">
            ${t.envelopeSummaries.slice(0,5).map(m=>`
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;">
                    <span><i class="dot" style="background:${d(m.envelope.color)}"></i>${d(m.envelope.name)}</span>
                    <span class="tabular">
                      <strong>${d(b(m.spentCents,s))}</strong> / ${d(b(m.budgetedCents+m.rolloverCents,s))}
                    </span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${m.status}" style="width:${Math.min(100,m.utilizationPct)}%"></div>
                  </div>
                </div>
              `).join("")}
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Recent Transactions</h2>
              <p class="card-subtitle">Latest activity in ${d(D(i,!0))}</p>
            </div>
            <button type="button" class="btn btn-sm" data-tab="transactions">View All</button>
          </div>
          ${this.renderMiniTransactionsTable(i)}
        </div>
      </section>
    `}renderMiniTransactionsTable(t){let s=this.state.settings.currency,i=new Map(this.state.envelopes.map(n=>[n.id,n])),a=this.state.transactions.filter(n=>W(n.date)===t).sort((n,e)=>e.date.localeCompare(n.date)).slice(0,6);return a.length===0?`<div class="chart-empty">No transactions in ${d(D(t,!0))}.</div>`:`
      <div class="table-wrap">
        <table class="data-table">
          <tbody>
            ${a.map(n=>{let e=i.get(n.categoryId);return`
                  <tr>
                    <td class="tabular text-muted" style="white-space:nowrap">${d(n.date)}</td>
                    <td>
                      <div style="font-weight:600">${d(n.description)}</div>
                      <small class="text-muted">${d(n.type==="income"?"Income":e?.name||n.categoryId)}</small>
                    </td>
                    <td class="tabular" style="text-align:right;font-weight:700">
                      <span class="${n.type==="income"?"text-emerald":""}">
                        ${n.type==="income"?"+":"-"}${d(b(n.amountCents,s))}
                      </span>
                    </td>
                  </tr>
                `}).join("")}
          </tbody>
        </table>
      </div>
    `}renderBudgetTab(t){let s=this.state.settings.currency,i=V(this.state.recurringTemplates,this.state.settings.activeMonth);return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Zero-Based Monthly Allocation</h2>
            <p class="card-subtitle">Assign every unit of income to an envelope until Ready to Assign equals zero.</p>
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <span class="badge ${t.readyToAssignCents<0?"badge-overspent":t.readyToAssignCents===0?"badge-healthy":"badge-neutral"} tabular">
              Ready to Assign: ${d(b(t.readyToAssignCents,s))}
            </span>
            ${i>0?`<button type="button" class="btn btn-primary btn-sm" data-action="post-recurring">Post ${i} Recurring Bill(s)</button>`:""}
          </div>
        </div>

        <div class="envelope-list">
          ${t.envelopeSummaries.map(a=>{let n=a.budgetedCents+a.rolloverCents;return`
                <div class="envelope-card">
                  <div class="envelope-row-top">
                    <div class="envelope-name">
                      <i class="dot" style="background:${d(a.envelope.color)}"></i>
                      <span>${d(a.envelope.name)}</span>
                      <span class="badge badge-${a.status}">${a.status==="overspent"?"Overspent":a.status==="warning"?"Near Limit":"On Track"}</span>
                      ${a.envelope.essential?'<span class="badge badge-neutral">Essential</span>':""}
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <label style="font-size:12px;color:var(--text-secondary)">Budget:</label>
                      <input
                        type="text"
                        class="inline-budget-input tabular"
                        data-bind="envelope-budget"
                        data-id="${d(a.envelope.id)}"
                        value="${d(R(a.budgetedCents))}"
                      />
                      <button type="button" class="btn btn-sm" data-action="toggle-rollover" data-id="${d(a.envelope.id)}">
                        Rollover: ${a.envelope.rollover?"ON":"OFF"}
                      </button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-envelope" data-id="${d(a.envelope.id)}">Remove</button>
                    </div>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill ${a.status}" style="width:${Math.min(100,a.utilizationPct)}%"></div>
                  </div>
                  <div class="envelope-meta tabular">
                    <span>Spent: <strong>${d(b(a.spentCents,s))}</strong></span>
                    <span>Rollover: <strong>${d(b(a.rolloverCents,s,{signed:!0}))}</strong></span>
                    <span>Pool: <strong>${d(b(n,s))}</strong></span>
                    <span class="${a.availableCents<0?"text-rose":"text-emerald"}">
                      Available: <strong>${d(b(a.availableCents,s))}</strong>
                    </span>
                    <span>${a.utilizationPct.toFixed(1)}% used</span>
                  </div>
                </div>
              `}).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Add Category Envelope</h2>
        </div>
        <form data-form="add-envelope" class="form-grid">
          <div class="field">
            <label>Envelope Name</label>
            <input name="name" placeholder="e.g. Travel Fund" required />
          </div>
          <div class="field">
            <label>Monthly Budget</label>
            <input name="budget" placeholder="350.00" required />
          </div>
          <div class="field">
            <label>Accent Color</label>
            <input name="color" type="color" value="#10b981" style="height:38px;padding:3px;" />
          </div>
          <div class="field" style="justify-content:flex-end;">
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="rollover" checked /> Enable Rollover</label>
            <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" name="essential" /> Essential Living Cost</label>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Add Envelope</button>
          </div>
        </form>
      </div>
    `}renderTransactionsTab(){let t=this.state.settings.currency,s=this.state.settings.activeMonth,i=new Map(this.state.envelopes.map(e=>[e.id,e])),a=this.state.transactions.filter(e=>{if(this.filters.monthScope==="active"&&W(e.date)!==s||this.filters.type!=="all"&&e.type!==this.filters.type||this.filters.category&&e.categoryId!==this.filters.category||this.filters.tag&&!e.tags.some(r=>r.toLowerCase().includes(this.filters.tag.toLowerCase())))return!1;if(this.filters.search){let r=this.filters.search.toLowerCase(),l=i.get(e.categoryId)?.name.toLowerCase()||"";if(!(e.description.toLowerCase().includes(r)||l.includes(r)||e.tags.some(h=>h.toLowerCase().includes(r))))return!1}return!0}).sort((e,r)=>r.date.localeCompare(e.date)),n=V(this.state.recurringTemplates,s);return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">Transaction Ledger</h2>
            <p class="card-subtitle">Showing ${a.length} matching transaction(s)</p>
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
            ${this.state.envelopes.map(e=>`<option value="${d(e.id)}" ${this.filters.category===e.id?"selected":""}>${d(e.name)}</option>`).join("")}
          </select>
          <select data-bind="filter-type">
            <option value="all" ${this.filters.type==="all"?"selected":""}>All Types</option>
            <option value="expense" ${this.filters.type==="expense"?"selected":""}>Expenses Only</option>
            <option value="income" ${this.filters.type==="income"?"selected":""}>Income Only</option>
          </select>
          <select data-bind="filter-scope">
            <option value="active" ${this.filters.monthScope==="active"?"selected":""}>Active Month (${d(D(s,!0))})</option>
            <option value="all" ${this.filters.monthScope==="all"?"selected":""}>All Months</option>
          </select>
          <input placeholder="Filter tag..." value="${d(this.filters.tag)}" data-bind="filter-tag" />
        </div>

        ${a.length===0?'<div class="chart-empty">No transactions match the active filters. Press <kbd>N</kbd> to add one.</div>':`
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
                    ${a.map(e=>{let r=i.get(e.categoryId);return`
                          <tr>
                            <td class="tabular text-muted" style="white-space:nowrap">${d(e.date)}</td>
                            <td style="font-weight:600">${d(e.description)}</td>
                            <td>
                              ${e.type==="income"?'<span class="badge badge-healthy">Income</span>':`<span><i class="dot" style="background:${d(r?.color||"#64748b")}"></i>${d(r?.name||e.categoryId)}</span>`}
                            </td>
                            <td>${e.tags.map(l=>`<span class="tag-chip">#${d(l)}</span>`).join("")}</td>
                            <td class="tabular" style="text-align:right;font-weight:700;white-space:nowrap">
                              <span class="${e.type==="income"?"text-emerald":""}">
                                ${e.type==="income"?"+":"-"}${d(b(e.amountCents,t))}
                              </span>
                            </td>
                            <td style="text-align:right">
                              <div class="row-actions">
                                <button type="button" class="btn btn-sm" data-action="edit-tx" data-id="${d(e.id)}">Edit</button>
                                <button type="button" class="btn btn-danger btn-sm" data-action="delete-tx" data-id="${d(e.id)}">Delete</button>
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
            Post Recurring for ${d(D(s,!0))} (${n} pending)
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
                    ${this.state.recurringTemplates.map(e=>{let r=e.postedMonths.includes(s);return`
                          <tr>
                            <td style="font-weight:600">${d(e.name)}</td>
                            <td class="tabular">Day ${e.dayOfMonth}</td>
                            <td>${d(e.type==="income"?"Income":i.get(e.categoryId)?.name||e.categoryId)}</td>
                            <td class="tabular" style="text-align:right;font-weight:700">${d(b(e.amountCents,t))}</td>
                            <td><span class="badge ${r?"badge-healthy":"badge-warning"}">${r?"Posted":"Pending"}</span></td>
                            <td style="text-align:right"><button type="button" class="btn btn-danger btn-sm" data-action="delete-recurring" data-id="${d(e.id)}">Remove</button></td>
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
              ${this.state.envelopes.map(e=>`<option value="${d(e.id)}">${d(e.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Day of Month (1-28)</label><input name="day" type="number" min="1" max="28" value="1" required /></div>
          <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn">Add Template</button></div>
        </form>
      </div>
    `}renderDebtTab(){let t=this.state.settings.currency,s=Math.round(this.state.settings.extraDebtPaymentCents/100),i=st(this.state.debts,this.state.settings.extraDebtPaymentCents,this.state.settings.activeMonth);return`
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

        <div class="pill-summary">
          <div class="stat-pill">
            <small>Snowball Payoff (Smallest First)</small>
            <strong class="tabular text-amber">${i.snowball.unpayable?"Unpayable":`${i.snowball.monthsToPayoff} mo (${D(i.snowball.payoffDate,!0)})`}</strong>
            <div class="kpi-meta tabular">Interest: ${d(b(i.snowball.totalInterestCents,t))}</div>
          </div>
          <div class="stat-pill">
            <small>Avalanche Payoff (Highest APR First)</small>
            <strong class="tabular text-emerald">${i.avalanche.unpayable?"Unpayable":`${i.avalanche.monthsToPayoff} mo (${D(i.avalanche.payoffDate,!0)})`}</strong>
            <div class="kpi-meta tabular">Interest: ${d(b(i.avalanche.totalInterestCents,t))}</div>
          </div>
          <div class="stat-pill">
            <small>Avalanche Advantage</small>
            <strong class="tabular text-cyan">${d(b(Math.max(0,i.interestSavedWithAvalancheCents),t))} saved</strong>
            <div class="kpi-meta">${i.monthsSavedWithAvalanche>0?`${i.monthsSavedWithAvalanche} month(s) faster`:"Same timeline, lower interest"}</div>
          </div>
        </div>

        <div style="margin-top:18px;">
          ${$t(i,t)}
        </div>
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
                      ${this.state.debts.map(a=>`
                          <tr>
                            <td style="font-weight:600">${d(a.name)}</td>
                            <td class="tabular" style="text-align:right">${d(b(a.balanceCents,t))}</td>
                            <td class="tabular" style="text-align:right">${a.apr.toFixed(2)}%</td>
                            <td class="tabular" style="text-align:right">${d(b(a.minPaymentCents,t))}</td>
                            <td style="text-align:right"><button type="button" class="btn btn-danger btn-sm" data-action="delete-debt" data-id="${d(a.id)}">Remove</button></td>
                          </tr>
                        `).join("")}
                    </tbody>
                  </table>
                </div>
              `}
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Add Debt Account</h2></div>
          <form data-form="add-debt" class="form-grid">
            <div class="field"><label>Account Name</label><input name="name" placeholder="Credit Card / Student Loan" required /></div>
            <div class="field"><label>Current Balance</label><input name="balance" placeholder="4500.00" required /></div>
            <div class="field"><label>APR (%)</label><input name="apr" type="number" step="0.01" min="0" max="99" placeholder="19.99" required /></div>
            <div class="field"><label>Minimum Monthly Payment</label><input name="minPayment" placeholder="125.00" required /></div>
            <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Add Debt</button></div>
          </form>
        </div>
      </div>
    `}renderForecastTab(t){let s=this.state.settings.currency,i=t.incomeCents>0?t.incomeCents:6e5,a=at({startMonth:this.state.settings.activeMonth,monthlyIncomeCents:i,assumptions:this.state.forecast,debts:this.state.debts,extraDebtPaymentCents:this.state.settings.extraDebtPaymentCents,horizonMonths:12}),n=a[0],e=a[a.length-1],r=e.netWorthCents-n.netWorthCents,l=_(this.state.forecast.liquidCashCents,t.essentialSpendCents,this.state.forecast.targetRunwayMonths);return`
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div>
            <h2 class="card-title">12-Month Net-Worth & Savings Runway Forecast</h2>
            <p class="card-subtitle">Interactive compounding model driven by your savings rate, expected return, and debt payoff.</p>
          </div>
          <span class="badge badge-healthy tabular">12-Mo Gain: ${d(b(r,s,{signed:!0}))}</span>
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
            <input value="${d(R(this.state.forecast.liquidCashCents))}" data-bind="forecast-cash" />
          </div>
          <div class="field">
            <label>Current Investment Portfolio</label>
            <input value="${d(R(this.state.forecast.investmentBalanceCents))}" data-bind="forecast-invest" />
          </div>
          <div class="field">
            <label>Target Emergency Runway (Months)</label>
            <input type="number" min="1" max="24" value="${this.state.forecast.targetRunwayMonths}" data-bind="forecast-runway-target" />
          </div>
        </div>

        ${xt(a,s)}

        <div class="pill-summary">
          <div class="stat-pill"><small>Starting Net Worth</small><strong class="tabular">${d(b(n.netWorthCents,s))}</strong></div>
          <div class="stat-pill"><small>Projected 12-Mo Net Worth</small><strong class="tabular text-emerald">${d(b(e.netWorthCents,s))}</strong></div>
          <div class="stat-pill"><small>Emergency Runway</small><strong class="tabular">${l.runwayMonths.toFixed(1)} / ${l.targetRunwayMonths} mo</strong></div>
          <div class="stat-pill"><small>Runway Gap</small><strong class="tabular">${l.gapCents===0?"Funded!":d(b(l.gapCents,s))}</strong></div>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Savings Goals Tracker</h2></div>
          <div class="envelope-list">
            ${this.state.goals.length===0?'<div class="chart-empty">Create savings goals to track milestones and ETA.</div>':this.state.goals.map(c=>{let h=nt(c);return`
                        <div class="envelope-card">
                          <div class="envelope-row-top">
                            <div class="envelope-name">
                              <i class="dot" style="background:${d(c.color)}"></i>
                              <span>${d(c.name)}</span>
                            </div>
                            <button type="button" class="btn btn-danger btn-sm" data-action="delete-goal" data-id="${d(c.id)}">Remove</button>
                          </div>
                          <div class="progress-track">
                            <div class="progress-fill healthy" style="width:${h.progressPct}%;background:${d(c.color)}"></div>
                          </div>
                          <div class="envelope-meta tabular">
                            <span><strong>${d(b(c.currentCents,s))}</strong> / ${d(b(c.targetCents,s))} (${h.progressPct.toFixed(1)}%)</span>
                            <span>+${d(b(c.monthlyContributionCents,s))}/mo</span>
                            <span>${h.monthsToTarget===0?"Completed!":h.monthsToTarget===null?"Set monthly contribution":`ETA: ${h.monthsToTarget} mo`}</span>
                          </div>
                        </div>
                      `}).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Add Savings Goal</h2></div>
          <form data-form="add-goal" class="form-grid">
            <div class="field"><label>Goal Name</label><input name="name" placeholder="Emergency Reserve" required /></div>
            <div class="field"><label>Target Amount</label><input name="target" placeholder="15000.00" required /></div>
            <div class="field"><label>Saved So Far</label><input name="current" placeholder="3500.00" value="0.00" /></div>
            <div class="field"><label>Monthly Contribution</label><input name="monthly" placeholder="450.00" value="250.00" /></div>
            <div class="field"><label>Color</label><input name="color" type="color" value="#22d3ee" style="height:38px;padding:3px;" /></div>
            <div class="field" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary">Add Goal</button></div>
          </form>
        </div>
      </div>
    `}renderDataTab(){let t=this.csvWizard?.rows[0]||[],s=this.csvWizard?this.csvWizard.rows.slice(1,5):[],i=(a,n=!1)=>`
      ${n?`<option value="-1" ${a===-1?"selected":""}>\u2014 None \u2014</option>`:""}
      ${t.map((e,r)=>`<option value="${r}" ${a===r?"selected":""}>Col ${r+1}: ${d(e)}</option>`).join("")}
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
                    <div class="field"><label>Date Column</label><select data-bind="csv-map-date">${i(this.csvWizard.mapping.dateCol)}</select></div>
                    <div class="field"><label>Description Column</label><select data-bind="csv-map-desc">${i(this.csvWizard.mapping.descriptionCol)}</select></div>
                    <div class="field"><label>Amount Column (Signed)</label><select data-bind="csv-map-amount">${i(this.csvWizard.mapping.amountCol,!0)}</select></div>
                    <div class="field"><label>Debit Column (Optional)</label><select data-bind="csv-map-debit">${i(this.csvWizard.mapping.debitCol,!0)}</select></div>
                    <div class="field"><label>Credit Column (Optional)</label><select data-bind="csv-map-credit">${i(this.csvWizard.mapping.creditCol,!0)}</select></div>
                    <div class="field"><label>Category Column (Optional)</label><select data-bind="csv-map-category">${i(this.csvWizard.mapping.categoryCol,!0)}</select></div>
                  </div>
                  ${s.length>0?`
                        <div class="table-wrap" style="margin-bottom:12px;">
                          <table class="data-table">
                            <thead><tr>${t.slice(0,6).map(a=>`<th>${d(a)}</th>`).join("")}</tr></thead>
                            <tbody>
                              ${s.map(a=>`<tr>${a.slice(0,6).map(n=>`<td>${d(n)}</td>`).join("")}</tr>`).join("")}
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
            <button type="button" class="btn" data-action="load-demo">Load Realistic Demo</button>
            <button type="button" class="btn btn-danger" data-action="reset-blank">Reset to Blank Workspace</button>
          </div>
        </div>
      </div>
    `}};var Mt=document.getElementById("app");Mt&&new O(Mt);
//# sourceMappingURL=app.js.map
