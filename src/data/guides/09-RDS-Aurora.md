# Sección 9: RDS & Aurora

## La idea

Administrar tu propio servidor de base de datos significa parchear el sistema operativo, aplicar actualizaciones del motor, tomar copias de seguridad a las 2 a.m. y reconstruirlo todo cuando falla el hardware. **RDS (Relational Database Service) = AWS opera la base de datos por ti.** Eliges un motor — **MySQL, PostgreSQL, MariaDB, Oracle o SQL Server** — y AWS gestiona toda la maquinaria por debajo.

El precio de esa comodidad: **NO tienes acceso al sistema operativo**. No puedes entrar por SSH, no puedes instalar extensiones personalizadas a nivel de sistema operativo ni modificar los binarios del motor. Si una pregunta exige **configuración personalizada del motor o acceso a nivel de sistema operativo**, RDS queda descartado — la respuesta es **base de datos en EC2** (control total, todo el trabajo operativo) o **RDS Custom** (un punto intermedio para Oracle/SQL Server).

Ahora vamos con **LA distinción central — el dato de bases de datos más evaluado en todo el examen.** RDS tiene dos características que involucran "copias adicionales de tu base de datos", y existen por razones completamente distintas. Piensa en tu auto:

- **Multi-AZ es la llanta de repuesto.** Existe para el día en que algo sale mal. Nunca conduces sobre ella en la vida cotidiana.
- **Read Replicas son cajas registradoras adicionales en el supermercado.** Existen para atender a más clientes a la vez, todos los días.

| | **Multi-AZ** (disponibilidad) | **Read Replicas** (rendimiento) |
|---|---|---|
| Replicación | **Síncrona** (la standby siempre está exactamente al día) | **Asíncrona** (ligero retraso) |
| Dónde | Standby en **otra AZ** | **Misma AZ, entre AZs o entre REGIONS** |
| Cuántas | 1 standby | **Hasta 15** |
| ¿Puedes leer de ella? | **NO — CERO lecturas desde la standby** | **Sí — ese es todo su propósito** (endpoints de solo lectura) |
| Failover | **Automático, 60–120 segundos**, mediante **cambio de DNS** (mismo endpoint, nueva máquina detrás) | **Sin failover automático — solo promoción manual** |
| Resuelve | Fallo de AZ, muerte de hardware | Cargas intensivas en lectura, reportes |

**LA trampa:** *"usar la instancia standby de Multi-AZ para servir tráfico de lectura"* → **imposible**. La standby es invisible hasta que ocurre un failover — la llanta de repuesto se queda en el maletero.

**LA trampa (en espejo):** *"una Read Replica provee failover automático"* → **no**. La promoción es una decisión **manual** — lo que además hace que una réplica en otra Region sea un plan decente de **DR económico**, solo que no automático.

Y ten en cuenta: **producción usa AMBAS** — Multi-AZ para sobrevivir a fallos, Read Replicas para escalar lecturas. No compiten entre sí.

## Copias de seguridad y cifrado

- **Backups automáticos (Automated backups)** → habilitan **PITR (Point-In-Time Recovery)**, retención **máxima de 35 días**. Se eliminan cuando se elimina la instancia.
- **Snapshots manuales (Manual snapshots)** → se conservan **para siempre**, hasta que tú los elimines. **"Retener copias de seguridad por 5 años / 7 años / cumplimiento" → manual snapshot**, siempre — 35 días es el muro que los backups automáticos no pueden cruzar.

**El cifrado es una decisión de nacimiento.** Solo puedes cifrar una base de datos RDS **al crearla**. Para cifrar una base de datos existente sin cifrar, haz el baile del snapshot (esta pregunta está prácticamente garantizada):

```
unencrypted DB → snapshot → COPY the snapshot (enable encryption) → restore from encrypted copy → repoint the app
```

No puedes activar el cifrado en el sitio, ni puedes cifrar el snapshot original directamente — cifras la **copia**.

## RDS Proxy

Las bases de datos odian verse abrumadas por conexiones. Cada conexión consume memoria, y **AWS Lambda** — que puede escalar a miles de ejecuciones concurrentes en segundos — abrirá gustosamente miles de conexiones y tumbará tu base de datos. **RDS Proxy = un pool de conexiones** que se coloca frente a RDS, permitiendo que miles de clientes compartan un conjunto pequeño y precalentado de conexiones a la base de datos.

- **Lambda + RDS = RDS Proxy. Siempre.** Si esos dos aparecen en la misma oración junto con "demasiadas conexiones" o "errores de conexión", ya terminaste de leer.
- Extra: el proxy también **reduce el tiempo de failover** (mantiene las conexiones de los clientes y las redirige, en lugar de que todos vuelvan a resolver DNS).

También vale la pena recordar: **storage autoscaling** — RDS puede ampliar su almacenamiento automáticamente cuando se está quedando sin espacio ("la base de datos se queda sin disco continuamente con crecimiento impredecible" → habilitar storage autoscaling).

## Aurora

Aurora es el motor propio nativo de la nube de AWS, **compatible con MySQL y PostgreSQL** (tu aplicación se conecta de la misma manera). El truco arquitectónico: Aurora **separa el cómputo del almacenamiento**.

```
   [Writer node]  [Reader]  [Reader] ...   ← compute: disposable, pluggable
        │            │         │
   ═════╧════════════╧═════════╧═════════
     Shared storage: 6 copies across 3 AZs, self-healing,
     auto-grows to 128 TB
```

Como cada nodo se conecta al **mismo almacenamiento compartido**, un nodo escritor (writer) fallido se reemplaza simplemente promoviendo un lector (reader) que ya ve todos los datos:

- **Failover en menos de 30 segundos** (frente a 60–120 s de RDS Multi-AZ)
- **Hasta 15 réplicas con retraso de ~milisegundos** (frente a segundos asíncronos en RDS)
- **El almacenamiento crece automáticamente hasta 128 TB** — sin aprovisionamiento manual
- **Dos endpoints**: el **writer endpoint** (apunta al escritor actual, sobrevive al failover) y el **reader endpoint** (balancea la carga entre todas las réplicas). Las apps envían escrituras a uno y lecturas al otro — nunca codifiques direcciones fijas de instancias.

**Características especiales de Aurora — característica → escenario:**

| Característica | El escenario al que responde |
|---|---|
| **Aurora Serverless v2** | Cargas **con picos, impredecibles o inactivas** — bases de datos de dev/test usadas unas pocas horas al día, la capacidad se escala sola, pagas por lo que usas |
| **Aurora Global Database** | **DR entre Regions con RPO ~1 segundo, RTO <1 minuto**, además de lecturas locales de baja latencia en otros continentes. (Una Read Replica común entre Regions = replicación más lenta, promoción más lenta — el distractor económico) |
| **Aurora Cloning** | **Copia instantánea copy-on-write** de una base de datos de producción — una copia completa de staging/pruebas en minutos sin duplicar el almacenamiento |
| **Aurora Backtrack** | **Rebobinar la base de datos en el sitio** (Aurora MySQL) — *"deshacer un borrado accidental / migración fallida RÁPIDO, sin restaurar desde backup"*, sin nueva instancia, sin espera de restauración |

RPO (Recovery Point Objective) = cuántos datos puedes permitirte perder; RTO (Recovery Time Objective) = cuánto tiempo hasta estar de vuelta. El par "~1 s / <1 min" de Aurora Global Database es un número para memorizar.

## Patrones de preguntas

> *"La base de datos debe sobrevivir a un fallo de AZ sin intervención manual"* → **Multi-AZ** ("sobrevivir a fallo" + "automático" = llanta de repuesto, cambio DNS en 60–120 s).

> *"Las consultas de reportes/analítica están ralentizando la base de datos de producción"* → **Read Replica** (descargar lecturas a otra caja registradora — pero si las consultas son las *mismas repetidamente*, gana **ElastiCache**; la réplica es para consultas **diversas/complejas**).

> *"Las funciones de Lambda están agotando las conexiones de la base de datos"* → **RDS Proxy** (Lambda + RDS = Proxy, siempre).

> *"Cifrar una base de datos RDS existente sin cifrar"* → **snapshot → copiar con cifrado → restaurar** (el cifrado solo se define al crearla; este es el baile del snapshot).

> *"Una aplicación global necesita DR entre Regions con recuperación en menos de 1 minuto"* → **Aurora Global Database** (RPO ~1 s, RTO <1 min — nada más se le acerca).

> *"Una base de datos de desarrollo pasa inactiva noches y fines de semana; minimizar costos"* → **Aurora Serverless v2** (con picos/inactiva/impredecible = serverless).

> *"Se necesita una copia completa de la base de datos de producción para pruebas, de forma rápida y económica"* → **Aurora Cloning** (copy-on-write = instantáneo, casi gratis hasta que diverge).

> *"Un desarrollador ejecutó un DELETE erróneo; restaurar la base de datos a hace 5 minutos lo más rápido posible"* → **Aurora Backtrack** (rebobinar en el sitio — sin restaurar backup, sin nueva instancia).

> *"Cumplimiento exige conservar copias de seguridad de la base de datos durante 7 años"* → **Manual snapshots** (los backups automáticos tienen un tope de 35 días).

> *"La aplicación necesita acceso a nivel de sistema operativo / un motor de base de datos personalizado"* → **EC2** (o **RDS Custom** para Oracle/SQL Server) — RDS estándar no ofrece acceso al SO.

## Tarjeta de bolsillo

| Palabra clave en la pregunta | Respuesta |
|---|---|
| sobrevivir a fallo de AZ, failover automático | **Multi-AZ** (síncrono, 60–120 s, cambio DNS) |
| la standby sirve lecturas | **TRAMPA — nunca** |
| escalar lecturas, descargar reportes | **Read Replica** (asíncrona, hasta 15, promoción manual) |
| failover automático de Read Replica | **TRAMPA — la promoción es manual** |
| las mismas consultas una y otra vez | ElastiCache (no una réplica) |
| conexiones de Lambda + RDS | **RDS Proxy** |
| backups > 35 días / "retener X años" | **Manual snapshot** |
| restaurar a cualquier punto en el tiempo (≤35 días) | Automated backups / PITR |
| cifrar BD existente | **Snapshot → copiar cifrado → restaurar** |
| acceso al SO / motor personalizado | EC2 o RDS Custom |
| failover <30 s, 15 réplicas con bajo retraso, autocrecimiento a 128 TB | **Aurora** |
| carga con picos / inactiva / impredecible | **Aurora Serverless v2** |
| DR entre Regions, RPO ~1 s, RTO <1 min | **Aurora Global Database** |
| copia instantánea de producción para staging | **Aurora Cloning** |
| deshacer error rápido, sin restaurar | **Aurora Backtrack** |

Ahora sabes cómo mantener la base de datos en pie y rápida — pero cuando el tráfico de lectura del examen consiste en los *mismos* datos calientes miles de veces por segundo, incluso quince réplicas son la respuesta incorrecta, y ahí es donde el almacenamiento en caché con ElastiCache toma el relevo.
