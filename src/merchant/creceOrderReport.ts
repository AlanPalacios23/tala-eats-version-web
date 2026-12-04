/** Read-only merchant order archive for Tala Eats Crece.
 * Existing owner API, no commercial mutation, no customer PII in output.
 * Pagination is bounded: never claim a partial/unstable view is a ledger.
 */
import type {Order} from '../lib/types';

export const CRECE_REPORT_PAGE_SIZE=100;
export const CRECE_REPORT_PAGE_LIMIT=20;
export type CreceOrderReport=Readonly<{
 orders:readonly Order[];
 pagesRead:number;
 truncated:boolean;
}>;

function invalid(code:string):never{
 throw new Error(code);
}
// Reject coerced money: Number() accepts blank strings, hexadecimal and
// scientific notation. Preserve exact decimal values within safe centavos.
function validTotal(value:unknown):boolean{
 if(typeof value!=='string'&&typeof value!=='number')return false;
 if(typeof value==='number'&&!Number.isFinite(value))return false;
 const decimal=String(value);
 if(decimal.length>20||!/^\d+(?:\.\d{1,2})?$/.test(decimal))return false;
 const [whole,fraction='']=decimal.split('.');
 const cents=BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));
 return cents<=BigInt(Number.MAX_SAFE_INTEGER);
}
function validStatus(value:unknown):value is string{
 return typeof value==='string'&&/^[a-z][a-z0-9_]{0,63}$/.test(value);
}
function validItems(value:unknown):boolean{
 if(value==null)return true;
 if(!Array.isArray(value))return false;
 let quantity=0;
 for(const item of value){
  if(!item||typeof item!=='object'||Array.isArray(item)||
   typeof item.name_snapshot!=='string'||
   !Number.isSafeInteger(item.quantity)||item.quantity<0)return false;
  quantity+=item.quantity;
  if(!Number.isSafeInteger(quantity))return false;
 }
 return true;
}
function validOrder(row:unknown,storeId:number):row is Order{
 if(!row||typeof row!=='object'||Array.isArray(row))return false;
 const order=row as Record<string,unknown>;
 if(!Number.isSafeInteger(order.id)||Number(order.id)<=0||
   order.restaurant_id!==storeId||
   typeof order.created_at!=='string'||
   !Number.isFinite(Date.parse(order.created_at))||
   !validStatus(order.status)||
   (order.order_type!=='pickup'&&order.order_type!=='delivery')||
   (order.payment_method!=='cash'&&order.payment_method!=='stripe')||
   !validStatus(order.payment_status)||
   !validTotal(order.total))return false;
 return validItems(order.items);
}

export async function fetchCreceOrderReport(input:{
 storeId:number;
 fetchPage:(offset:number,limit:number,signal?:AbortSignal)=>Promise<unknown>;
 signal?:AbortSignal;
 maxPages?:number;
 onProgress?:(pagesRead:number,count:number)=>void;
}):Promise<CreceOrderReport>{
 if(!Number.isSafeInteger(input.storeId)||input.storeId<=0)
  return invalid('CRECE_REPORT_STORE_INVALID');
 const maxPages=input.maxPages??CRECE_REPORT_PAGE_LIMIT;
 if(!Number.isSafeInteger(maxPages)||maxPages<1||
  maxPages>CRECE_REPORT_PAGE_LIMIT)
  return invalid('CRECE_REPORT_LIMIT_INVALID');
 const orders:Order[]=[];
 const seen=new Set<number>();
 for(let page=0;page<maxPages;page++){
  if(input.signal?.aborted)
   return invalid('CRECE_REPORT_CANCELLED');
  const next=await input.fetchPage(
   page*CRECE_REPORT_PAGE_SIZE,CRECE_REPORT_PAGE_SIZE,input.signal);
  if(input.signal?.aborted)
   return invalid('CRECE_REPORT_CANCELLED');
  if(!Array.isArray(next)||next.length>CRECE_REPORT_PAGE_SIZE||
   !next.every(row=>validOrder(row,input.storeId)))
   return invalid('CRECE_REPORT_RESPONSE_INVALID');
  for(const row of next as Order[]){
   if(seen.has(row.id))
    return invalid('CRECE_REPORT_PAGES_OVERLAP');
   seen.add(row.id);
   // Project into an allowlist immediately. The API may return addresses,
   // delivery PINs or customer fields that must NEVER remain in report state.
   orders.push({
    id:row.id,restaurant_id:row.restaurant_id,
    status:row.status,created_at:row.created_at,
    order_type:row.order_type,payment_method:row.payment_method,
    payment_status:row.payment_status,total:String(row.total),
    items:Array.isArray(row.items)?row.items.map(item=>({
     name_snapshot:'',quantity:item.quantity,unit_price:'0'
    })):[]
   });
  }
  input.onProgress?.(page+1,orders.length);
  if(next.length<CRECE_REPORT_PAGE_SIZE)
   return {orders,pagesRead:page+1,truncated:false};
 }
 return {orders,pagesRead:maxPages,truncated:true};
}
