# Sección 15: Elastic Beanstalk

## La idea

Elastic Beanstalk es AWS diciéndote: **"aquí está mi código, encárgate tú del resto."**

Piénsalo como mudarte a un **apartamento completamente amueblado**. Podrías comprar el terreno, construir los cimientos y tender el cableado eléctrico tú mismo (EC2 puro + ASG + ALB a mano), o simplemente llegar con tu maleta (tu código) y que todo ya esté montado. Pero aquí está la diferencia clave frente a un hotel: **sigues recibiendo las llaves de cada habitación**. Puedes reorganizar los muebles, cambiar electrodomésticos: nada está bloqueado.

En concreto: subes tu código —**Java, Python, Node.js, .NET, Go, Ruby, PHP o Docker**— y Elastic Beanstalk aprovisiona automáticamente **instancias EC2, un Auto Scaling Group, un Load Balancer y monitoreo en CloudWatch**. No configuraste ninguno de ellos, pero *puedes* verlos y ajustarlos todos.

Dos datos de identidad críticos para el examen:

- **Elastic Beanstalk es un orquestador, NO una caja negra.** Conservas **control total sobre los recursos subyacentes**. La frase de identidad que al examen le encanta: *"desplegar una aplicación web rápidamente sin administrar infraestructura PERO conservando el control sobre los recursos."* Esa oración = Elastic Beanstalk.
- **Elastic Beanstalk en sí es gratuito**: pagas únicamente por los recursos que crea (EC2, ALB, etc.).

Los ajustes de configuración viven en **`.ebextensions`**: archivos YAML/JSON dentro de tu paquete de código que personalizan el entorno (paquetes, variables de entorno, recursos).

También existe un **Worker environment**: en lugar de atender tráfico web, extrae trabajos de una **cola SQS**: la capa de procesamiento en segundo plano de tu aplicación.

## LA tabla más evaluada: políticas de despliegue

Esta tabla es el dato más evaluado de Elastic Beanstalk. Aprende a emparejar restricción → fila.

| Política | Cómo funciona | ¿Tiempo de inactividad? | Capacidad durante el despliegue | ¿Costo extra? | Rollback | Elegir cuando... |
|---|---|---|---|---|---|---|
| **All at once** | Actualiza todas las instancias simultáneamente | **SÍ** | Cae a cero brevemente | No | Redesplegar la versión anterior (lento) | Más rápido; **dev/test, inactividad aceptable** |
| **Rolling** | Actualiza por lotes, lote tras lote | No | **Reducida** (siempre hay un lote fuera de servicio) | **No** | Lento (revertir lotes hacia atrás) | **Sin inactividad + sin costo adicional** |
| **Rolling with additional batch** | Levanta un lote adicional primero y luego actualiza por lotes | No | **Se mantiene capacidad COMPLETA** | Pequeño (un lote adicional) | Lento | No puedes permitirte capacidad reducida |
| **Immutable** | Construye una **flota completamente nueva** junto a la anterior y cambia cuando está saludable | No | Completa | Doble, brevemente | **El más seguro: simplemente elimina la nueva flota** | Producción, **rollback más seguro** |
| **Blue/Green** | Clona todo el **entorno**, lo prueba y luego **intercambia los CNAME de DNS** | No | Completa | Doble mientras ambos existen | **Instantáneo: vuelve a intercambiar el CNAME** | Probar la nueva versión con una URL real, cambio instantáneo |

Atajos de emparejamiento por restricción:
- "Más rápido, inactividad aceptable" → **All at once**
- "Sin inactividad, sin costo adicional" → **Rolling**
- "Debe mantener capacidad completa" → **Rolling with additional batch**
- "Rollback más seguro / fácil si las instancias fallan" → **Immutable**
- "Probar nueva versión, luego cambio instantáneo / rollback instantáneo vía DNS" → **Blue/Green (intercambio de CNAME)**

## LA trampa de RDS

Si creas una base de datos RDS **dentro** de un entorno de Elastic Beanstalk, su ciclo de vida queda **atado al entorno**: termina o reconstruye el entorno, y **la base de datos muere con él**.

```
DEV:   [ EB Environment ]           PROD:  [ EB Environment ]     [ RDS ]
       |  EC2 + ASG + ALB |                |  EC2 + ASG + ALB | -->(env vars:
       |  RDS  <-- dies    |               |                  |    conn string)
       |       with env!   |               +------------------+   lives forever
       +------------------+
```

**Regla de producción: RDS vive FUERA del entorno**, y la aplicación recibe la **cadena de conexión mediante variables de entorno**.

Ruta de migración si ya cometiste el error: toma un **snapshot de RDS → restaura como una instancia RDS independiente** → apunta el entorno hacia ella mediante variables de entorno → habilita la protección contra eliminación (deletion protection).

## Cuándo Elastic Beanstalk es el distractor

Elastic Beanstalk suele ser una respuesta incorrecta colocada junto a la correcta:

| Lo que la pregunta realmente busca | Respuesta correcta |
|---|---|
| **Infraestructura como código** detallada y repetible | **CloudFormation** |
| **Microservicios a escala** / orquestación de contenedores | **ECS / EKS** |
| Funciones **orientadas a eventos** de menos de 15 minutos | **AWS Lambda** |

Elastic Beanstalk es para: *una aplicación web clásica, desarrolladores que quieren velocidad y conservar el control.*

## Patrones de preguntas

> *"Los desarrolladores quieren desplegar código rápidamente sin administrar infraestructura, pero deben conservar control total sobre los recursos subyacentes"* → **Elastic Beanstalk** (esa es su frase de identidad literal)
> *"Desplegar una nueva versión lo más rápido posible; una breve inactividad es aceptable (entorno de desarrollo)"* → **All at once** (velocidad + inactividad aceptable = la única razón para elegirla)
> *"Desplegar sin tiempo de inactividad y sin costo adicional"* → **Rolling** (los lotes reutilizan instancias existentes; la capacidad baja pero no se factura nada nuevo)
> *"Desplegar sin tiempo de inactividad manteniendo la capacidad completa"* → **Rolling with additional batch** (el lote extra cubre el hueco)
> *"El despliegue debe ser el más seguro posible con rollback rápido si fallan los health checks"* → **Immutable** (¿despliegue fallido? elimina la nueva flota, la anterior queda intacta)
> *"Probar la nueva versión en una URL separada y luego cambiar todo el tráfico al instante con rollback instantáneo"* → **Blue/Green con intercambio de CNAME** (intercambio de DNS en ambos sentidos)
> *"La base de datos de una app en Elastic Beanstalk se perdió al terminar el entorno — evitar esto en producción"* → **Crear RDS fuera del entorno; conectar mediante variables de entorno** (desacoplar ciclos de vida)
> *"Migrar una base de datos fuera de un entorno existente de Elastic Beanstalk"* → **Tomar snapshot de la instancia RDS → restaurar como RDS independiente** (luego reconectar vía variables de entorno)
> *"Trabajos largos en segundo plano desde una cola junto a una aplicación web de Elastic Beanstalk"* → **Worker environment** (la capa consumidora de SQS)
> *"Personalizar paquetes y configuración de instancias de Elastic Beanstalk al momento del despliegue"* → **`.ebextensions`** (archivos de configuración en el paquete fuente)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| "Desplegar rápido, sin gestión de infra, CONSERVAR control" | Elastic Beanstalk |
| Despliegue más rápido, inactividad aceptable | All at once |
| Sin inactividad, sin costo extra | Rolling |
| Sin inactividad, capacidad completa | Rolling with additional batch |
| Rollback más seguro (eliminar nueva flota) | Immutable |
| Intercambio de CNAME DNS, rollback instantáneo | Blue/Green |
| La BD murió con el entorno | Crear RDS FUERA del entorno (variables de entorno) |
| Sacar BD del entorno | Snapshot → RDS independiente |
| Capa en segundo plano impulsada por SQS | Worker environment |
| Archivos de personalización de instancia/entorno | `.ebextensions` |
| Precio de Elastic Beanstalk | Gratis — pagas solo por los recursos |
| IaC detallada en su lugar | CloudFormation |

Elastic Beanstalk coloca automáticamente un balanceador de carga delante de tu aplicación — pero cuando tu "aplicación" es una API consumida por otros programas, necesitas una puerta de entrada más inteligente: API Gateway, en la siguiente sección.
