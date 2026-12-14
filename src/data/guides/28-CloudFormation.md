# Sección 28: CloudFormation

## La idea

Imagina que horneas un pastel espectacular una vez improvisando — una pizca de esto, un toque de aquello. Ahora hornea uno idéntico la próxima semana. No puedes; nunca lo anotaste. Hacer clics por la consola de AWS es hornear improvisando. **CloudFormation es la receta escrita**: describes toda tu infraestructura — VPCs, EC2, RDS, IAM Roles, todo — en una **plantilla YAML o JSON**, y AWS la «cocina» por ti. Una instancia en ejecución de una receta se llama **stack**.

Esto es **Infraestructura como Código (IaC)**: las plantillas viven en control de versiones, se despliegan de forma idéntica en dev/test/prod o en una nueva Region, y se eliminan limpiamente con un solo comando. Si la creación falla a mitad de camino, CloudFormation **hace rollback automáticamente por defecto** — sin pasteles a medio cocer en el horno.

## Anatomía de la plantilla (conoce los nombres de las secciones)

| Sección | Función |
|---|---|
| **Parameters** | Entradas en tiempo de despliegue (tamaño de instancia, nombre de entorno) |
| **Mappings** | Tablas de consulta, por ej. el ID de AMI correcto por Region |
| **Conditions** | Lógica de tipo «crear esto solo en prod» |
| **Resources** | **La única sección OBLIGATORIA** — lo que realmente se construye |
| **Outputs** | Valores que se exponen tras la creación; hazles **Export** y otro stack los lee con **Fn::ImportValue** (referencias cross-stack) |

Funciones intrínsecas en una línea: **!Ref** = referenciar un parámetro o recurso, **!GetAtt** = obtener un atributo de un recurso (como el nombre DNS de una instancia), **!Sub** = sustituir variables dentro de una cadena de texto.

## Funciones → escenarios (la esencia del examen)

- **Change Sets** — una **vista previa** exacta de lo que una actualización crearía, modificaría o eliminaría *antes* de aplicarla. «El equipo quiere ver primero qué hará una actualización de stack» → Change Sets.
- **Stack Policies** — protegen recursos específicos dentro de un stack **contra modificaciones durante actualizaciones de stack**.
- **Drift Detection** — responde a «¿alguien editó manualmente nuestros recursos en la consola?». Compara la realidad en vivo con la plantilla. «Detectar cambios manuales» → Drift Detection.
- **StackSets** — despliega **una plantilla en MUCHAS cuentas y Regions** en una sola operación. «Desplegar una línea base de seguridad en toda la organización» → StackSets.
- **Nested Stacks** — stacks dentro de stacks; empaquetan patrones comunes (por ejemplo, una VPC estándar) como componentes reutilizables.
- **DeletionPolicy** — instrucción por recurso al eliminar el stack: **Retain** (conservar el recurso) o **Snapshot** (tomar un snapshot primero — funciona para RDS, EBS, etc.). «Conservar la base de datos cuando se elimine el stack» → `DeletionPolicy: Retain`.

**LA trampa:** las ediciones manuales en la consola sobre recursos gestionados por un stack no actualizan la plantilla — crean *drift* (desviación), y la siguiente actualización del stack puede sobrescribirlas. La cura es Drift Detection (para encontrarlas) y disciplina (para evitarlas).

**CDK en una línea:** el AWS Cloud Development Kit te permite escribir infraestructura en **Python/TypeScript/Java**, que *se compila a plantillas de CloudFormation*. «Los desarrolladores quieren definir infraestructura en un lenguaje de programación real con bucles y lógica» → **AWS CDK**.

**Contraste con Elastic Beanstalk:** Elastic Beanstalk es automatización diseñada específicamente para aplicaciones web — le entregas el código y construye el stack web estándar (usando CloudFormation por debajo). CloudFormation por sí mismo puede construir **cualquier** infraestructura de cualquier forma. Elastic Beanstalk = menú combinado específico; CloudFormation = todo el supermercado.

## Patrones de preguntas

> *"El equipo debe revisar qué cambios realizará una actualización de plantilla antes de aplicarla"* → **Change Sets** (vista previa = Change Sets, siempre)

> *"Desplegar recursos estandarizados de seguridad/cumplimiento en todas las cuentas de una organización y en múltiples Regions"* → **CloudFormation StackSets** (una plantilla → muchas cuentas/Regions)

> *"Asegurar que la base de datos RDS no se elimine cuando se desmantele el stack"* → **DeletionPolicy: Retain** (o Snapshot si desean una copia final)

> *"Determinar si alguien modificó manualmente recursos del stack a través de la consola"* → **Drift Detection** (comparación entre plantilla y realidad)

> *"Los desarrolladores prefieren definir la infraestructura en TypeScript/Python en lugar de YAML"* → **AWS CDK** (código que se compila a CloudFormation)

> *"Desplegar entornos idénticos repetidamente entre Regions sin pasos manuales"* → **Plantillas de CloudFormation** (la propuesta central de IaC)

> *"Evitar actualizaciones accidentales en un recurso crítico durante actualizaciones de stack"* → **Stack Policy** (protección contra actualizaciones dentro de un stack)

> *"Reutilizar un patrón común de VPC en muchas plantillas"* → **Nested Stacks** (modularizar la receta)

## Tarjeta de bolsillo

| Palabra clave | Respuesta |
|---|---|
| Previsualizar cambios antes de actualizar | Change Sets |
| Muchas cuentas + Regions, una plantilla | StackSets |
| Conservar datos al eliminar el stack | DeletionPolicy Retain / Snapshot |
| Detectar ediciones manuales en la consola | Drift Detection |
| Infraestructura en Python/TypeScript | AWS CDK |
| Proteger recurso durante actualizaciones | Stack Policy |
| Componentes reutilizables de plantilla | Nested Stacks |
| Compartir valores entre stacks | Outputs + Export / ImportValue |
| Única sección obligatoria de la plantilla | Resources |
| Creación fallida | Rollback automático (por defecto) |

Ahora ya sabes cómo replicar infraestructura en muchas cuentas — lo siguiente es quién gobierna todas esas cuentas, que es territorio de AWS Organizations y Control Tower.
