# Sección 27: Snow Family

## La idea

Hay un problema de física que AWS no puede eliminar con ingeniería: el **ancho de banda**. Intenta subir 100 TB por una conexión de 100 Mbps y las matemáticas arrojan aproximadamente **más de 100 días** — y eso suponiendo que nadie más toque la red. La solución de Amazon es deliciosamente sencilla: *nunca subestimes el ancho de banda de un camión lleno de discos duros*. AWS te envía una caja de almacenamiento robusta y cifrada; copias tus datos en ella localmente a velocidad LAN; la envías de regreso; y AWS carga los datos en S3.

**Regla práctica que le encanta al examen:** si transferir por la red tomaría **más de aproximadamente una semana**, usa un dispositivo Snow en su lugar.

El segundo superpoder: los dispositivos Snow incluyen **cómputo**. Pueden ejecutar instancias EC2 y funciones Lambda a bordo, lo que significa que puedes procesar datos en lugares sin internet en absoluto — barcos en altamar, minas, bases militares, estaciones de investigación remotas. Eso es «edge computing».

## La línea de dispositivos

| Dispositivo | Capacidad | Cuándo usarlo |
|---|---|---|
| **Snowcone** | 8–14 TB | Diminuto, robusto, se envía a cualquier lugar (incluso entregable por dron); sitios edge pequeños |
| **Snowball Edge Storage Optimized** | ~80 TB utilizables | **El caballo de batalla** — migraciones de ~50–500 TB (pide varios) |
| **Snowball Edge Compute Optimized** | Menos almacenamiento, más CPU + **GPU opcional** | Procesamiento en el edge: ejecutar EC2/Lambda donde no hay conectividad |
| **Snowmobile** | Hasta **100 PB** | Un camión real con contenedor marítimo; considéralo a partir de **>10 PB** |

Detalles adicionales valiosos:
- **Snowcone** viene con el **agente de DataSync preinstalado** — copia los datos en él y puede sincronizar en línea más tarde, o bien lo envías de vuelta.
- Se pueden pedir varios dispositivos Snowball en paralelo para trabajos grandes (por ej., 200 TB ≈ 3 × 80 TB Snowball Edge Storage Optimized).
- **AWS OpsHub** = la **aplicación con interfaz gráfica (GUI)** para administrar dispositivos Snow (sin tener que pelear con la CLI).

## El proceso

1. **Pides** el dispositivo en la consola de AWS.
2. AWS te lo **envía**.
3. Lo conectas localmente y **copias los datos — cifrados automáticamente con KMS** (Key Management Service). Las claves nunca viven en el dispositivo en forma utilizable.
4. **Lo envías de regreso** (la etiqueta E Ink se actualiza sola).
5. AWS **carga los datos en S3** y luego borra el dispositivo de forma segura.

**LA trampa:** **Snowball no puede importar directamente a S3 Glacier.** Los datos siempre aterrizan **primero en S3**; si los quieres en Glacier, adjuntas una **regla de ciclo de vida de S3 (S3 lifecycle rule)** que realice la transición de los objetos después. Cualquier opción que diga «importar de Snowball directamente a Glacier» es incorrecta — se evalúa con mucha frecuencia.

**Enfoque de edge computing:** Snowball Edge Compute Optimized (con GPU opcional) ejecuta AMIs de EC2 y funciones Lambda localmente. Señales del escenario: «embarcación que recopila datos de sensores con conectividad intermitente», «instalación remota que debe procesar video antes de transferirlo». Procesa en el dispositivo y envía o sincroniza los resultados después.

## Patrones de preguntas

> *"Migrar 200 TB, el sitio tiene un enlace de 100 Mbps y el plazo límite es de 3 semanas"* → **Snowball Edge Storage Optimized** (las cuentas por red dan meses, así que envía dispositivos — varias unidades de 80 TB)

> *"Dar de baja un centro de datos completo: múltiples petabytes (>10 PB) hacia AWS"* → **Snowmobile** (superando ~10 PB, manda el camión)

> *"Un barco de investigación debe ejecutar análisis sobre los datos recopilados sin conectividad a internet"* → **Snowball Edge Compute Optimized** (cómputo en el edge desconectado; GPU si se menciona ML)

> *"Una empresa quiere archivar 80 TB directamente en S3 Glacier usando Snowball"* → **Importar a S3 y luego usar una S3 lifecycle rule hacia Glacier** (Snowball no puede escribir directo a Glacier — LA trampa)

> *"Una pequeña clínica remota necesita transferir ~8–10 TB desde un lugar con espacio y energía limitados"* → **Snowcone** (tamaño diminuto, capacidad pequeña)

> *"Transferir 40 TB una sola vez; tomaría 6 semanas por la conexión existente"* → **Snowball Edge** (>1 semana por cable → Snow Family)

> *"Administrar dispositivos Snow con una interfaz gráfica"* → **AWS OpsHub** (la GUI de Snow)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| La transferencia tomaría > 1 semana | Snow Family |
| 8–14 TB, diminuto/robusto/edge | Snowcone |
| Migración de 50–500 TB | Snowball Edge Storage Optimized |
| Procesar datos offline / GPU en el edge | Snowball Edge Compute Optimized |
| > 10 PB, hasta 100 PB | Snowmobile |
| ¿Directo a Glacier? | No — primero S3 + S3 lifecycle rule |
| Cifrado en el dispositivo | KMS, automático |
| GUI para dispositivos Snow | AWS OpsHub |
| Agente de DataSync preinstalado | Snowcone |

Una vez que tus datos (y todo lo demás) están en AWS, querrás construir entornos idénticos una y otra vez sin hacer clics — esa es toda la razón de existir de CloudFormation.
