# Operación manual de pagos, disputas y reembolsos

Estado: implementado en local (2026-11-14).

## 1. Objetivo

Que una persona sin conocimiento técnico pueda responder en segundos:

- ¿A quién le tenemos que pagar?
- ¿Cuánto?
- ¿A qué cuenta?
- ¿Quién no se puede pagar todavía y por qué?
- ¿Qué acción sigue?

La UI no debe obligar a entender `orders`, `payouts`, `disputes` ni `refunds` por separado.

## 2. Problema actual

El operador tiene que revisar hasta tres apartados para una sola venta:

- Pedidos: estado de la orden e historial.
- Finanzas: payout, bloqueos y transferencia.
- Disputas: motivo por el que el pago está congelado.

Además, la UI muestra estados técnicos (`completed`, `payout_pending`, `processing`, etc.) que no explican qué hacer.

La base de datos puede seguir igual. Lo que cambia es la **vista operativa**.

## 3. Principios

1. Una venta = una fila = una acción principal.
2. El color indica qué hacer, no el estado técnico.
3. El backend decide si se puede pagar; la UI solo muestra la decisión y el motivo.
4. Disputas y reembolsos son bloqueos del pago, no módulos separados para finanzas.
5. Toda acción irreversible requiere confirmación, motivo y auditoría.
6. El detalle técnico queda disponible, pero escondido.
7. No duplicar estados en una tabla nueva desde el día uno: construir una vista derivada.

## 4. Semáforo operativo

| Color    | Significado                       | Acción esperada                                |
| -------- | --------------------------------- | ---------------------------------------------- |
| Verde    | Listo para pagar                  | Transferir y registrar pago                    |
| Amarillo | Falta algo, pero no hay conflicto | Pedir datos, esperar verificación o reintentar |
| Rojo     | No pagar                          | Resolver disputa o reembolso                   |
| Azul     | En curso o en espera automática   | No duplicar acciones; esperar o completar      |
| Gris     | Cerrado                           | Nada; consultar comprobante o historial        |

El color de estado no reemplaza al SLA. El SLA se muestra aparte:

- “Vence hoy”: alerta amarilla.
- “Vencido”: alerta roja.
- “Dentro del plazo”: texto neutro.

## 5. Estados operativos

| Estado operativo   | Texto para el operador         | Color    | Acción principal                  |
| ------------------ | ------------------------------ | -------- | --------------------------------- |
| `sin_pago`         | Esperando pago del comprador   | Gris     | Ninguna (no es tarea de finanzas) |
| `pago_en_revision` | Pago en revisión               | Amarillo | Revisar pago                      |
| `en_custodia`      | En custodia, esperando entrega | Gris     | Ninguna                           |
| `ventana_reclamo`  | Entregado, ventana de reclamo  | Azul     | Esperar                           |
| `preparando_pago`  | Preparando pago                | Azul     | Esperar unos minutos              |
| `listo_para_pagar` | Listo para pagar               | Verde    | Pagar vendedor                    |
| `pago_en_proceso`  | Pago en proceso                | Azul     | Marcar pagado o esperar           |
| `requiere_accion`  | Falta algo para pagar          | Amarillo | Pedir datos / revisar             |
| `pago_fallido`     | Pago fallido                   | Amarillo | Reintentar                        |
| `no_pagar`         | No pagar                       | Rojo     | Abrir caso                        |
| `pagado`           | Pagado al vendedor             | Gris     | Ver comprobante                   |
| `reembolsado`      | Reembolsado al comprador       | Gris     | Ver caso                          |
| `cerrado`          | Cancelado o vencido            | Gris     | Ninguna                           |

## 6. Mapa desde los estados actuales

| Situación actual                                                     | Estado operativo   |
| -------------------------------------------------------------------- | ------------------ |
| Orden `pending_payment` sin pago exitoso                             | `sin_pago`         |
| Pago `OVERPAID`, `UNDERPAID` u orden `payment_review`                | `pago_en_revision` |
| Orden `paid` o `handover_pending`                                    | `en_custodia`      |
| Orden `delivered` con ventana de reclamo vigente                     | `ventana_reclamo`  |
| Orden `delivered` con ventana vencida y job pendiente                | `preparando_pago`  |
| Orden `completed`, payout `pending` sin bloqueo                      | `listo_para_pagar` |
| Orden `completed`, payout `pending` con falta de KYC, cuenta o datos | `requiere_accion`  |
| Payout `processing` u orden `payout_pending`                         | `pago_en_proceso`  |
| Payout `failed`                                                      | `pago_fallido`     |
| Disputa `open` o `under_review`                                      | `no_pagar`         |
| Refund `PENDING`                                                     | `no_pagar`         |
| Payout `paid` u orden `paid_out`                                     | `pagado`           |
| Orden `refunded` o refund `SUCCESS`                                  | `reembolsado`      |
| Orden `cancelled` o `expired`                                        | `cerrado`          |

## 7. Motivos de bloqueo en lenguaje humano

| Motivo técnico                  | Texto operativo                     | Color    |
| ------------------------------- | ----------------------------------- | -------- |
| `kyc_not_approved`              | Verificación de identidad pendiente | Amarillo |
| `payout_account_missing`        | Falta cuenta de cobro               | Amarillo |
| `payout_account_pending_review` | Cuenta de cobro en revisión         | Amarillo |
| `holder_mismatch`               | Titular distinto al verificado      | Amarillo |
| `seller_missing`                | Cuenta del vendedor no disponible   | Amarillo |
| `seller_unavailable`            | Vendedor no disponible              | Amarillo |
| `dispute_open`                  | Disputa abierta                     | Rojo     |
| `refund_pending`                | Reembolso en curso                  | Rojo     |
| `order_refunded`                | Orden ya reembolsada                | Gris     |
| `order_cancelled`               | Orden cancelada                     | Gris     |

## 8. Pantalla principal: Pagos

Ruta propuesta: `/admin/pagos`.

### Cabecera

Seis indicadores:

- Listos para pagar: cantidad y monto.
- En proceso: cantidad y monto.
- Con atención: cantidad de amarillos.
- No pagar: cantidad de rojos.
- Pagados esta semana: cantidad y monto.
- SLA vencidos: cantidad, en rojo.

### Pestañas

- Listos.
- En proceso.
- Con atención.
- No pagar.
- Pagados.
- Todos.

“Con atención” muestra solo amarillos. “No pagar” muestra solo rojos. No se mezclan.

### Fila

Cada fila muestra:

- Título de la publicación y comprador.
- Vendedor y monto a pagar.
- Cuenta de cobro: alias/CBU enmascarado y titular.
- Motivo del bloqueo, si existe.
- Fecha de completado y SLA.
- Estado operativo con color.
- Una acción principal.
- Enlace “Ver caso”.

Ejemplo verde:

> Campera negra · Comprador: Ana  
> Vendedor: Juan Pérez · $18.000  
> Alias juan.cobros · Coincide con KYC  
> Completada hace 2 días · SLA 1 día  
> Verde: Listo para pagar  
> [Iniciar pago] [Ver caso]

Ejemplo amarillo:

> Campera negra · Comprador: Ana  
> Vendedor: Juan Pérez · $18.000  
> Falta cuenta de cobro  
> Completada hace 2 días  
> Amarillo: Falta algo para pagar  
> [Notificar al vendedor] [Ver caso]

Ejemplo rojo:

> Campera negra · Comprador: Ana  
> Vendedor: Juan Pérez · $18.000  
> Disputa abierta  
> Completada hace 2 días  
> Rojo: No pagar  
> [Abrir caso]

## 9. Detalle único de la venta

Ruta propuesta: `/admin/pagos/[orderId]`.

Debe mostrar todo en una sola página:

- Producto y personas.
- Desglose de dinero:
  - Total pagado por el comprador.
  - Tasa de REBIA.
  - Monto del vendedor.
  - Reembolsos, si existen.
- Estado operativo y acción principal.
- “Qué falta” con explicación humana.
- Cuenta de cobro y validación con KYC.
- Pago original del comprador.
- Payout.
- Disputa, si existe.
- Reembolsos, si existen.
- Historial combinado.
- Auditoría.

El historial debe mezclar:

- Compra creada.
- Pago acreditado.
- Entrega confirmada.
- Ventana de reclamo finalizada.
- Venta completada.
- Payout creado.
- Payout en proceso.
- Transferencia realizada.
- Disputa o reembolso, si aplica.

No separar “historial de orden” e “historial de payout”.

## 10. Acciones

### Pagar vendedor

Se mantienen dos pasos explícitos para que el operador no confunda “iniciar” con “transferir”.

Paso 1 — Iniciar pago:

- Disponible en verde.
- Muestra vendedor, monto y cuenta de cobro.
- Confirma: “Voy a iniciar el pago”.
- La venta pasa a azul “Pago en proceso”.

Paso 2 — Confirmar transferencia:

- Disponible en azul.
- Muestra vendedor, monto, cuenta y fecha.
- Pide el “ID de operación”.
- Confirmación explícita: “Ya realicé la transferencia”.
- La venta pasa a gris “Pagado al vendedor”.

No se puede confirmar una transferencia sin haber iniciado el pago. No se puede iniciar dos veces.

### Notificar al vendedor

Para amarillos por datos faltantes:

- Verificación pendiente.
- Cuenta de cobro faltante.
- Cuenta en revisión.
- Titular distinto.

Debe enviar notificación in-app y mostrar el texto sugerido.

### Reintentar pago

Para payouts fallidos. Pide motivo de reintento y vuelve a “En proceso”.

### Abrir caso

Para rojos:

- Disputa abierta.
- Reembolso en curso.

Abre el mismo detalle, en la sección del caso.

### Reembolsar comprador

No debe ser una acción primaria en la lista. Debe estar dentro del caso o del detalle.

Reglas:

- Se devuelve al comprador por el pago original.
- No se escribe una cuenta de destino manual.
- El máximo reembolsable es el precio del artículo menos el cupón aplicado. La Tasa de REBIA y el punto medio no se devuelven.
- Reembolso total del artículo: anula payout pendiente y cierra la venta como reembolsada.
- Reembolso parcial del artículo: permitido fuera de una disputa en las etapas que ya soporta el backend. No se permite si el payout ya fue pagado. Queda pendiente una batería de tests específica para parciales.
- Si la orden ya está completada o el payout está en proceso, el parcial se sigue derivando a disputa por ahora.
- Si el payout ya fue pagado, no se permite reembolso directo.

### Resolver disputa

Solo soporte/admin.

Opciones:

- Reembolsar dinero.
- Emitir cupón.
- Rechazar disputa.

El resultado actualiza automáticamente el estado operativo del pago:

- Reembolso: rojo/gris, deja de ser pagable.
- Cupón: gris, sin pago al vendedor.
- Rechazo: vuelve a verde si el payout estaba congelado.

## 11. Pestañas de soporte

La bandeja de Disputas puede seguir existiendo para soporte, pero debe ser la misma información:

- Disputa abierta.
- Orden asociada.
- Vendedor/comprador.
- Impacto en el pago.
- Resolución.

Finanzas no debería necesitar entrar a Disputas para decidir si paga. Solo ve “No pagar: disputa abierta” y “Abrir caso”.

## 12. Permisos

| Rol       | Pagos         | Reembolsos | Disputas    | Configuración      |
| --------- | ------------- | ---------- | ----------- | ------------------ |
| admin     | Ver y operar  | Sí         | Sí          | Ver (solo lectura) |
| finance   | Ver y operar  | Sí         | Ver impacto | No                 |
| support   | Ver (lectura) | No         | Resolver    | No                 |
| moderator | No            | No         | No          | No                 |

## 13. Contrato de la vista operativa

La vista debe venir calculada desde el backend. La UI no debe inferir si se puede pagar.

Campos mínimos por fila:

- `orderId`
- `listingTitle`
- `buyer`
- `seller`
- `amounts`
- `operationalStatus`
- `operationalLabel`
- `explanation`
- `severity`
- `primaryAction`
- `blockReasons[]`
- `payoutStatus`
- `disputeStatus`
- `refundStatus`
- `completedAt`
- `claimWindowEndsAt`
- `slaDueAt`
- `slaState`
- `timeline`

La fuente de verdad sigue siendo las tablas actuales. Si el volumen crece, se puede materializar la vista, pero no crear un estado paralelo que pueda divergir.

## 14. Qué pasa con las pantallas actuales

Migración propuesta:

1. Crear `/admin/pagos` y `/admin/pagos/[orderId]` como vista principal de finanzas/admin.
2. Dejar `/admin/finanzas` fuera de la navegación principal; solo acceso directo para conciliación.
3. Mantener `/admin/disputas` para soporte.
4. Mantener `/admin/pedidos` para seguimiento de compras de soporte, no para pagar.
5. Mantener `/admin/ganancias` como reporte.
6. Cuando la nueva vista esté validada, sacar de la navegación las acciones duplicadas.

No se elimina nada de entrada. Se construye la vista nueva y se retira lo viejo cuando ya cubra el flujo.

## 15. Criterios de aceptación

- Un operador puede decidir si paga o no en menos de 10 segundos por fila.
- Cada fila tiene una sola acción principal.
- “Con atención” y “No pagar” son pestañas separadas y no se mezclan.
- Iniciar el pago y confirmar la transferencia son acciones separadas.
- No hace falta abrir Pedidos, Finanzas y Disputas para pagar una venta.
- Todo amarillo y rojo explica el motivo en lenguaje humano.
- Una disputa abierta mueve la venta a rojo automáticamente.
- Un reembolso pendiente mueve la venta a rojo automáticamente.
- Al resolver una disputa, la venta vuelve sola al flujo que corresponda.
- Al pagar, el operador no puede transferir dos veces por error.
- Todas las acciones quedan auditadas.
- El detalle técnico sigue disponible para admin.

## 16. Decisiones cerradas

1. Pagar mantiene dos pasos: iniciar pago y confirmar transferencia.
2. “Con atención” y “No pagar” son pestañas separadas.
3. Soporte puede ver la bandeja de pagos en modo lectura.
4. El reembolso parcial fuera de disputa se permite por ahora; requiere tests específicos.
5. La configuración se muestra en el panel, pero no se edita desde ahí. Los valores se cambian en código/deploy.

## 17. Configuración

La pantalla de configuración queda como **solo lectura**.

- Muestra los valores efectivos: Tasa, midpoint, ofertas, reclamos, disputas, cupones, reseñas y SLA.
- No muestra inputs editables ni botón de guardar.
- `PUT /config` y el formulario de edición fueron retirados.
- La fuente de verdad pasa a `DEFAULT_CONFIG` en código.
- Cambiar un valor requiere modificar código y desplegar.
- La tabla `config` deja de ser la fuente de verdad; si se conserva, es solo para lectura/observabilidad temporal.

## 18. Fuera de alcance

- Payouts automáticos.
- Integración con banco o courier.
- Cambiar la custodia o la figura legal.
- Reemplazar el proveedor de pagos.
- Reescribir las tablas actuales.
- Volver editable la configuración desde el panel.
