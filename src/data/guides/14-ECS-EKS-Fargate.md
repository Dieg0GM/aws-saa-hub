# Sección 14: ECS, EKS y Fargate

## La idea

Antes de los contenedores, entregar software era un caos. Tu aplicación funcionaba en tu laptop y luego explotaba en el servidor porque este tenía otra versión de Python, le faltaba una librería o usaba otro sistema operativo. La temida frase: **"¡pero en mi máquina funciona!"**

Los contenedores resuelven esto de la misma manera en que los contenedores marítimos revolucionaron el comercio mundial. Antes de las cajas de acero estandarizadas, los estibadores cargaban a mano barriles, cajas y sacos: lento, frágil y distinto para cada barco. Entonces alguien dijo: *metamos todo en una caja de acero idéntica, y todas las grúas, barcos y camiones del mundo la manipularán de la misma forma.* Un contenedor de software es esa caja de acero: tu **aplicación más todo su entorno** (runtime, librerías, configuración, dependencias del SO) empaquetados en una sola **imagen**. Si funciona dentro del contenedor en tu laptop, funciona de forma idéntica en cualquier lugar.

En el espectro de cómputo, los contenedores son el **punto intermedio entre AWS Lambda y EC2**: mayor control y mayor tiempo de ejecución que Lambda (sin límite de 15 minutos), menos mantenimiento manual que EC2 puro.

Pero surge un nuevo problema: las aplicaciones reales ejecutan *cientos* de contenedores. ¿Quién reinicia uno cuando falla? ¿Quién los distribuye entre máquinas? ¿Quién los conecta al balanceador de carga? Hacer esto a mano es como ser el jefe de puerto dirigiendo cada grúa manualmente. Necesitas un **orquestador** —un jefe de puerto robótico. AWS te ofrece dos: **ECS** (Elastic Container Service — propio de AWS, simple) y **EKS** (Elastic Kubernetes Service — Kubernetes administrado, el estándar abierto de la industria).

## Vocabulario de ECS — apréndete estas cuatro palabras de memoria

| Término de ECS | Qué es | Analogía |
|---|---|---|
| **Task Definition** | Plano en JSON: qué imagen, CPU/RAM, puertos, variables de entorno, IAM Roles | La receta |
| **Task** | Una copia en ejecución de esa definición | Un plato cocinado a partir de la receta |
| **Service** | Mantiene N tasks en ejecución, reemplaza las que fallan y las conecta a un ALB | La niñera |
| **Cluster** | Agrupación lógica de la infraestructura sobre la que se ejecutan las tasks | La cocina |

## Tipos de lanzamiento: EC2 vs Fargate

```
                 ECS or EKS (the orchestrator brain)
                        /              \
             EC2 launch type       Fargate launch type
             ----------------      ---------------------
             YOU manage the        NO instances visible.
             instances (patch,     Declare CPU + RAM per
             scale, choose type)   task. AWS runs it.
             + GPUs possible       + zero server mgmt
             + Spot instances      + Fargate Spot for
               for cost tricks       interruptible work
                                   - NO GPUs (!)
```

- **EC2 launch type**: los contenedores corren en instancias EC2 que *tú* administras. Eliges tipos de instancia, aplicas parches, puedes usar **Spot Instances** para ahorrar costos y —punto clave— puedes adjuntar **GPUs**.
- **Fargate**: **contenedores serverless**. Declaras CPU y memoria por task; AWS aprovisiona el cómputo de forma invisible. En cuanto una pregunta del examen diga **"sin administración de servidores"** o "sin administrar infraestructura" para contenedores → **Fargate**.

**LA trampa: Fargate NO soporta GPUs.** "Inferencia de ML en contenedores que requiere GPUs" → **EC2 launch type**, nunca Fargate. Este matiz se evalúa en el examen.

**Error conceptual que debes eliminar:** Fargate **no es un tercer orquestador**. Es una capa de cómputo que se conecta **TANTO a ECS como a EKS**. ECS/EKS deciden *qué* se ejecuta; Fargate es una opción para *dónde* se ejecuta.

## ¿Cuándo EKS? Solo dos señales

Usa **ECS** por defecto, salvo que la pregunta diga:
1. **"Ya utilizan Kubernetes"** (migración de Kubernetes on-premises, herramientas/manifiestos de k8s existentes), o
2. **"Portabilidad / multinube / evitar vendor lock-in"** (Kubernetes corre en cualquier lugar; ECS es exclusivo de AWS).

¿No aparece la palabra clave k8s? **ECS.** Es más simple y nativo de AWS.

## ECR — el almacén de imágenes

**ECR (Elastic Container Registry)** almacena tus imágenes de contenedor (como Docker Hub, pero privado e integrado con IAM). Dato extra de examen: ECR realiza **escaneo de vulnerabilidades en imágenes** — "escanear imágenes de contenedor en busca de CVEs" → **escaneo de ECR**.

## El par de roles trampa (puntos garantizados)

Dos IAM Roles por task, confundidos constantemente:

| Rol | Usado por | Para | Síntoma cuando está mal |
|---|---|---|---|
| **Task Execution Role** | Agente de ECS (infraestructura) | **LANZAMIENTO**: descargar imagen de ECR, escribir logs en CloudWatch | "La task falla al iniciar / **no puede descargar la imagen**" |
| **Task Role** | El código de tu app dentro del contenedor | Lo que **hace la app una vez en ejecución**: llamadas a S3, DynamoDB, SQS | "**La app recibe AccessDenied** al llamar a DynamoDB" |

Truco mnemotécnico: **Execution = levantar el contenedor. Task Role = lo que hace la app una vez levantada.**

## Datos de red y escalado

- **Modo de red `awsvpc`**: cada task obtiene su **propia ENI** (Elastic Network Interface — su propia IP privada) y, por lo tanto, su **propio Security Group**. "Security Group por contenedor" → `awsvpc`. (Modo obligatorio en Fargate.)
- **Mapeo dinámico de puertos en ALB**: con el EC2 launch type, un Application Load Balancer puede enrutar a **múltiples tasks del mismo Service en una sola instancia**, cada una en un puerto aleatorio del host. Sin gestión manual de puertos.
- **Service Auto Scaling**: escala la cantidad de tasks según **CPU, memoria o profundidad de cola SQS**.
- **Fargate Spot**: Fargate con descuento para cargas de trabajo **tolerantes a interrupciones**.

## La escalera de cómputo (qué servicio para cada trabajo)

| Señal en la pregunta | Respuesta |
|---|---|
| Orientado a eventos, dura **< 15 min** | AWS Lambda |
| Contenedores, **sin administración de infraestructura** | Fargate |
| Contenedores que necesitan **GPU / control profundo de instancias / Spot** | ECS sobre EC2 |
| **Kubernetes** / portabilidad multinube | EKS |
| App web clásica, "solo despliega mi código" | Elastic Beanstalk |
| Control total del SO, todo personalizado | EC2 |

## Patrones de preguntas

> *"Ejecutar contenedores sin administrar servidores ni clústeres de instancias"* → **Fargate** (la frase "sin administración de servidores" es el disparador)
> *"Una empresa ejecuta Kubernetes on-premises y quiere migrar a AWS con cambios mínimos"* → **EKS** ("ya usa Kubernetes" es una de las dos únicas señales de EKS)
> *"Una task de ECS falla al iniciar; error al descargar la imagen desde ECR"* → **Task Execution Role** (plomería de arranque = execution role)
> *"La aplicación dentro del contenedor recibe AccessDenied al llamar a DynamoDB"* → **Task Role** (permisos a nivel de aplicación una vez en ejecución)
> *"Inferencia de ML basada en GPU en contenedores, minimizando la administración"* → **ECS con EC2 launch type** (Fargate NO tiene GPUs)
> *"Escanear automáticamente imágenes de contenedor en busca de vulnerabilidades"* → **Escaneo de imágenes de ECR** (integrado en el registro)
> *"Asignar un Security Group dedicado a cada contenedor/task"* → **Modo de red `awsvpc`** (ENI por task = Security Group por task)
> *"Evitar vendor lock-in / portabilidad entre nubes"* → **EKS** (Kubernetes es la jugada de portabilidad)
> *"Optimizar costos de trabajos batch en contenedores tolerantes a fallos en Fargate"* → **Fargate Spot** (interrumpible = Spot)
> *"Escalar la cantidad de contenedores según los mensajes en espera en una cola"* → **ECS Service Auto Scaling basado en la profundidad de la cola SQS**

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| "Sin administración de servidores" + contenedores | Fargate |
| "Ya usa Kubernetes" / "multinube" | EKS |
| GPUs para contenedores | EC2 launch type (nunca Fargate) |
| No puede descargar imagen / no puede escribir logs | Task Execution Role |
| App recibe AccessDenied hacia servicio AWS | Task Role |
| Receta / plano | Task Definition |
| Mantiene N copias en ejecución + ALB | Service |
| Almacenamiento de imágenes + escaneo CVE | ECR |
| ENI por task + Security Group | Modo `awsvpc` |
| Fargate económico interrumpible | Fargate Spot |
| Múltiples tasks del mismo Service, una instancia | Mapeo dinámico de puertos en ALB |

Una vez que tus contenedores están en marcha, la siguiente pregunta es: ¿qué pasa si ni siquiera quieres pensar en contenedores y solo quieres entregarle tu código a AWS? Eso es Elastic Beanstalk, a continuación.
