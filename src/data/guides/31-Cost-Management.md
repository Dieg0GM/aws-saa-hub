# Sección 31: Herramientas de Gestión de Costos

## La idea

Todas las herramientas de facturación de AWS suenan parecidas, así que piensa en tu factura de AWS como un presupuesto doméstico. Una herramienta es la **app del banco** donde exploras en qué se fue el dinero (Cost Explorer). Otra es la **alarma de gastos** en tu teléfono (AWS Budgets). Otra es la **caja de zapatos con cada recibo en bruto** (Cost and Usage Reports). Otra es tu **pareja suspicaz** notando que gastaste el triple de lo habitual en comida a domicilio (Cost Anomaly Detection). Otra es el **entrenador personal** diciéndote que tu membresía del gimnasio es demasiado grande para tu uso real (Compute Optimizer). El examen nunca te pide dominarlas a fondo — te pide **elegir la correcta a partir de un verbo**.

## El zoológico de herramientas

| Herramienta | Resumen en una línea | Palabras señal |
|---|---|---|
| **Cost Explorer** | Visualiza y filtra el gasto **histórico**, **pronostica ~12 meses** hacia adelante, ofrece **recomendaciones de compra de RI/Savings Plans** | "analizar", "visualizar", "qué servicio impulsa la factura" |
| **AWS Budgets** | Define umbrales de costo o uso; **alerta** (o dispara acciones) cuando el gasto real o pronosticado los cruza | "notificar", "alertar al 80%", "supera" |
| **Cost and Usage Reports (CUR)** | Los datos de facturación más **detallados** por partida individual, entregados **a S3**, consultados con **Athena** (o QuickSight) | "granular", "más detallado", "partidas individuales", "SQL" |
| **Cost Anomaly Detection** | **Machine learning** vigila el gasto y alerta sobre **picos inusuales** — sin necesidad de definir umbrales | "inesperado", "inusual", "anomalía" |
| **Compute Optimizer** | **Recomendaciones de rightsizing** con ML para EC2, volúmenes EBS, Lambda y ASGs | "sobreaprovisionado", "rightsize", "recomendar tamaño de instancia" |
| **Cost Allocation Tags** | Etiqueta recursos (equipo/proyecto) y luego desglosa costos por etiqueta — deben **activarse en la consola de Billing** | "costo por equipo/departamento/proyecto", "chargeback" |

Dos notas al pie:
- **Savings Plans / Reserved Instances** son los *descuentos por compromiso* en sí mismos (vistos junto a precios de EC2) — Cost Explorer es donde AWS **recomienda** comprarlos según tu historial.
- **Billing Conductor** — dato de nicho en una línea: crear vistas/tarifas de facturación *personalizadas* (pro forma) para mostrar costos a grupos internos o clientes.

**LA trampa:** **AWS Budgets alerta, Cost Explorer analiza.** Si el escenario pide una *notificación cuando el gasto llegue al X%*, Cost Explorer es el distractor — tiene pronósticos pero no te envía avisos. Y en sentido contrario, AWS Budgets no te dará desgloses históricos detallados.

Segundo matiz que vale un punto: las etiquetas no ayudan a la facturación **de forma retroactiva ni automática** — una Cost Allocation Tag solo empieza a aparecer en los datos de facturación **después de activarla**, y únicamente para el uso a partir de ese momento.

**La línea de decisión:** **VER** el gasto → Cost Explorer. **ALERTAR** sobre el gasto → AWS Budgets. **Detalle EN BRUTO** → CUR + Athena. Gasto **INUSUAL** → Cost Anomaly Detection. **AJUSTAR TAMAÑO (RIGHTSIZE)** → Compute Optimizer. **Chargeback por equipo** → Cost Allocation Tags.

## Patrones de preguntas

> *"Recibir una notificación cuando el gasto pronosticado alcance el 80% del presupuesto mensual"* → **AWS Budgets** (umbral + notificar = Budgets, siempre)

> *"Finanzas necesita atribuir los costos de AWS a equipos y proyectos individuales"* → **Cost Allocation Tags** (etiquetar, activar en facturación, desglosar la factura)

> *"Los analistas necesitan los datos de facturación más granulares, consultables con SQL estándar"* → **CUR + Athena** (las partidas detalladas llegan a S3; Athena es el motor SQL)

> *"Identificar instancias EC2 sobreaprovisionadas y obtener recomendaciones de tamaño"* → **Compute Optimizer** (rightsizing con ML)

> *"Recibir alertas sobre picos inesperados de gasto sin definir umbrales"* → **Cost Anomaly Detection** (el ML aprende qué es "normal" y marca lo extraño)

> *"Entender qué servicio causó el aumento de la factura del mes pasado y pronosticar el próximo trimestre"* → **Cost Explorer** (visualizar historial + pronóstico a 12 meses)

> *"Decidir cuánto compromiso de Savings Plans comprar"* → **Recomendaciones de Cost Explorer** (basadas en tu uso histórico)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Visualizar / analizar gasto, pronosticar | Cost Explorer |
| Alertar al % del presupuesto | AWS Budgets |
| Más detallado / partidas individuales / SQL | CUR + Athena |
| Pico inusual, detección con ML | Cost Anomaly Detection |
| Rightsize EC2/EBS/Lambda | Compute Optimizer |
| Costo por equipo / chargeback | Cost Allocation Tags (activar primero) |
| Recomendación de compra de RI / Savings Plans | Cost Explorer |
| Vistas internas personalizadas de facturación | Billing Conductor |

Esto cierra el rincón de gobernanza y costos del examen — a partir de aquí, cada escenario sobre "quién paga, quién ve, a quién se le avisa" debería sentirse como emparejar verbos con máquinas expendedoras.
