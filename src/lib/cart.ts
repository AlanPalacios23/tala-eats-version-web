import type { MenuItem } from './types';
export interface CartEntry { item: MenuItem; quantity: number; }
export interface Cart { restaurantId: number|null; entries: CartEntry[]; }
export const EMPTY_CART:Cart={restaurantId:null,entries:[]};
export function addItem(cart:Cart,item:MenuItem):Cart {
 if(!item.is_available||item.stock<1)return cart;
 const same = cart.restaurantId===item.restaurant_id;
 const entries = same?cart.entries:[];
 const old=entries.find(x=>x.item.id===item.id);
 const quantity=Math.min(item.stock,Math.min(50,(old?.quantity??0)+1));
 return {restaurantId:item.restaurant_id,entries:old?
  entries.map(x=>x.item.id===item.id?{item,quantity}:x):[...entries,{item,quantity}]};
}
export function updateQuantity(cart:Cart,itemId:number,delta:number):Cart {
 const entries=cart.entries.map(e=>e.item.id!==itemId?e:{...e,quantity:Math.min(50,Math.min(e.item.stock,e.quantity+delta))}).filter(e=>e.quantity>0);
 return entries.length?{...cart,entries}:EMPTY_CART;
}
export function lineItems(cart:Cart) {
 return cart.entries.map(e=>({menu_item_id:e.item.id,quantity:e.quantity,options:'' as const}));
}
export function basketTotal(cart:Cart):number { return cart.entries.reduce((sum,e)=>sum+e.quantity*Number(e.item.price),0); }

/** Core v2 v4 customer-visible quote. Integer cents, no client price authority.
 * Current web checkout is pickup, cash, without promotions or tips.
 */
function exactCents(value:unknown):number|null{
 if(typeof value!=='string'&&typeof value!=='number')return null;
 const s=String(value);
 if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(s))return null;
 const [whole,part='']=s.split('.');
 return Number(whole)*100+Number(part.padEnd(2,'0'));
}
export function serviceFeePreviewMinor(subtotalMinor:number):number{
 if(!Number.isSafeInteger(subtotalMinor)||subtotalMinor<0||subtotalMinor>99999999999)throw Error('Subtotal inválido');
 return Math.min(2500,Math.floor((subtotalMinor*7+50)/100));
}
export function validatePickupServiceQuote(quote:unknown){
 if(!quote||typeof quote!=='object'||Array.isArray(quote))throw Error('Cotización inválida.');
 const q=quote as Record<string,unknown>;
 const subtotal=exactCents(q.subtotal),fee=exactCents(q.service_fee),total=exactCents(q.total);
 if(subtotal===null||subtotal<=0||fee===null||total===null||fee!==serviceFeePreviewMinor(subtotal)||total!==subtotal+fee||
    (q.currency!==undefined&&q.currency!=='MXN')||(q.delivery_fee!==undefined&&exactCents(q.delivery_fee)!==0)||
    (q.tip!==undefined&&exactCents(q.tip)!==0))
  throw Error('La tarifa o el total no coinciden con la política de servicio (7%, máximo $25 MXN). Actualiza la cotización.');
 return {subtotalMinor:subtotal,serviceFeeMinor:fee,totalMinor:total};
}
