import {describe,it,expect} from 'vitest';
import {EMPTY_CART,addItem,updateQuantity,basketTotal,lineItems,serviceFeePreviewMinor,validatePickupServiceQuote} from '../src/lib/cart';
import type {MenuItem} from '../src/lib/types';
const product=(id:number,rid=1,stock=5):MenuItem=>({id,restaurant_id:rid,name:'Tacos',price:'25.50',is_available:true,stock});
describe('Carrito comercial - contratos sin dinero real',()=>{
 it('agrega únicamente mercancía disponible y respeta stock',()=>{
  let cart=EMPTY_CART; for(let i=0;i<10;i++)cart=addItem(cart,product(5));
  expect(cart.entries[0]?.quantity).toBe(5);
  expect(basketTotal(cart)).toBe(127.5);
 });
 it('no mezcla productos de tiendas diferentes',()=>{
  let cart=addItem(EMPTY_CART,product(1));cart=addItem(cart,product(2,99));
  expect(cart.restaurantId).toBe(99);expect(cart.entries).toHaveLength(1);
 });
 it('nunca crea pedidos vacíos ni opciones de precio inventadas',()=>{
  const c=updateQuantity(addItem(EMPTY_CART,product(1)),1,-1);
  expect(c.entries).toHaveLength(0);expect(c.restaurantId).toBe(null);
  expect(lineItems(addItem(EMPTY_CART,product(1)))).toEqual([{menu_item_id:1,quantity:1,options:''}]);
 });
 it('respeta las restricciones de disponibilidad',()=>{
  expect(addItem(EMPTY_CART,{...product(1),is_available:false})).toEqual(EMPTY_CART);
 });
});

describe('Tarifa de servicio v4',()=>{
 it('7% con máximo $25 y redondeo en centavos',()=>{
  expect([10000,20000,35707,35708,50000,100000].map(serviceFeePreviewMinor)).toEqual([700,1400,2499,2500,2500,2500]);
 });
 it('muestra solo desglose válido del servidor y no duplica tarifa',()=>{
  expect(validatePickupServiceQuote({subtotal:'500.00',service_fee:'25.00',total:'525.00',currency:'MXN',delivery_fee:'0.00'})).toEqual({subtotalMinor:50000,serviceFeeMinor:2500,totalMinor:52500});
  for(const q of [{subtotal:500,service_fee:35,total:535},{subtotal:500,total:525},{subtotal:500,service_fee:25,total:550},{subtotal:100,service_fee:25,total:125},{subtotal:500,service_fee:25,total:525,currency:'USD'},{subtotal:500,service_fee:25,total:525,delivery_fee:39}])
   expect(()=>validatePickupServiceQuote(q)).toThrow();
 });
});
