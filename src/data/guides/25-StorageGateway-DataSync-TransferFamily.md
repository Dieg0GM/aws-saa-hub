# Sección 25: Storage Gateway, DataSync y Transfer Family

## La idea

Este es el problema del almacenamiento híbrido: tus servidores on-premises hablan los idiomas de siempre — **recursos compartidos de archivos NFS y SMB** (unidades de red), **volúmenes de bloques iSCSI** (discos crudos por red) y **respaldos en cinta**. Mientras tanto, el almacenamiento económico e infinito vive en AWS. Los servidores no pueden reescribirse de la noche a la mañana, así que necesitas almacenamiento en la nube que **les parezca local**.

La analogía: tu oficina tiene una sala de archivos abarrotada y alquilaste una bodega infinita al otro lado de la ciudad (S3). Tres empresas distintas te ayudan a aprovecharla:

- **Storage Gateway** = un **archivador mágico** instalado en tu oficina. Se ve y se comporta como un archivador normal, pero sus cajones se extienden secretamente hasta la bodega — las carpetas de uso frecuente permanecen en el cajón (**caché local**) y todo lo demás vive al otro lado de la ciudad. Es un **puente CONTINUO** — se queda para siempre.
- **DataSync** = una **empresa profesional de mudanzas**. Llegan, cargan el camión, trasladan tus archivos a la bodega de forma rápida y cuidadosa (con etiquetas y permisos intactos) y se marchan. **Migración**, puntual o programada.
- **Transfer Family** = un **muelle de carga con personal** en la propia bodega, para que socios externos puedan seguir entregando paquetes a la antigua usanza (**SFTP**) mientras todo aterriza directamente en S3.

Aclaración de jerga: **NFS** (Network File System, el protocolo de archivos compartidos de Linux), **SMB** (Server Message Block, el protocolo de archivos compartidos de Windows), **iSCSI** (almacenamiento de bloques — disco crudo — sobre la red), **SFTP/FTPS/FTP** (protocolos clásicos de transferencia de archivos).

### Storage Gateway — el puente híbrido continuo

Se despliega como una **VM (o dispositivo de hardware) on-premises**, respaldado por almacenamiento en la nube, con una **caché local** para acceso de baja latencia a los datos calientes. Cuatro variantes — el examen evalúa cuál encaja en cada caso:

| Tipo | Protocolo | Respaldado por | La frase del examen |
|---|---|---|---|
| **S3 File Gateway** | NFS / SMB | **S3** (¡objetos reales!) | *«Reemplazar el NAS; archivos en S3; mantener acceso local a archivos»* |
| **FSx File Gateway** | SMB | **FSx for Windows** | Acceso on-premises de baja latencia a recursos compartidos de FSx for Windows |
| **Volume Gateway — Cached** | iSCSI | **Datos primarios en S3**, caché caliente local | *«Ampliar la capacidad de almacenamiento on-premises»* — el disco es más grande que tu edificio |
| **Volume Gateway — Stored** | iSCSI | **Datos primarios LOCALES**, **snapshots asíncronos hacia S3** | *«Acceso de baja latencia a TODO el conjunto de datos»* + respaldo en la nube / DR |
| **Tape Gateway** | iSCSI VTL | S3 → **Glacier** | *«Reemplazar infraestructura física de respaldos en cinta»* — pregunta casi textual |

```
 Volume Gateway, the two minds:

 CACHED: cloud is primary          STORED: local is primary
 ┌──────────┐                      ┌──────────────┐
 │ S3 (ALL) │◀── everything        │ Local (ALL)  │◀── everything
 └────▲─────┘                      └──────┬───────┘
      │ hot cache                         │ async snapshots
 ┌────┴─────┐                      ┌──────▼───────┐
 │local cache│  → grow capacity    │  S3 (backup) │  → DR, full-speed local
 └──────────┘                      └──────────────┘
```

**Regla nemotécnica:** Cached = **capacidad** (la nube guarda todo); Stored = **velocidad + seguridad** (el entorno local guarda todo y la nube guarda el respaldo).

**LA trampa:** *«acceso de baja latencia a TODO el conjunto de datos»* → **Stored**, no Cached — una caché solo conserva la porción caliente; si la latencia debe ser baja para *todo*, todo debe vivir localmente.

También vale un punto: **Tape Gateway** presenta una **Virtual Tape Library (VTL)** para que el software de respaldo existente (Veeam, NetBackup) siga funcionando sin cambios — solo que ahora las cintas son... S3 y Glacier. Cualquier escenario con la palabra **«cinta» (tape)** termina en Tape Gateway.

### DataSync — la empresa de mudanzas

**AWS DataSync** es el **motor de migración y transferencia programada**: sincronización **única o programada** desde **NFS/SMB** on-premises hacia **S3, EFS o FSx**. Instalas un **agente** on-premises y DataSync mueve datos a gran velocidad (está diseñado para escala de TB por red) **preservando metadatos y permisos de archivos**, con **limitación de ancho de banda (bandwidth throttling)** para no saturar el internet de la oficina en horario laboral. Dato extra que gusta en el examen: DataSync también transfiere datos **entre servicios de almacenamiento de AWS** — S3 ↔ EFS ↔ FSx — sin necesidad de agente para ello.

**LA distinción clave de toda esta sección:**

- **DataSync = MOVER los datos** (migración puntual o copia programada — el camión se va).
- **Storage Gateway = ACCESO híbrido continuo** (el puente se queda; las aplicaciones on-premises siguen leyendo y escribiendo después — o en lugar — de migrar).

**LA trampa:** *«migrar 50 TB de un NAS on-premises a S3 preservando permisos»* ofrece «S3 File Gateway» como distractor llamativo. Un gateway es para *acceso continuo*, no para traslados masivos — una **migración** con **preservación de metadatos** es **DataSync**, siempre. Al revés: *«seguir usando aplicaciones on-premises contra archivos que deben vivir en S3»* → Storage Gateway, no DataSync.

### Transfer Family — el muelle SFTP administrado

**AWS Transfer Family** = un **endpoint SFTP / FTPS / FTP** totalmente administrado frente a **S3 o EFS**. Tus socios conservan sus antiguos pero apreciados scripts SFTP y los archivos aterrizan directamente en tu bucket. *«Los socios suben archivos mediante SFTP y deben conservar su flujo de trabajo actual»* → **Transfer Family** — y **nunca** el distractor «ejecutar un servidor SFTP en EC2» (eso es trabajo pesado indiferenciado que el examen siempre quiere que rechaces).

### Una referencia importante

Todo lo anterior asume una ruta por red. Si el escenario es **sin conexión (offline), o el volumen de datos es tan enorme que las cuentas de red no dan** (semanas de transferencia, sitios remotos, ancho de banda limitado), eso corresponde a la **Snow Family** — la historia de la Sección 27.

## Patrones de preguntas

> *"Una empresa quiere eliminar su infraestructura física de respaldos en cinta pero conservar su software de respaldo actual"* → **Tape Gateway** (biblioteca virtual de cintas → S3/Glacier; el software sigue viendo cintas).

> *"Reemplazar un NAS antiguo; almacenar archivos en S3 pero mantener acceso local de baja latencia por SMB/NFS"* → **S3 File Gateway** (recurso compartido respaldado en la nube con caché local).

> *"Migrar 50 TB desde un NAS on-premises hacia S3 preservando permisos y metadatos de archivos con mínimo esfuerzo"* → **DataSync** (motor de migración; preserva metadatos; el gateway es para acceso continuo, no para mover datos).

> *"Socios comerciales suben archivos por SFTP y no pueden cambiar su flujo de trabajo; los archivos deben llegar a S3"* → **Transfer Family** (endpoint SFTP administrado — nunca construir SFTP en EC2).

> *"Una aplicación on-premises necesita acceso de baja latencia a TODO el conjunto de datos, con respaldos en AWS para DR"* → **Volume Gateway — Stored** (todos los datos locales, snapshots asíncronos hacia S3).

> *"El almacenamiento on-premises se está quedando sin espacio; ampliar capacidad manteniendo rápido el acceso a los datos frecuentes"* → **Volume Gateway — Cached** (datos primarios en S3, caché caliente local).

> *"Copiar archivos cada noche desde recursos compartidos SMB on-premises hacia EFS con limitación de ancho de banda"* → **DataSync** (transferencias programadas + throttling son sus funciones insignia).

> *"Acceso on-premises de baja latencia a recursos compartidos de archivos almacenados en FSx for Windows File Server"* → **FSx File Gateway**.

> *"Transferir datos entre S3 y EFS dentro de AWS"* → **DataSync** (también funciona AWS-a-AWS, sin agente).

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Reemplazar respaldos en cinta | Tape Gateway (VTL → S3/Glacier) |
| Reemplazo de NAS, archivos en S3, acceso local | S3 File Gateway |
| Caché SMB para FSx for Windows | FSx File Gateway |
| Ampliar capacidad on-premises, primario en la nube | Volume Gateway — Cached |
| Conjunto completo de datos local + snapshots a la nube | Volume Gateway — Stored |
| Migrar / sincronización programada, preservar permisos | DataSync |
| Bandwidth throttling, agente on-premises | DataSync |
| Transferencias S3 ↔ EFS ↔ FSx | DataSync |
| Socios suben por SFTP/FTPS/FTP | Transfer Family (nunca SFTP en EC2) |
| Acceso híbrido continuo vs. traslado puntual | Storage Gateway vs. DataSync |
| Offline / datos masivos, sin ancho de banda | Snow Family (Sección 27) |

Con eso queda resuelto el puente en línea hacia la nube — cuando el enlace es demasiado pequeño para la carga, pones los datos en un camión, y ahí es donde entra la Snow Family.
