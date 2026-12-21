<div align="center">

# AWS SAA-C03 Hub

**An interactive, Spanish-language learning platform for AWS Solutions Architect – Associate preparation.**

[![React](https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](package.json)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](vite.config.ts)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](package.json)
[![Mermaid](https://img.shields.io/badge/Mermaid-Architecture-FF3670?style=flat-square&logo=mermaid&logoColor=white)](src/data/diagrams)
[![Redis](https://img.shields.io/badge/Upstash-Redis-00A86B?style=flat-square&logo=redis&logoColor=white)](api/progress.ts)
[![Vercel](https://img.shields.io/badge/Vercel-Configured-18181B?style=flat-square&logo=vercel&logoColor=white)](vercel.json)

[Learning experience](#learning-experience) · [Exam simulator](#exam-simulator) · [Engineering architecture](#engineering-architecture) · [Run locally](#run-locally)

</div>

![Study platform inventory and official exam domain weights](docs/assets/study-overview.svg)

## Executive overview

The challenge of earning an AWS architecture certification is not memorizing service names: it is choosing the right services under constraints involving security, reliability, performance and cost.

AWS SAA-C03 Hub brings study material, visual architecture references, interactive browser-based exercises and exam practice into one responsive application. Its purpose is to help learners understand **why** an architectural decision works, identify knowledge gaps and revisit them until performance becomes consistent.

Built as a personal software engineering portfolio project by [Diego García](https://github.com/Dieg0GM), the platform integrates and adapts existing educational resources into a coherent learning experience. It is not an official AWS product, a certification credential or a guarantee of passing.

<table>
<tr>
<td width="50%" valign="top"><h3>📚 Knowledge</h3>37 topic guides plus a study index, with analogies, comparison tables, scenario patterns and quick-reference cards.</td>
<td width="50%" valign="top"><h3>🎯 Assessment</h3>298 practice-bank questions across 13 modules, with timed exams, immediate feedback modes and targeted review.</td>
</tr>
<tr>
<td valign="top"><h3>🧪 Interactive practice</h3>14 playbooks, 107 lesson entries and 267 playbook quiz entries; calculators, decision exercises and simulations.</td>
<td valign="top"><h3>🗺️ Visual architecture</h3>217 Mermaid diagrams across 13 modules, with interactive rendering, enlargement and source inspection.</td>
</tr>
</table>

Counts are based on source data and metadata in the current repository; playbook quiz entries are separate from the main question bank and may overlap in subject matter.

## Learning experience

```mermaid
flowchart LR
    A["Learn<br/>Quick guides"] --> B["Visualize<br/>Architecture diagrams"]
    B --> C["Experiment<br/>Interactive playbooks"]
    C --> D["Assess<br/>Exam simulator"]
    D --> E["Review<br/>Mistakes and weak topics"]
    E --> A
    classDef learn fill:#453217,stroke:#fbbf24,color:#fff;
    classDef practical fill:#312653,stroke:#a78bfa,color:#fff;
    classDef practice fill:#12344b,stroke:#38bdf8,color:#fff;
    classDef review fill:#123d30,stroke:#34d399,color:#fff;
    class A learn;
    class B,C practical;
    class D practice;
    class E review;
```

| Learning component | What the learner can do | Route |
|---|---|---|
| Dashboard | See progress, exam blueprint, eight-week study route and resume last activity | `/` |
| Quick guides | Explore topics from fundamentals to architecture trade-offs and exam distractors | `/guias` |
| Exam simulator | Practice, flag answers, review explanations and identify weak areas | `/simulador` |
| Interactive playbooks | Experiment with calculators, scenario games, quizzes and reference sheets | `/playbooks` |
| Diagram library | Navigate visual AWS architecture patterns and inspect Mermaid source | `/diagramas` |

Responsive navigation, global search and light/dark themes connect the learning areas. Progress persists in the browser and can synchronize through a configured personal cloud backend.

### Architecture knowledge map

| Domain | Exam weight | Representative topics |
|---|---:|---|
| 🟠 Secure design | **30%** | IAM, KMS, network boundaries, WAF, Secrets Manager |
| 🔵 Resilient design | **26%** | Multi-AZ, Auto Scaling, queues, recovery, decoupling |
| 🟣 High-performing design | **24%** | EC2, caching, storage, databases, containers and serverless |
| 🟢 Cost-optimized design | **20%** | Purchase models, S3 lifecycle, data transfer and managed services |

The domain percentages describe the official exam blueprint, not the distribution of this project's practice questions. Source: [AWS SAA-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03.html).

## Exam simulator

<table>
<tr><td align="center"><h2>65</h2>Questions per full mock exam</td><td align="center"><h2>130</h2>Minutes per full mock exam</td><td align="center"><h2>5</h2>Practice modes</td></tr>
</table>

| Mode | Session | Feedback |
|---|---|---|
| Full mock | 65 randomly selected questions, 130-minute timer | Results after submission |
| Quick practice | 20 randomly selected questions | Immediate explanations |
| Complete bank | All 298 questions | Immediate explanations |
| Topic practice | Questions from a chosen module, prioritizing unseen items | Immediate explanations |
| Weak-area drill | Prior mistakes and selected low-accuracy modules | Targeted review |

The engine supports shuffled options, single and multiple responses, pause/resume, flagged questions, per-module results, attempt history and JSON backup export/import. Unfinished attempts and question-level statistics are persisted locally.

### Scoring and readiness

```mermaid
flowchart TB
    A["Submit answers"] --> B["Exact answer-set comparison"]
    B --> C["Calculate raw practice accuracy"]
    C --> D["Save attempt and module statistics"]
    D --> E{"Knowledge gaps?"}
    E -->|Yes| F["Review explanations and drill weak modules"]
    E -->|No| G["Attempt a new timed mock"]
    F --> G
    G --> A
    classDef focus fill:#12344b,stroke:#38bdf8,color:#fff;
    class B,C,D focus;
```

> [!IMPORTANT]
> The application uses **72% raw practice accuracy** as a feedback threshold. AWS reports a **scaled passing score of 720/1000**, which is not equivalent to 72% correct answers. The official exam includes scored and unscored items. The simulator is a preparation tool, not an official scoring replica; no practice score can guarantee certification.

### Recommended study rules

- Understand the requirements before choosing a service: availability, security, latency, recovery time and cost.
- Practice without notes, then study the explanations for both correct and incorrect answers.
- Review low-accuracy modules before repeating a full timed mock.
- As a personal readiness target, aim for at least **85% consistently** on unfamiliar or reshuffled practice questions, not just a memorized set. This is a suggested benchmark, not an AWS passing requirement.
- Reinforce theory with hands-on AWS labs and verify service limits and pricing against current AWS documentation.

## Eight-week learning roadmap

| Weeks | Focus | Outcome |
|---|---|---|
| 1–2 | Foundations, IAM, EC2, EBS/EFS, ELB and Auto Scaling | Explain identity, compute and core infrastructure |
| 3–4 | S3, RDS/Aurora, DynamoDB, caching and analytics | Select storage and data solutions for requirements |
| 5–6 | VPC, Route 53, CloudFront, connectivity, KMS, WAF, messaging | Reason about network, security and integration patterns |
| 7 | Monitoring, migration, Well-Architected, disaster recovery and cost | Compare reliability and cost trade-offs |
| 8 | Timed mocks, weak-area drills and exam patterns | Assess readiness and close knowledge gaps |

### Examples of architectural decision-making

| Scenario | Compare | Key question |
|---|---|---|
| A database must remain available during infrastructure failure | Multi-AZ deployment vs read replicas | Availability or read scaling? |
| Bursty background work must not overwhelm a service | SQS buffering vs synchronous calls | Can workload components be decoupled? |
| Private workloads need to reach an AWS service | VPC endpoints vs NAT routing | Which route supports the service and minimizes exposure or cost? |
| Recovery must meet business requirements | Backup/restore, pilot light, warm standby, active-active | What RPO/RTO and budget are acceptable? |

These are illustrative study prompts, not a deployment checklist or universal service recommendations.

## Engineering architecture

The application uses a typed React frontend with modular content indexes and local-first progress persistence. A Vercel-compatible API provides an optional Redis-backed personal synchronization mechanism.

```mermaid
flowchart TB
    U["Learner · browser"] --> APP["React 19 + TypeScript SPA"]
    APP --> ROUTER["React Router"]
    ROUTER --> UI["Dashboard / Guides / Simulator / Playbooks / Diagrams"]
    UI --> CONTENT["Markdown guides · JSON questions · HTML playbooks"]
    CONTENT --> RENDER["Markdown and Mermaid renderers"]
    UI --> LOCAL["Browser localStorage"]
    LOCAL <--> SYNC["Progress sync · debounce and timestamps"]
    SYNC <-->|GET / POST JSON| API["Vercel-compatible API"]
    API <--> DB[("Upstash Redis")]
    classDef frontend fill:#153953,stroke:#38bdf8,color:#fff;
    classDef storage fill:#153c32,stroke:#34d399,color:#fff;
    classDef backend fill:#46341c,stroke:#fbbf24,color:#fff;
    class APP,ROUTER,UI,RENDER frontend;
    class LOCAL,DB storage;
    class SYNC,API backend;
```

### What the implementation demonstrates

| Engineering area | Implementation evidence |
|---|---|
| Typed frontend architecture | React components, route-driven views, TypeScript data contracts |
| Content engineering | Structured JSON question bank, Markdown indexes, embedded interactive HTML playbooks |
| State management | Persistent exam drafts, question statistics, history and progress |
| Visualization | Mermaid diagrams, topic progress indicators and results breakdowns |
| API integration | GET/POST progress API and Redis persistence |
| Synchronization design | 1.5-second debounced writes, timestamp-based reconciliation, reconnect and pending-save handling |
| Build engineering | TypeScript compilation, Vite production bundling and separate Mermaid/Markdown/router chunks |
| Deployment configuration | Vercel SPA rewrites and serverless API layout |

The synchronization mechanism is last-write-wins, not conflict-free collaborative editing.

<details>
<summary><b>Technology stack and repository map</b></summary>

| Layer | Technology |
|---|---|
| Language and application | TypeScript, React, JavaScript/HTML playbooks |
| UI | Tailwind CSS, Lucide React |
| Navigation | React Router |
| Content | JSON, Markdown, react-markdown, remark-gfm |
| Diagrams | Mermaid |
| Tooling | Vite, TypeScript compiler, Node.js/npm |
| Data | Browser localStorage, Upstash Redis |
| Hosting configuration | Vercel |

| Path | Purpose |
|---|---|
| [src/App.tsx](src/App.tsx) | Application routes and theme provider |
| [src/pages/](src/pages/) | Dashboard and learning modules |
| [src/components/](src/components/) | Shared presentation and navigation |
| [src/data/](src/data/) | Study guides, question bank, diagram indexes and playbook metadata |
| [public/playbooks/](public/playbooks/) | Interactive HTML exercises |
| [src/utils/cloudSync.ts](src/utils/cloudSync.ts) | Local progress and optional cloud synchronization |
| [api/progress.ts](api/progress.ts) | Redis-backed progress endpoint |
| [vite.config.ts](vite.config.ts) | Build configuration |
| [vercel.json](vercel.json) | Hosting and SPA rewrite configuration |

</details>

## Run locally

Prerequisites: a compatible Node.js runtime and npm.

```bash
git clone https://github.com/Dieg0GM/aws-saa-hub.git
cd aws-saa-hub
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

```bash
npm run build
npm run preview
```

The build script runs TypeScript compilation followed by Vite's production build. These commands are defined in [package.json](package.json); a clean installation and build have not been independently executed as part of this documentation review.

### Personal cloud synchronization

The optional progress API accepts server-side Redis configuration via `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or the supported `KV_REST_API_*` equivalents). Never commit actual credentials.

> [!WARNING]
> The current API stores progress under a shared Redis key and does not implement per-user authentication or isolation within the inspected handler. Treat it as a single-user study backend, not a public multi-tenant service. Before sharing a hosted demo, protect the endpoint or disable remote sync and use browser-local progress. Do not connect a recruiter-facing demo to private study data.

## Portfolio value

This project is an example of turning a personal learning need into an integrated software product: content modeling, UI development, stateful assessment, architecture visualization and cloud-connected persistence.

For a technical review, start with the [simulator implementation](src/pages/SimulatorPage.tsx), [progress synchronization](src/utils/cloudSync.ts) and [Vite configuration](vite.config.ts). These show application engineering choices beyond static documentation. The AWS concepts are instructional; the project is not evidence that every illustrated architecture has been deployed in AWS.

### Verification and next steps

- [x] Integrated guide, question, playbook and diagram catalogs
- [x] Timed exam and practice workflows represented in source
- [x] Browser progress tracking and cloud sync code
- [x] Vercel configuration
- [ ] Reproducible clean build and automated regression suite
- [ ] Validate study content against the latest AWS documentation
- [ ] Secure shared-demo deployment and distinct user progress
- [ ] Add real application screenshots and a verified recruiter demo URL

## Credits and references

This project combines an application and adapted educational material. The existing application credits:

- [ChathurangaVKD — AWS Certified Solutions Architect Associate SAA-C03](https://github.com/ChathurangaVKD/AWS-Certified-Solutions-Architect-Associate-SAA-C03) — playbooks and diagrams; credited as MIT in the application.
- [RonitSachdev — AWS SAA-C03 Guides](https://github.com/RonitSachdev/aws-saa-c03-guides) — study guides; credited as CC BY 4.0 in the application.
- [AWS certification exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03.html) and [certification overview](https://aws.amazon.com/certification/certified-solutions-architect-associate/) — official exam information.

Retain applicable original copyright, license and attribution notices; confirm the provenance and redistribution rights of the question bank and adapted resources before wider publication. No repository-wide license is asserted here.

---

<div align="center">

**Diego García** · [GitHub portfolio](https://github.com/Dieg0GM)

Systems Integration · Software Engineering · Cloud & DevOps

<sub>Independent educational portfolio project. Not affiliated with or endorsed by Amazon Web Services.</sub>

</div>
