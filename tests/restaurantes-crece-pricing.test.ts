import {describe,expect,it} from 'vitest';
import {CRECE_PRICING,creceMoney,crecePricePreview,creceCouponPreview} from '../src/merchant/crecePricing';

describe('Crece — financial transparency in exact integer centavos',()=>{
 it('matches current standard 17% seller / 7% customer example',()=>{
  const q=crecePricePreview('250.00');
  expect(q).not.toBeNull();
  expect(q!.itemSubtotalMinor).toBe(25000n);
  expect(q!.merchantCommissionMinor).toBe(4250n);
  expect(q!.merchantBeforeAdjustmentsMinor).toBe(20750n);
  expect(q!.customerServiceMinor).toBe(1750n);
  expect(q!.customerBeforeDeliveryMinor).toBe(26750n);
  expect(CRECE_PRICING.tipCommissionBps).toBe(0n);
 });
 it('caps the 7% service fee at 2500 centavos and uses M1 half-up centavo rounding',()=>{
  const fiveHundred=crecePricePreview('500');
  expect(fiveHundred?.customerServiceMinor).toBe(2500n);
  expect(fiveHundred?.merchantCommissionMinor).toBe(8500n);
  const rounding=crecePricePreview('10.03');
  expect(rounding?.itemSubtotalMinor).toBe(1003n);
  expect(rounding?.merchantCommissionMinor).toBe(171n);
  expect(rounding?.customerServiceMinor).toBe(70n);
 });
 it('rejects invalid, negative, scientific, fractional overprecision and enormous inputs',()=>{
  for(const raw of ['', '0', '0.00', '-1', '1e10', '1.001', '1,000',
    '1,50', '000100', '1000000', 'Infinity', 'NaN', '<script>']){
   expect(crecePricePreview(raw),String(raw)).toBeNull();
  }
  expect(crecePricePreview(null)).toBeNull();
 });
 it('allows small amounts and bounded large amounts without floating point drift',()=>{
  const small=crecePricePreview('0.01');
  expect(small?.itemSubtotalMinor).toBe(1n);
  expect(small?.customerServiceMinor).toBe(0n);
  const large=crecePricePreview('999999.99');
  expect(large).not.toBeNull();
  expect(large!.customerServiceMinor).toBe(2500n);
  expect(creceMoney(large!.customerBeforeDeliveryMinor)).toContain('1,000,024.99');
 });
 it('does not allow arbitrary unsafe amounts to be formatted',()=>{
  expect(()=>creceMoney(-1n)).toThrow('CRECE_MONEY_RANGE_INVALID');
  expect(()=>creceMoney(201_000_000n)).toThrow('CRECE_MONEY_RANGE_INVALID');
 });
});

describe('Crece coupon planning uses the platform-funded base',()=>{
 it('matches backend preview for a 500 peso sale at ten percent',()=>{
  const q=creceCouponPreview('500','10');
  expect(q?.discountMinor).toBe(5000n);
  expect(q?.merchantAfterDiscountMinor).toBe(41500n);
  expect(q?.platformSubsidyMinor).toBe(5000n);
  expect(q?.platformNetMinor).toBe(6000n);
  expect(q?.customerAfterDiscountMinor).toBe(47500n);
  expect(q?.published).toBe(false);
 });
 it('supports fractional percentages and fails closed on invalid amounts',()=>{
  expect(creceCouponPreview('10.03','12.50')?.discountMinor).toBe(125n);
  for(const p of ['0','0.99','50.01','100','-5','1e1','10.001',''])
   expect(creceCouponPreview('500',p)).toBeNull();
  expect(creceCouponPreview('0.01','10')).toBeNull();
  expect(creceCouponPreview('','10')).toBeNull();
 });
});

it('preserves seller payable even if the promotion exceeds platform margin',()=>{
 const q=creceCouponPreview('500','50');
 expect(q?.merchantAfterDiscountMinor).toBe(41500n);
 expect(q?.platformNetMinor).toBe(-14000n);
 expect(q?.additionalPlatformFundingMinor).toBe(14000n);
 expect(q?.customerAfterDiscountMinor).toBe(27500n);
});

it('matches integer rounding at the $25 cap boundary',()=>{
 expect(crecePricePreview('357.07')?.customerServiceMinor).toBe(2499n);
 expect(crecePricePreview('357.08')?.customerServiceMinor).toBe(2500n);
 expect(crecePricePreview('10000')?.customerServiceMinor).toBe(2500n);
});
