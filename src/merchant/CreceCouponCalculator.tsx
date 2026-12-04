import {useState} from 'react';
import {Calculator,Info} from 'lucide-react';
import {creceCouponPreview,creceMoney} from './crecePricing';

export default function CreceCouponCalculator(){
 const [amount,setAmount]=useState('500.00');
 const [percent,setPercent]=useState('10');
 const result=creceCouponPreview(amount,percent);
 return <section className="crece-calculator" aria-label="Simulador de cupones no publicados">
  <div className="crece-calculator-heading"><span className="crece-calculator-icon"><Calculator size={23}/></span>
   <div><span className="crece-kicker">CUPONES · EN PREPARACIÓN</span><h2>Planea tus descuentos</h2>
   <p>Evalúa cuánto recibiría tu negocio antes de activar un cupón.</p></div>
  </div>
  <div className="crece-calculator-content">
   <div className="crece-calculator-input">
    <label htmlFor="crece-coupon-amount">Subtotal de productos (MXN)</label>
    <div className="crece-calculator-input-field"><span>$</span><input id="crece-coupon-amount" value={amount}
     onChange={e=>setAmount(e.target.value)} inputMode="decimal" maxLength={10} autoComplete="off"/></div>
    <label htmlFor="crece-coupon-percent">Descuento financiado por Tala Eats (1–50 %)</label>
    <div className="crece-calculator-input-field"><input id="crece-coupon-percent" value={percent}
     onChange={e=>setPercent(e.target.value)} inputMode="decimal" maxLength={5} autoComplete="off"/><span>%</span></div>
    <p>Tala Eats financia el descuento. Las tarifas 17 % / 7 % (servicio máximo $25 MXN) se calculan sobre el subtotal original y tu negocio conserva el mismo importe que sin promoción.</p>
   </div>
   <div className="crece-calculator-results" aria-live="polite">{result?<><div><span>Descuento</span><strong>−{creceMoney(result.discountMinor)}</strong></div>
    <div><span>Comisión del comercio</span><strong>{creceMoney(result.merchantCommissionMinor)}</strong></div>
    <div><span>Servicio al cliente</span><strong>{creceMoney(result.customerServiceMinor)}</strong></div>
    <div className="crece-calculator-total"><span>Comercio recibe (sin reducción por descuento)</span><strong>{creceMoney(result.merchantAfterDiscountMinor)}</strong></div>
    <div><span>Cliente después del descuento, sin envío</span><strong>{creceMoney(result.customerAfterDiscountMinor)}</strong></div>
    <div><span>Tala Eats cubre</span><strong>{creceMoney(result.platformSubsidyMinor)}</strong></div>
    {result.additionalPlatformFundingMinor>0n&&<div><span>Financiación adicional requerida a Tala Eats</span><strong>{creceMoney(result.additionalPlatformFundingMinor)}</strong></div>}
   </>:<p role="status" className="crece-calculator-error">Introduce un subtotal válido y un descuento entre 1 y 50 %. El descuento debe ser de al menos un centavo.</p>}</div>
  </div>
  <p className="crece-calculator-legal"><Info size={15}/> Simulación no publicada. No activa cupones ni realiza cobros, reservas o movimientos de Wallet. No incluye envío, impuestos ni otros ajustes. La promoción requiere presupuesto y autorización antes de publicarse.</p>
 </section>;
}
