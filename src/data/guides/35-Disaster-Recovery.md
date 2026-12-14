# Sección 35: Disaster Recovery

## La idea

Disaster Recovery (DR) responde a una sola pregunta: *cuando una Region entera se incendia, ¿qué tan rápido vuelves a operar y cuántos datos perdiste?* Dos números lo definen todo:

- **RPO — Recovery Point Objective**: **pérdida máxima aceptable de datos**. ¿Cuánto hacia atrás se rebobina la cinta? Si haces respaldos cada noche, tu RPO es de hasta 24 horas de trabajo perdido.
- **RTO — Recovery Time Objective**: **tiempo máximo aceptable de inactividad**. ¿Cuánto tardas en volver a atender clientes?

```
 last backup          DISASTER              back online
──────●───────────────────✖───────────────────────●──────▶ time
      ◀───── RPO ─────────▶◀───────── RTO ────────▶
       (data you lost)        (time you were down)
```

Piensa en las estrategias de DR como **tipos de llantas de repuesto**. Backup & Restore es *no llevar repuesto — llamar a una grúa*. Pilot Light es una *llanta temporal compacta en la cajuela*. Warm Standby es una *llanta completa ya inflada*. Multi-Site Active-Active es *un segundo auto idéntico conduciendo a tu lado*. Mejores repuestos cuestan más dinero mantenerlos listos; el examen siempre pide la opción **más económica que cumpla el RPO/RTO indicado** — la misma lógica de "eliminar y luego elegir la más barata" que usaste para las clases de almacenamiento de Amazon S3.

## Las cuatro estrategias

| Estrategia | RTO | RPO | Costo | Qué corre en la Region de DR |
|---|---|---|---|---|
| **Backup & Restore** | Horas | Horas | $ más barata | Nada — respaldos en S3, reconstrucción tras el desastre |
| **Pilot Light** | Decenas de minutos | Minutos–segundos | $$ | Solo el núcleo: **BD replicada continuamente, servidores apagados/mínimos** |
| **Warm Standby** | Minutos | Segundos | $$$ | **Copia completa a escala REDUCIDA siempre ejecutándose** → escalar al ocurrir el desastre |
| **Multi-Site Active-Active** | ~Cero | ~Cero | $$$$ | Capacidad completa en ambas Regions, atendiendo tráfico en vivo |

Frases señal:

- "**Huella mínima de DR**, base de datos replicada continuamente, cómputo lanzado solo ante un desastre" → **Pilot Light** (la llama piloto está encendida; el horno está apagado).
- "Una versión más pequeña del entorno completo está **siempre ejecutándose**" → **Warm Standby**.
- "**Cero tiempo de inactividad**, ambas Regions activas" → **Multi-Site Active-Active**.
- "Menor costo, un RTO de horas es aceptable" → **Backup & Restore**.

**LA trampa:** **no compres una llanta de repuesto mejor de la que pide la pregunta.** Si el RTO es de "unas pocas horas", Multi-Site Active-Active es incorrecta aunque sea "mejor" — falla en el calificador de costo.

## El elenco de apoyo

| Servicio | Rol en DR |
|---|---|
| **Aurora Global Database** | Replicación entre Regions, **RPO ~1 segundo, RTO < 1 minuto** |
| **DynamoDB Global Tables** | NoSQL multi-Region y multiactivo — escrituras en cualquier lugar |
| **S3 Cross-Region Replication (CRR)** | Objetos copiados a un bucket en otra Region |
| **AWS Backup** | **Planes de respaldo centralizados entre servicios** (EBS, RDS, DynamoDB, EFS…) + **Vault Lock** para respaldos inmutables |
| **Elastic Disaster Recovery (DRS)** | **Replicación continua a nivel de bloque de servidores** (on-premises o EC2) hacia AWS — DR económico para servidores migrados, RPO en segundos / RTO en minutos |
| **Route 53 failover routing** | Falla el health check → DNS desvía el tráfico hacia la Region de DR |
| **DMS** | Database Migration Service — también realiza replicación continua entre bases de datos |

## Cómo responder cualquier pregunta de DR

1. Encuentra los **valores de RPO/RTO** indicados (o palabras como "cero tiempo de inactividad").
2. **Elimina** las estrategias que no pueden cumplirlos.
3. Elige la **sobreviviente más económica**.

## Patrones de preguntas

> *"RTO de 10 minutos, RPO de segundos, manteniendo costos razonables"* → **Warm Standby** (Multi-Site Active-Active también funciona pero cuesta más; Pilot Light es demasiado lento)

> *"Se necesita DR al MENOR costo; se aceptan horas de inactividad"* → **Backup & Restore** (la estrategia más barata que cumple un RTO relajado)

> *"La aplicación debe sobrevivir a la caída de una Region con cero tiempo de inactividad y cero pérdida de datos"* → **Multi-Site Active-Active** (única opción con RPO/RTO ~cero)

> *"Base de datos replicada continuamente a la Region de DR; EC2 se lanza solo durante un desastre"* → **Pilot Light** (datos principales activos, cómputo apagado)

> *"Administrar y automatizar de forma centralizada los respaldos de EBS, RDS y DynamoDB en toda la organización"* → **AWS Backup** (un solo servicio, planes de respaldo + Vault Lock)

> *"DR rentable para 200 servidores on-premises hacia AWS"* → **Elastic Disaster Recovery (DRS)** (replicación continua por bloques, costo mínimo hasta el failover)

> *"Base de datos relacional global con RPO entre Regions de ~1 segundo"* → **Aurora Global Database** (RPO de 1 s, RTO menor a un minuto)

> *"Enrutar automáticamente a los usuarios hacia la Region en espera cuando falla la primaria"* → **Route 53 failover routing con health checks**

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Pérdida máxima de datos | RPO |
| Tiempo máximo de inactividad | RTO |
| Más económica, RTO en horas | Backup & Restore |
| BD replicada, servidores apagados | Pilot Light |
| Copia a escala reducida siempre activa | Warm Standby |
| RPO/RTO cero, ambas activas | Multi-Site Active-Active |
| Relacional con RPO 1 s / RTO <1 min | Aurora Global Database |
| NoSQL multi-Region multiactivo | DynamoDB Global Tables |
| Respaldos centralizados entre servicios | AWS Backup (+ Vault Lock) |
| Replicar servidores on-premises para DR | Elastic Disaster Recovery (DRS) |
| Failover DNS hacia Region de DR | Route 53 failover routing |

Ya tienes toda la caja de herramientas — es momento de afilarla contra los trucos favoritos del examen: las trampas clásicas y los combos imprescindibles.
