# Sección 26: Familia FSx

## La idea

Ya conoces EFS: el sistema de archivos compartido, elástico y genérico para Linux. Sin embargo, algunas cargas de trabajo no quieren algo «genérico»: nacieron y crecieron sobre una tecnología de sistema de archivos *específica* y se niegan a ejecutarse en cualquier otra cosa. Una aplicación .NET espera recursos compartidos de Windows. Un clúster de supercomputación espera Lustre. Una empresa que pasó diez años sobre hardware NetApp espera NetApp.

FSx es la respuesta de AWS: **versiones totalmente administradas de sistemas de archivos famosos de terceros**. Piénsalo como un patio de comidas. EFS es la cafetería de todos los días — ideal para cualquiera que coma comida estándar de Linux. FSx es la fila de restaurantes especializados justo al lado: uno solo sirve Windows, otro solo sirve computación de alto rendimiento, otro solo atiende a fieles de NetApp y otro solo a fanáticos de ZFS. No eliges un restaurante por gusto — lo eliges porque **la pregunta del examen nombra la tecnología**, y tú emparejas el nombre.

**Vocabulario clave explicado:** SMB = Server Message Block (el protocolo de archivos compartidos de Windows). NFS = Network File System (el de Linux). HPC = High-Performance Computing (computación de alto rendimiento). NTFS = el formato de sistema de archivos de Windows.

## Los cuatro especialistas

| Variante de FSx | Palabras detonantes | Qué es |
|---|---|---|
| **FSx for Windows File Server** | Windows, SMB, NTFS, Active Directory, .NET, «directorios personales de usuarios» | Recurso compartido de archivos Windows administrado |
| **FSx for Lustre** | HPC, entrenamiento de ML, renderizado de video, simulación financiera, «procesar datos de S3 rápido» | Sistema de archivos paralelo, cientos de GB/s de rendimiento |
| **FSx for NetApp ONTAP** | NetApp, SnapMirror, multiprotocolo | NetApp administrado; habla NFS + SMB + iSCSI a la vez |
| **FSx for OpenZFS** | ZFS, «migración de servidor de archivos NFS Linux» | ZFS administrado con snapshots/clones |

### FSx for Windows File Server
- Protocolo **SMB y NTFS** nativos; se integra con **Active Directory** (tanto AWS Managed Microsoft AD como tu AD on-premises).
- Admite despliegue **Multi-AZ** para alta disponibilidad.
- **LA trampa:** **EFS es solo para Linux — no puede atender clientes Windows/SMB.** En cuanto veas «Windows», EFS queda eliminado.

### FSx for Lustre
- «Lustre» = Linux + cluster. Diseñado para **acceso masivamente paralelo**: entrenamiento de machine learning, granjas de renderizado de video, genómica, modelado financiero. Escala a **cientos de GB/s** y millones de IOPS.
- **Superpoder único: integración nativa con S3.** Apunta Lustre a un bucket de S3 y presenta los objetos como archivos; los resultados pueden escribirse de vuelta a S3. «Procesar datos *en S3* con un sistema de archivos de alto rendimiento» → Lustre, siempre.
- Dos tipos de despliegue:

| Tipo | Uso | Durabilidad |
|---|---|---|
| **Scratch** | Procesamiento temporal a corto plazo | Sin replicación — económico, los datos se pierden si falla el hardware |
| **Persistent** | Almacenamiento a largo plazo | Replicado dentro de la AZ |

### FSx for NetApp ONTAP
- La pista de aterrizaje para migrar dispositivos **NetApp** on-premises. Admite replicación **SnapMirror**, por lo que puedes replicar NetApp on-premises directamente hacia AWS.
- **Multiprotocolo**: NFS, SMB *e* iSCSI desde un mismo sistema de archivos — el único FSx que sirve a clientes Linux y Windows simultáneamente.

### FSx for OpenZFS
- Para migrar servidores de archivos Linux **basados en ZFS** o NFS genéricos, con las ventajas de ZFS: **snapshots y clones** instantáneos y rendimiento de baja latencia.

**El algoritmo de decisión:** busca en la pregunta una tecnología nombrada. Windows/SMB/AD → FSx for Windows File Server. HPC o S3 como sistema de archivos → FSx for Lustre. NetApp → FSx for NetApp ONTAP. ZFS → FSx for OpenZFS. Sin tecnología nombrada, solo «almacenamiento compartido para instancias EC2 Linux» → EFS simple.

## Patrones de preguntas

> *"Aplicaciones Windows necesitan almacenamiento compartido con autenticación de Active Directory"* → **FSx for Windows File Server** (SMB + AD = FSx for Windows; EFS no soporta Windows)

> *"Un trabajo de entrenamiento de ML necesita acceso de alto rendimiento a un conjunto de datos almacenado en S3"* → **FSx for Lustre** (solo Lustre monta S3 como sistema de archivos a velocidad HPC)

> *"Migrar almacenamiento NetApp on-premises a AWS con cambios mínimos"* → **FSx for NetApp ONTAP** (la palabra «NetApp» es toda la respuesta)

> *"Almacenamiento temporal de alto rendimiento y optimizado en costos para un trabajo de procesamiento por lotes (batch)"* → **FSx for Lustre Scratch** (temporal + económico + sin replicación = Scratch)

> *"Un recurso compartido de archivos al que acceden tanto clientes Linux (NFS) como Windows (SMB)"* → **FSx for NetApp ONTAP** (la única opción multiprotocolo)

> *"Aplicación .NET que almacena directorios personales de usuarios y debe sobrevivir a la caída de una AZ"* → **FSx for Windows File Server, Multi-AZ** (carga Windows + alta disponibilidad = Multi-AZ Windows FSx)

> *"Reemplazar un servidor de archivos ZFS on-premises que sirve NFS a clientes Linux"* → **FSx for OpenZFS** (se menciona ZFS → OpenZFS)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Windows / SMB / NTFS / AD / .NET | FSx for Windows File Server |
| HPC / entrenamiento de ML / renderizado / GB/s | FSx for Lustre |
| Procesar datos de S3 como archivos | FSx for Lustre (integración con S3) |
| Lustre temporal + más económico | Despliegue Scratch |
| Lustre a largo plazo | Despliegue Persistent |
| NetApp / SnapMirror | FSx for NetApp ONTAP |
| NFS + SMB + iSCSI juntos | FSx for NetApp ONTAP |
| ZFS | FSx for OpenZFS |
| Almacenamiento compartido Linux común | EFS (no es FSx) |

FSx mueve archivos a velocidad especializada — pero cuando los datos son demasiado grandes para viajar por un cable, los subes a un camión, y ahí es exactamente donde entra la Snow Family.
