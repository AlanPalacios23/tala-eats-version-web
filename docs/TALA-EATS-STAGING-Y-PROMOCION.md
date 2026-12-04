# Tala Eats | Validación de staging y promoción a Kali
Actualizado: 4 de diciembre de 2026. Estado inicial: **NO-GO producción**.

## Candidatas separadas
No fusionar ramas por antigüedad de su nombre ni promover compilaciones de distintos commits como si fueran un mismo paquete. Registrar el SHA completo, configuración de QA, evidencia de CI y operador por componente.

| Componente | Candidata | Alcance permitido antes del GO |
| --- | --- | --- |
| Web Clientes y Restaurantes | PWA PR #48, fijar el HEAD validado | Builds separados `dist` y `dist-restaurantes`. La segunda no debe contener `index.html`. |
| Web Repartidores | PWA PR #45, `86659ab2f39f27f981343249914ae12293fd2718` | Candidata independiente. No reemplazarla con `dist` de #48. Mantener acciones comerciales desactivadas fuera del escenario controlado. |
| Android, tres roles | Móvil PR #67, fijar el HEAD validado | El APK DEBUG BUILD-ONLY de CI usa un destino inerte y no es para QA funcional ni Play. Recompilar contra el destino de staging ya verificado. |
| Android Wallet, GPS y Admin | Móvil #68, #71 y #58 | Cambios independientes; no asumir que #67 los incluye. Para Admin no utilizar el APK existente contra un host sin verificar que realmente sea staging. Sin retiros ni distribución pública. |
| API compatible con clientes | Backend Node, verificar SHA y configuración del staging en Kali | Validar los clientes contra `/api/v1`. No asumir que el SHA está activo por una nota de un PR. |
| Core v2 M1–M11 y Crece | Core v2 PR #24, `72d3ae85da26925ea93aa4053d96cc820934943d` | LAB separado, un checkout existente, PM2 y PG18 efímero; no sustituye la API v1. Salud 200 y readiness/órdenes comerciales 503 son el resultado esperado en PM2 LAB. |

## Aislamiento antes de abrir una app
- El proxy de `npm run dev` está deshabilitado por defecto. Si se necesita, usar `TALA_EATS_DEV_API_ORIGIN=http://127.0.0.1:PUERTO npm run dev`, sustituyendo PUERTO por el puerto de un servicio aislado y **verificado**. No redirigirlo a la API existente de producción. El build usa `/api/v1` del mismo origen; servir estáticos en un host QA con esa ruta ligada exclusivamente al backend de staging.
- Para dispositivos QA, compilar con el origen HTTPS ya verificado del backend de pruebas y sufijo `/api/v1`. Usar `TALAEATS_API_BASE_URL` en Usuarios y `TALA_EATS_API_BASE` en Restaurante/Repartidor como `--dart-define`. No instalar artefactos que no traigan el destino QA verificado. No distribuir la variante Admin con escrituras hasta revisar su destino, rol y MFA.
- Identificar PM2, API, PostgreSQL, Redis y flags **del staging** antes de pruebas con escritura. Usar cuentas/datos de prueba, base y Redis aislados, y un proyecto FCM de pruebas. No copiar secretos ni datos de clientes. Si no se distingue stage de LIVE, detenerse.
- Verificar primero que `/api/v1/health` y `/api/v1/orders/payment-methods` sean del release esperado. Confirmar que el frontend use mismo origen y que ambas PWAs y tres roles apunten al **mismo** backend de staging.

## Evidencia mínima para promover
1. **Build y preflight:** CI verde para cada SHA; metadatos, HTML y assets correctos; probar instalación/actualización de service worker y sesión por rol. Registrar la versión anterior restaurable por portal. QA real en móvil antes de release Android.
2. **Stripe TEST:** ejecutar retiro en tienda y domicilio por separado. Obtener evento auténtico de Stripe TEST (sin dinero real) enlazado al pedido y comprobar que un evento duplicado no añade otro cobro ni otro asiento. Una pantalla de éxito o un evento generado en la suite no sustituyen esa evidencia.
3. **Entrega y efectivo:** ejecutar los otros dos cruces (efectivo en tienda/domicilio). Para domicilio verificar restaurante acepta y prepara → repartidor autorizado con GPS → PIN válido → entregado. PIN inválido no entrega; pérdida de red no duplica acciones. Registrar entrega de efectivo y conciliación; comprobar que el pedido no cierre como pagado sin evidencia.
4. **Finanzas y Crece:** reconciliar totales, comisiones y estados Wallet; ensayar reembolsos/test y confirmar que retiros, pagos LIVE, Fundadores y activación comercial de Crece queden fuera de la promoción hasta sus aprobaciones y pruebas específicas. Verificar 7 % con tope de $25 MXN, 17 % restaurante y 0 % comisión sobre propinas; no agregar un cobro adicional implícito.
5. **Kali:** cambiar por portal solo después de un plan vigente y gate de staging. El script `deploy/rc169-kali-restaurantes-static.sh --plan SHA40` inspecciona la instalación existente de Restaurantes; su `--apply` **no** es un script QA ni de Clientes/Repartidores y requiere aprobación separada. Verificar versión servida, archivos estáticos, salud API y acceso por rol inmediatamente después de cada promoción. Si falla una señal, restaurar el portal afectado al release anterior verificado y comprobar que vuelva a servir. No revertir una migración de BD automáticamente ni reactivar dinero como parte de la reversión web.

Registrar por caso: SHA(s), origen de staging, evidencia CI, rol, resultado, ID de pedido de prueba y resultado de conciliación (sin tokens, PINs ni datos personales). No marcar el flujo comercial como listo hasta que existan los cuatro casos completos.
