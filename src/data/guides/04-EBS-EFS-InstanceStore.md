# Sección 4: EBS, EFS & Instance Store

## La idea

Tu instancia EC2 necesita un lugar donde guardar sus archivos. AWS te ofrece tres tipos muy distintos de "lugar", y al examen le encanta hacerte elegir entre ellos.

Esta es la analogía: imagina tu instancia como un escritorio en una oficina.

- **EBS (Elastic Block Store)** es tu **disco duro externo personal** conectado a tu escritorio. En realidad es un disco conectado por red (los datos viven en servidores de almacenamiento separados, no dentro de tu computadora), pero se siente local. Lo desconectas de un escritorio y lo conectas en otro. Es *solo tuyo*.
- **EFS (Elastic File System)** es la **carpeta compartida en red** que toda la oficina monta. Todos ven los mismos archivos al mismo tiempo.
- **Instance Store** es el **bloc de notas pegado al propio escritorio**. Rapidísimo para garabatear — pero cuando devuelves el escritorio, el bloc de notas va a la trituradora.

Tres tipos de almacenamiento, tres personalidades: **privado y persistente (EBS), compartido (EFS), rápido pero desechable (Instance Store).** Veámoslos uno por uno.

## EBS: tu disco duro conectado por red

Reglas del juego — cada una se evalúa en el examen:

- Un volumen EBS vive en **exactamente una Availability Zone**. Para moverlo a otra AZ, tomas un snapshot y restauras el snapshot allá.
- Se adjunta a **una sola instancia a la vez** — con una excepción: **io1/io2 Multi-Attach**, que permite a hasta **16 instancias en la misma AZ** adjuntar el mismo volumen (solo para software consciente de clúster, no para sistemas de archivos comunes).
- **Persiste independientemente** de la instancia — el disco sobrevive al escritorio...
- ...**salvo** por las banderas de eliminación: el **volumen raíz** se crea automáticamente y tiene **`DeleteOnTermination = true` por defecto** (si terminas la instancia, pierdes el disco raíz). **Los volúmenes adicionales adjuntos vienen en `false` por defecto** — sobreviven. Así que *"el volumen raíz debe sobrevivir a la terminación"* → **desactivar `DeleteOnTermination`** en el volumen raíz.
- Un volumen adicional recién adjunto es un **disco en bruto (raw disk)**: debes **formatearlo, montarlo y añadirlo a `/etc/fstab`** tú mismo, o desaparecerá de la tabla de montaje al reiniciar.

### El único eje que decide todo: IOPS vs Throughput

Cada pregunta de EBS en el fondo pregunta: ¿esta carga trata sobre **muchas operaciones pequeñas y aleatorias** o sobre **grandes flujos secuenciales**?

- **IOPS** (operaciones de entrada/salida por segundo) = **muchas lecturas/escrituras pequeñas y aleatorias**. Eso es lo que hacen las **bases de datos** — saltar por todo el disco tomando filas diminutas.
- **Throughput** (MB/s) = lecturas/escrituras **grandes y secuenciales**. Eso es **big data, procesamiento de logs, ETL, streaming** — recorrer archivos gigantes de principio a fin.

El árbol de decisión completo:

```
Random I/O? Database? Boot volume?
        │
        ▼ yes                          no ▼ (big sequential data)
      SSD                                HDD  ← cannot be a boot volume!
        │                                 │
  ≤ 16,000 IOPS?                   accessed frequently?
   │          │                     │            │
   ▼ yes      ▼ no                  ▼ yes        ▼ no (cold)
  gp3      io1/io2                 st1          sc1
 (default) (provisioned IOPS;   (throughput-  (cheapest
            io2 Block Express    optimized     EBS there is)
            → 256,000 IOPS,      HDD)
            sub-ms latency,
            Multi-Attach)
```

**El umbral de 16,000 IOPS decide la mayoría de las preguntas.** ¿Necesitas 12,000 IOPS? `gp3` lo logra (y de forma económica). ¿Necesitas 50,000? Solo `io1`/`io2` pueden. ¿Necesitas hasta **256,000 IOPS con latencia inferior al milisegundo**? **`io2 Block Express`.** Y recuerda: **los volúmenes HDD (`st1`/`sc1`) nunca pueden ser volúmenes de arranque (boot volumes).**

### gp2 vs gp3: la pregunta de dinero gratis

| | gp2 (anterior) | gp3 (nuevo) |
|---|---|---|
| IOPS | **atados al tamaño: 3 IOPS por GB**, con ráfaga a 3,000 | **base de 3,000 IOPS + 125 MB/s en CUALQUIER tamaño** |
| Escalar rendimiento | debes agrandar el volumen para subir IOPS | **aprovisionar IOPS y throughput de forma independiente** |
| Precio | referencia | **~20% más barato** |

En `gp2`, querer más IOPS implicaba comprar almacenamiento que no necesitabas. `gp3` rompió esa cadena. Así que en el momento en que una pregunta menciona **gp2**, la respuesta es casi siempre **"migrar a gp3"**. Y *"necesita más IOPS sin pagar por más almacenamiento"* → **gp3** (aprovisionamiento independiente). Es el almuerzo gratis favorito del examen.

### Snapshots: la máquina del tiempo

- Los snapshots son **copias de seguridad incrementales almacenadas en Amazon S3** — solo guardan los bloques modificados después del primero, por lo que son económicos.
- Puedes **copiar un snapshot a otra Region** — esa es la respuesta para **recuperación ante desastres (DR) entre Regions** ("respaldar datos de EBS en otra Region" → tomar snapshot y copiarlo allá).
- **Snapshot Archive tier**: **~75% más barato**, pero la restauración tarda **24–72 horas**. Palabra clave: "rara vez restaurado, minimizar costo de snapshots".
- **Recycle Bin**: reglas de retención que atrapan snapshots eliminados por accidente para que puedas recuperarlos.
- **Fast Snapshot Restore (FSR)**: normalmente un volumen restaurado desde un snapshot se carga de forma diferida (la primera lectura de cada bloque es lenta). FSR lo precalienta para obtener **rendimiento completo al instante — pero es costoso**. Palabra clave: "sin latencia en el primer acceso tras restaurar".
- **Data Lifecycle Manager (DLM)**: **automatiza** la creación, retención y eliminación de snapshots según un calendario. "Automatizar respaldos de EBS" → DLM.

### Cifrado: el baile de copia de snapshot

El cifrado es contagioso en el buen sentido: **un volumen cifrado produce snapshots cifrados, y los snapshots cifrados producen volúmenes cifrados.** Todo lo que deriva de ahí lo hereda, prácticamente sin penalización de rendimiento.

Pero **no puedes activar el cifrado en el sitio sobre un volumen existente sin cifrar**. La coreografía exigida por el examen:

```
unencrypted volume → snapshot it → COPY the snapshot (enable encryption
on the copy) → create a new volume from the encrypted copy → swap it in
```

Cualquier pregunta sobre "cifrar un volumen EBS existente" está evaluando si conoces este baile de **snapshot → copiar cifrado → restaurar**.

## EFS: la carpeta compartida en red

**EFS (Elastic File System)** es un sistema de archivos gestionado **NFS** (Network File System — el protocolo clásico de carpetas compartidas de Linux). Sus rasgos de personalidad:

- **Montado por muchas instancias a la vez, a través de múltiples Availability Zones.** Ese es todo su propósito — EBS es una-instancia-una-AZ; EFS es el disco compartido de toda la oficina.
- **SOLO Linux.** **LA trampa:** **las instancias Windows no pueden montar EFS. Almacenamiento compartido para Windows → FSx for Windows File Server** (protocolo SMB, integración con Active Directory). Lee el sistema operativo en la pregunta antes de responder "EFS".
- **Elástico**: crece y se encoge automáticamente; **pagas por GB realmente usado**, sin planificación de capacidad.
- Más caro por GB que EBS — pero no pagas espacio sin usar, y las clases de ciclo de vida recuperan gran parte del costo.

Controles que puedes ajustar (el examen busca reconocimiento, no profundidad):

| Control | Opciones | Cuándo elegirlo |
|---|---|---|
| Modo de rendimiento (Performance mode) | **General Purpose** (por defecto) / **Max I/O** | Max I/O = miles de clientes concurrentes, tolera mayor latencia (big data) |
| Modo de throughput | **Elastic** (recomendado) / Provisioned / Bursting | Elastic = escala el throughput automáticamente, el valor moderno por defecto |
| Ciclo de vida (Lifecycle) | Standard → **Infrequent Access (IA)** → **Archive** | Mueve automáticamente archivos fríos a niveles más baratos → grandes ahorros (~90%+ en IA) |

**El caso de uso emblemático:** una flota de instancias detrás de un Auto Scaling Group que deben ver todas los mismos archivos — **cargas de usuarios, contenido CMS, `wp-content` de WordPress**. "Múltiples instancias EC2 necesitan acceso compartido a los mismos archivos (Linux)" → **EFS**, siempre.

## Instance Store: el bloc de notas pegado al escritorio

**Instance Store** es disco físico **dentro de la propia máquina host** — sin ningún salto de red. Consecuencias:

- **El almacenamiento más rápido que ofrece EC2** — el Instance Store NVMe alcanza **millones de IOPS**, muy por encima de lo que EBS puede lograr.
- **EFÍMERO** (temporal): los datos **se pierden cuando la instancia se detiene (stop), hiberna o termina** — aunque **sobreviven a un reinicio (reboot)** (un reboot permanece en el mismo host; un stop puede moverte a otro distinto, y el escritorio de otro tiene un bloc de notas diferente).
- **No se puede desconectar, no se puede hacer snapshot** mediante mecanismos de EBS, y el tamaño viene fijado por el tipo de instancia.

Usos legítimos: **caché, búfer, espacio temporal (scratch space), archivos temporales de procesamiento** o datos que de todas formas se **replican en la capa de aplicación** (los nodos de Cassandra se replican entre sí, por lo que perder el disco local de un nodo es manejable).

**LA trampa:** *"los IOPS más altos posibles Y los datos deben persistir"* — Instance Store gana el concurso de IOPS pero reprueba persistencia. La respuesta es **EBS io2 (Block Express)**. La palabra **"persistir"** descalifica a Instance Store al instante.

## La alineación de los cinco almacenamientos

| Almacenamiento | En una línea |
|---|---|
| **Instance Store** | El más rápido, físico, efímero — solo caché/scratch/datos replicados |
| **EBS** | Dispositivo de bloques en red, una instancia (casi siempre), una AZ, persistente — volúmenes de arranque y bases de datos |
| **EFS** | Carpeta compartida NFS, multi-AZ, muchas instancias Linux, pago por uso — contenido compartido |
| **FSx** | Sistemas de archivos de terceros gestionados — **FSx for Windows File Server (SMB/AD)** o **FSx for Lustre** para HPC |
| **Amazon S3** | Almacenamiento de objetos sobre HTTP — no es un disco en absoluto; las apps hablan con él vía API, prácticamente ilimitado |

## Patrones de preguntas

> *"Una base de datos necesita 12,000 IOPS de forma rentable"* → **gp3** (por debajo de la línea de 16,000, y gp3 aprovisiona IOPS de forma económica)

> *"Una base de datos crítica necesita 50,000 IOPS"* → **io1/io2** (por encima de 16,000, solo juegan SSD de IOPS aprovisionados; sub-ms o 256k IOPS → io2 Block Express)

> *"Procesamiento secuencial de grandes archivos de logs, enfocado en throughput, rentable"* → **st1** (grande + secuencial = HDD; acceso frecuente = st1, archivo frío = sc1 — y ninguno puede ser boot volume)

> *"Un volumen gp2 necesita más IOPS pero no más almacenamiento"* → **migrar a gp3** (gp2 ata los IOPS al tamaño; gp3 los aprovisiona de manera independiente y es ~20% más barato)

> *"Una flota de instancias Linux en un Auto Scaling Group debe compartir archivos subidos"* → **EFS** (muchos montajes + multi-AZ + NFS = la carpeta compartida)

> *"Instancias Windows necesitan almacenamiento compartido con integración de Active Directory"* → **FSx for Windows File Server** (EFS es solo para Linux — LA trampa)

> *"El almacenamiento más rápido posible para datos temporales de scratch/caché"* → **Instance Store** ("temporal" lo habilita; millones de IOPS, ser efímero está bien aquí)

> *"Almacenamiento de altos IOPS cuyos datos deben persistir tras detener la instancia"* → **EBS io2, no Instance Store** ("persistir" descalifica al bloc de notas)

> *"El volumen de datos debe sobrevivir a la terminación de la instancia"* → **`DeleteOnTermination = false`** (el volumen raíz viene en `true` por defecto y los volúmenes extra en `false` — revisa a cuál se refiere la pregunta)

> *"Cifrar un volumen EBS existente sin cifrar"* → **snapshot → copiar con cifrado habilitado → crear volumen desde la copia cifrada** (no existe activación en el sitio)

> *"Respaldar volúmenes EBS en otra Region para DR de forma automática"* → **Snapshots programados con Data Lifecycle Manager (DLM) + copia de snapshots entre Regions** (los snapshots viven en S3 y se copian entre Regions)

> *"Múltiples instancias deben adjuntar el mismo volumen de bloques en una AZ (software de clúster)"* → **io1/io2 Multi-Attach** (hasta 16 instancias, misma AZ — almacenamiento en bloques, no un sistema de archivos)

> *"Reducir el costo de EFS para archivos sin tocar durante meses"* → **política de ciclo de vida a EFS IA/Archive** (el mismo truco de niveles de S3, aplicado a la carpeta compartida)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| I/O aleatoria / base de datos / volumen de arranque | SSD (`gp3` o `io1`/`io2`) |
| secuencial grande / big data / throughput MB/s | HDD (`st1`/`sc1`) — nunca arrancable |
| ≤ 16,000 IOPS | `gp3` |
| > 16,000 IOPS | `io1`/`io2` |
| 256,000 IOPS / submilisegundo | `io2 Block Express` |
| secuencial frecuente (logs, ETL) | `st1` |
| EBS más frío y más barato | `sc1` |
| se menciona `gp2` | migrar a `gp3` (~20% más barato) |
| más IOPS sin más almacenamiento | `gp3` (aprovisionamiento independiente) |
| múltiples instancias, un volumen de bloques, misma AZ | `io1`/`io2` Multi-Attach (máx. 16) |
| el disco raíz sobrevive a la terminación | `DeleteOnTermination = false` |
| nuevo volumen adicional inutilizable | formatear + montar + `/etc/fstab` |
| mover volumen entre AZ/Region | snapshot → (copiar) → restaurar |
| snapshots baratos rara vez restaurados | Snapshot Archive (75% dto., restauración 24–72 h) |
| recuperar snapshot eliminado | Recycle Bin |
| rendimiento completo instantáneo desde snapshot | Fast Snapshot Restore (costoso) |
| automatizar calendarios de snapshots | Data Lifecycle Manager (DLM) |
| cifrar volumen existente | snapshot → copiar cifrado → restaurar |
| archivos compartidos, muchas instancias Linux, multi-AZ | EFS (NFS, pago por GB usado) |
| archivos compartidos, Windows / SMB / Active Directory | FSx for Windows File Server (nunca EFS) |
| sistema de archivos paralelo para HPC | FSx for Lustre |
| miles de clientes EFS concurrentes | modo de rendimiento Max I/O |
| throughput por defecto en EFS | modo Elastic |
| reducir costo de EFS en archivos fríos | ciclo de vida a IA / Archive |
| almacenamiento más rápido / temporal / caché / scratch | Instance Store (efímero) |
| Instance Store + stop/terminate | datos perdidos (sobrevive a reboot) |
| altos IOPS + debe persistir | EBS `io2`, no Instance Store |
| Cassandra / datos replicados, velocidad local | Instance Store es válido |

Ya sabes dónde guarda sus datos una instancia — a continuación, S3 saca el almacenamiento por completo de la instancia y lo lleva al mundo de los objetos, los buckets y los once nueves de durabilidad.
