-- ============================================================================
-- Screenly — V2 Seed Skills, Aliases & Relations Data
-- ============================================================================

-- 1. SEED SKILLS (~200 phổ biến theo category)
INSERT INTO skills (id, canonical_name, category) VALUES
-- Programming Languages (1 - 30)
(1, 'Java', 'Programming Language'),
(2, 'Python', 'Programming Language'),
(3, 'JavaScript', 'Programming Language'),
(4, 'TypeScript', 'Programming Language'),
(5, 'C++', 'Programming Language'),
(6, 'C#', 'Programming Language'),
(7, 'Go', 'Programming Language'),
(8, 'Rust', 'Programming Language'),
(9, 'PHP', 'Programming Language'),
(10, 'Ruby', 'Programming Language'),
(11, 'Kotlin', 'Programming Language'),
(12, 'Swift', 'Programming Language'),
(13, 'Scala', 'Programming Language'),
(14, 'Dart', 'Programming Language'),
(15, 'R', 'Programming Language'),
(16, 'Shell', 'Programming Language'),
(17, 'Bash', 'Programming Language'),
(18, 'HTML5', 'Programming Language'),
(19, 'CSS3', 'Programming Language'),
(20, 'SQL', 'Programming Language'),
(21, 'Groovy', 'Programming Language'),
(22, 'Elixir', 'Programming Language'),
(23, 'Objective-C', 'Programming Language'),
(24, 'Perl', 'Programming Language'),
(25, 'Haskell', 'Programming Language'),
(26, 'Lua', 'Programming Language'),
(27, 'Solidity', 'Programming Language'),
(28, 'MATLAB', 'Programming Language'),
(29, 'VBA', 'Programming Language'),
(30, 'PowerShell', 'Programming Language'),

-- Backend Frameworks & Technologies (31 - 65)
(31, 'Spring Boot', 'Backend Framework'),
(32, 'Spring Framework', 'Backend Framework'),
(33, 'Node.js', 'Backend Framework'),
(34, 'Express.js', 'Backend Framework'),
(35, 'NestJS', 'Backend Framework'),
(36, 'Django', 'Backend Framework'),
(37, 'Flask', 'Backend Framework'),
(38, 'FastAPI', 'Backend Framework'),
(39, 'ASP.NET Core', 'Backend Framework'),
(40, '.NET', 'Backend Framework'),
(41, 'Laravel', 'Backend Framework'),
(42, 'Symfony', 'Backend Framework'),
(43, 'Ruby on Rails', 'Backend Framework'),
(44, 'Ktor', 'Backend Framework'),
(45, 'Micronaut', 'Backend Framework'),
(46, 'Quarkus', 'Backend Framework'),
(47, 'Hibernate', 'Backend Framework'),
(48, 'JPA', 'Backend Framework'),
(49, 'MyBatis', 'Backend Framework'),
(50, 'Gin', 'Backend Framework'),
(51, 'Fiber', 'Backend Framework'),
(52, 'Echo', 'Backend Framework'),
(53, 'Spring Cloud', 'Backend Framework'),
(54, 'Spring Security', 'Backend Framework'),
(55, 'Spring Data', 'Backend Framework'),
(56, 'Spring AI', 'Backend Framework'),
(57, 'Phoenix', 'Backend Framework'),
(58, 'Actix Web', 'Backend Framework'),
(59, 'Rocket', 'Backend Framework'),
(60, 'Tornado', 'Backend Framework'),
(61, 'CakePHP', 'Backend Framework'),
(62, 'CodeIgniter', 'Backend Framework'),
(63, 'Fastify', 'Backend Framework'),
(64, 'Koa', 'Backend Framework'),
(65, 'Vert.x', 'Backend Framework'),

-- Frontend Frameworks & Libraries (66 - 95)
(66, 'React', 'Frontend Framework'),
(67, 'Angular', 'Frontend Framework'),
(68, 'Vue.js', 'Frontend Framework'),
(69, 'Next.js', 'Frontend Framework'),
(70, 'Nuxt.js', 'Frontend Framework'),
(71, 'Svelte', 'Frontend Framework'),
(72, 'SvelteKit', 'Frontend Framework'),
(73, 'Tailwind CSS', 'Frontend Framework'),
(74, 'Bootstrap', 'Frontend Framework'),
(75, 'Redux', 'Frontend Framework'),
(76, 'Redux Toolkit', 'Frontend Framework'),
(77, 'Zustand', 'Frontend Framework'),
(78, 'TanStack Query', 'Frontend Framework'),
(79, 'RxJS', 'Frontend Framework'),
(80, 'Material-UI', 'Frontend Framework'),
(81, 'Ant Design', 'Frontend Framework'),
(82, 'Chakra UI', 'Frontend Framework'),
(83, 'Shadcn UI', 'Frontend Framework'),
(84, 'Sass', 'Frontend Framework'),
(85, 'Less', 'Frontend Framework'),
(86, 'jQuery', 'Frontend Framework'),
(87, 'Webpack', 'Frontend Framework'),
(88, 'Vite', 'Frontend Framework'),
(89, 'Rollup', 'Frontend Framework'),
(90, 'Babel', 'Frontend Framework'),
(91, 'Remix', 'Frontend Framework'),
(92, 'Astro', 'Frontend Framework'),
(93, 'Gatsby', 'Frontend Framework'),
(94, 'Electron', 'Frontend Framework'),
(95, 'Three.js', 'Frontend Framework'),

-- Mobile App Development (96 - 110)
(96, 'React Native', 'Mobile Development'),
(97, 'Flutter', 'Mobile Development'),
(98, 'Android SDK', 'Mobile Development'),
(99, 'iOS SDK', 'Mobile Development'),
(100, 'SwiftUI', 'Mobile Development'),
(101, 'Jetpack Compose', 'Mobile Development'),
(102, 'Xamarin', 'Mobile Development'),
(103, 'Ionic', 'Mobile Development'),
(104, 'Cordova', 'Mobile Development'),
(105, 'Capacitor', 'Mobile Development'),
(106, 'Objective-C iOS', 'Mobile Development'),
(107, 'Expo', 'Mobile Development'),
(108, 'Kotlin Multiplatform', 'Mobile Development'),
(109, 'CocoaPods', 'Mobile Development'),
(110, 'Gradle Android', 'Mobile Development'),

-- Databases & Caching (111 - 135)
(111, 'MySQL', 'Database'),
(112, 'PostgreSQL', 'Database'),
(113, 'MongoDB', 'Database'),
(114, 'Redis', 'Database'),
(115, 'Oracle Database', 'Database'),
(116, 'Microsoft SQL Server', 'Database'),
(117, 'SQLite', 'Database'),
(118, 'MariaDB', 'Database'),
(119, 'Elasticsearch', 'Database'),
(120, 'Cassandra', 'Database'),
(121, 'DynamoDB', 'Database'),
(122, 'Couchbase', 'Database'),
(123, 'Neo4j', 'Database'),
(124, 'Firebase Realtime Database', 'Database'),
(125, 'Supabase', 'Database'),
(126, 'ClickHouse', 'Database'),
(127, 'InfluxDB', 'Database'),
(128, 'CockroachDB', 'Database'),
(129, 'Memcached', 'Database'),
(130, 'Amazon RDS', 'Database'),
(131, 'Amazon Aurora', 'Database'),
(132, 'OpenSearch', 'Database'),
(133, 'Milvus', 'Database'),
(134, 'Pinecone', 'Database'),
(135, 'Qdrant', 'Database'),

-- Cloud & DevOps (136 - 165)
(136, 'Docker', 'DevOps & Cloud'),
(137, 'Kubernetes', 'DevOps & Cloud'),
(138, 'AWS', 'DevOps & Cloud'),
(139, 'Google Cloud Platform', 'DevOps & Cloud'),
(140, 'Microsoft Azure', 'DevOps & Cloud'),
(141, 'Terraform', 'DevOps & Cloud'),
(142, 'Ansible', 'DevOps & Cloud'),
(143, 'Jenkins', 'DevOps & Cloud'),
(144, 'GitLab CI/CD', 'DevOps & Cloud'),
(145, 'GitHub Actions', 'DevOps & Cloud'),
(146, 'Helm', 'DevOps & Cloud'),
(147, 'Prometheus', 'DevOps & Cloud'),
(148, 'Grafana', 'DevOps & Cloud'),
(149, 'Linux', 'DevOps & Cloud'),
(150, 'Nginx', 'DevOps & Cloud'),
(151, 'Apache HTTP Server', 'DevOps & Cloud'),
(152, 'OpenShift', 'DevOps & Cloud'),
(153, 'ArgoCD', 'DevOps & Cloud'),
(154, 'Podman', 'DevOps & Cloud'),
(155, 'Docker Swarm', 'DevOps & Cloud'),
(156, 'CircleCI', 'DevOps & Cloud'),
(157, 'Travis CI', 'DevOps & Cloud'),
(158, 'SonarQube', 'DevOps & Cloud'),
(159, 'ELK Stack', 'DevOps & Cloud'),
(160, 'Datadog', 'DevOps & Cloud'),
(161, 'New Relic', 'DevOps & Cloud'),
(162, 'Cloudflare', 'DevOps & Cloud'),
(163, 'Vercel', 'DevOps & Cloud'),
(164, 'Netlify', 'DevOps & Cloud'),
(165, 'Vault', 'DevOps & Cloud'),

-- Message Brokers & Streaming (166 - 175)
(166, 'Apache Kafka', 'Messaging & Streaming'),
(167, 'RabbitMQ', 'Messaging & Streaming'),
(168, 'ActiveMQ', 'Messaging & Streaming'),
(169, 'Apache Pulsar', 'Messaging & Streaming'),
(170, 'Amazon SQS', 'Messaging & Streaming'),
(171, 'Amazon SNS', 'Messaging & Streaming'),
(172, 'Google Pub/Sub', 'Messaging & Streaming'),
(173, 'ZeroMQ', 'Messaging & Streaming'),
(174, 'NATS', 'Messaging & Streaming'),
(175, 'Celery', 'Messaging & Streaming'),

-- AI, Machine Learning & Data Science (176 - 195)
(176, 'Machine Learning', 'AI & Data Science'),
(177, 'Deep Learning', 'AI & Data Science'),
(178, 'TensorFlow', 'AI & Data Science'),
(179, 'PyTorch', 'AI & Data Science'),
(180, 'Scikit-learn', 'AI & Data Science'),
(181, 'Pandas', 'AI & Data Science'),
(182, 'NumPy', 'AI & Data Science'),
(183, 'Keras', 'AI & Data Science'),
(184, 'Hugging Face', 'AI & Data Science'),
(185, 'OpenCV', 'AI & Data Science'),
(186, 'LangChain', 'AI & Data Science'),
(187, 'LlamaIndex', 'AI & Data Science'),
(188, 'Apache Spark', 'AI & Data Science'),
(189, 'Apache Hadoop', 'AI & Data Science'),
(190, 'Apache Airflow', 'AI & Data Science'),
(191, 'NLP', 'AI & Data Science'),
(192, 'Computer Vision', 'AI & Data Science'),
(193, 'Large Language Models', 'AI & Data Science'),
(194, 'Retrieval-Augmented Generation', 'AI & Data Science'),
(195, 'Vector Embeddings', 'AI & Data Science'),

-- Architecture, Testing, Security & Methodology (196 - 215)
(196, 'Microservices', 'Architecture & Methodologies'),
(197, 'RESTful API', 'Architecture & Methodologies'),
(198, 'GraphQL', 'Architecture & Methodologies'),
(199, 'gRPC', 'Architecture & Methodologies'),
(200, 'OAuth2', 'Architecture & Methodologies'),
(201, 'JWT', 'Architecture & Methodologies'),
(202, 'Single Sign-On', 'Architecture & Methodologies'),
(203, 'Clean Architecture', 'Architecture & Methodologies'),
(204, 'Domain-Driven Design', 'Architecture & Methodologies'),
(205, 'Test-Driven Development', 'Architecture & Methodologies'),
(206, 'Agile', 'Architecture & Methodologies'),
(207, 'Scrum', 'Architecture & Methodologies'),
(208, 'JUnit', 'Testing & QA'),
(209, 'Mockito', 'Testing & QA'),
(210, 'Jest', 'Testing & QA'),
(211, 'Cypress', 'Testing & QA'),
(212, 'Selenium', 'Testing & QA'),
(213, 'Playwright', 'Testing & QA'),
(214, 'Git', 'Tools'),
(215, 'Postman', 'Tools');

-- ============================================================================
-- 2. SEED SKILL ALIASES (Ánh xạ alias viết thường về skill_id)
-- ============================================================================
INSERT INTO skill_aliases (skill_id, alias) VALUES
-- Java (1)
(1, 'java'),
(1, 'core java'),
(1, 'java 8'),
(1, 'java 11'),
(1, 'java 17'),
(1, 'java 21'),
(1, 'java se'),
(1, 'java ee'),
(1, 'jakarta ee'),

-- Python (2)
(2, 'python'),
(2, 'python3'),
(2, 'py'),
(2, 'python 3'),

-- JavaScript (3)
(3, 'javascript'),
(3, 'js'),
(3, 'es6'),
(3, 'es6+'),
(3, 'ecmascript'),

-- TypeScript (4)
(4, 'typescript'),
(4, 'ts'),

-- C++ (5)
(5, 'c++'),
(5, 'cpp'),
(5, 'c/c++'),

-- C# (6)
(6, 'c#'),
(6, 'csharp'),
(6, 'c-sharp'),

-- Go (7)
(7, 'go'),
(7, 'golang'),
(7, 'go-lang'),

-- Rust (8)
(8, 'rust'),
(8, 'rustlang'),

-- PHP (9)
(9, 'php'),
(9, 'php7'),
(9, 'php8'),

-- Ruby (10)
(10, 'ruby'),
(10, 'ruby lang'),

-- Kotlin (11)
(11, 'kotlin'),
(11, 'kotlin/jvm'),

-- Swift (12)
(12, 'swift'),
(12, 'swift5'),

-- HTML5 (18)
(18, 'html'),
(18, 'html5'),

-- CSS3 (19)
(19, 'css'),
(19, 'css3'),

-- SQL (20)
(20, 'sql'),
(20, 'ansi sql'),
(20, 't-sql'),
(20, 'pl/sql'),

-- Spring Boot (31)
(31, 'spring boot'),
(31, 'springboot'),
(31, 'spring-boot'),
(31, 'spring boot 3'),
(31, 'spring-boot-framework'),

-- Spring Framework (32)
(32, 'spring'),
(32, 'spring framework'),
(32, 'spring core'),
(32, 'spring mvc'),

-- Node.js (33)
(33, 'node.js'),
(33, 'nodejs'),
(33, 'node js'),
(33, 'node'),

-- Express.js (34)
(34, 'express.js'),
(34, 'expressjs'),
(34, 'express js'),
(34, 'express'),

-- NestJS (35)
(35, 'nestjs'),
(35, 'nest.js'),
(35, 'nest js'),

-- Django (36)
(36, 'django'),
(36, 'django rest framework'),
(36, 'drf'),

-- Flask (37)
(37, 'flask'),

-- FastAPI (38)
(38, 'fastapi'),
(38, 'fast api'),

-- ASP.NET Core (39)
(39, 'asp.net core'),
(39, 'asp.net'),
(39, 'aspnetcore'),
(39, 'aspnet'),

-- .NET (40)
(40, '.net'),
(40, 'dotnet'),
(40, '.net core'),
(40, 'net core'),

-- Laravel (41)
(41, 'laravel'),

-- Hibernate (47)
(47, 'hibernate'),
(47, 'hibernate orm'),

-- JPA (48)
(48, 'jpa'),
(48, 'java persistence api'),

-- React (66)
(66, 'react'),
(66, 'reactjs'),
(66, 'react.js'),
(66, 'react js'),

-- Angular (67)
(67, 'angular'),
(67, 'angularjs'),
(67, 'angular.js'),
(67, 'angular 2+'),

-- Vue.js (68)
(68, 'vue'),
(68, 'vuejs'),
(68, 'vue.js'),
(68, 'vue js'),
(68, 'vue 3'),

-- Next.js (69)
(69, 'next.js'),
(69, 'nextjs'),
(69, 'next js'),

-- Nuxt.js (70)
(70, 'nuxt.js'),
(70, 'nuxtjs'),
(70, 'nuxt js'),

-- Svelte (71)
(71, 'svelte'),
(71, 'svelte.js'),

-- Tailwind CSS (73)
(73, 'tailwind'),
(73, 'tailwind css'),
(73, 'tailwindcss'),

-- Bootstrap (74)
(74, 'bootstrap'),
(74, 'bootstrap 5'),

-- Redux (75)
(75, 'redux'),
(75, 'redux toolkit'),
(75, 'rtk'),

-- TanStack Query (78)
(78, 'tanstack query'),
(78, 'react query'),

-- Vite (88)
(88, 'vite'),
(88, 'vitejs'),

-- React Native (96)
(96, 'react native'),
(96, 'react-native'),
(96, 'rn'),

-- Flutter (97)
(97, 'flutter'),

-- Android SDK (98)
(98, 'android'),
(98, 'android sdk'),
(98, 'android development'),

-- iOS SDK (99)
(99, 'ios'),
(99, 'ios sdk'),
(99, 'ios development'),

-- SwiftUI (100)
(100, 'swiftui'),

-- Jetpack Compose (101)
(101, 'jetpack compose'),
(101, 'compose'),

-- MySQL (111)
(111, 'mysql'),
(111, 'my-sql'),

-- PostgreSQL (112)
(112, 'postgresql'),
(112, 'postgres'),
(112, 'postgre'),
(112, 'pgsql'),

-- MongoDB (113)
(113, 'mongodb'),
(113, 'mongo'),
(113, 'mongo db'),

-- Redis (114)
(114, 'redis'),
(114, 'redis cache'),

-- Oracle Database (115)
(115, 'oracle'),
(115, 'oracle db'),
(115, 'oracle database'),

-- Microsoft SQL Server (116)
(116, 'sql server'),
(116, 'mssql'),
(116, 'ms sql'),
(116, 'ms sql server'),

-- SQLite (117)
(117, 'sqlite'),
(117, 'sqlite3'),

-- MariaDB (118)
(118, 'mariadb'),
(118, 'maria db'),

-- Elasticsearch (119)
(119, 'elasticsearch'),
(119, 'elastic search'),
(119, 'elastic'),

-- Docker (136)
(136, 'docker'),
(136, 'docker compose'),
(136, 'docker-compose'),

-- Kubernetes (137)
(137, 'kubernetes'),
(137, 'k8s'),
(137, 'kube'),

-- AWS (138)
(138, 'aws'),
(138, 'amazon web services'),
(138, 'amazon aws'),

-- Google Cloud Platform (139)
(139, 'google cloud platform'),
(139, 'google cloud'),
(139, 'gcp'),

-- Microsoft Azure (140)
(140, 'microsoft azure'),
(140, 'azure'),
(140, 'azure cloud'),

-- Terraform (141)
(141, 'terraform'),

-- Ansible (142)
(142, 'ansible'),

-- Jenkins (143)
(143, 'jenkins'),

-- GitLab CI/CD (144)
(144, 'gitlab ci'),
(144, 'gitlab ci/cd'),
(144, 'gitlab cicd'),

-- GitHub Actions (145)
(145, 'github actions'),
(145, 'gh actions'),

-- Linux (149)
(149, 'linux'),
(149, 'ubuntu'),
(149, 'centos'),
(149, 'debian'),

-- Nginx (150)
(150, 'nginx'),

-- Apache Kafka (166)
(166, 'kafka'),
(166, 'apache kafka'),

-- RabbitMQ (167)
(167, 'rabbitmq'),
(167, 'rabbit mq'),

-- Machine Learning (176)
(176, 'machine learning'),
(176, 'ml'),

-- Deep Learning (177)
(177, 'deep learning'),
(177, 'dl'),

-- TensorFlow (178)
(178, 'tensorflow'),
(178, 'tf'),

-- PyTorch (179)
(179, 'pytorch'),

-- Microservices (196)
(196, 'microservices'),
(196, 'microservice'),
(196, 'micro-services'),

-- RESTful API (197)
(197, 'restful api'),
(197, 'rest api'),
(197, 'rest'),
(197, 'restful'),

-- GraphQL (198)
(198, 'graphql'),
(198, 'graph-ql'),

-- gRPC (199)
(199, 'grpc'),

-- OAuth2 (200)
(200, 'oauth2'),
(200, 'oauth 2.0'),
(200, 'oauth'),

-- JWT (201)
(201, 'jwt'),
(201, 'json web token'),

-- Git (214)
(214, 'git'),
(214, 'github'),
(214, 'gitlab'),

-- Postman (215)
(215, 'postman');

-- ============================================================================
-- 3. SEED SKILL RELATIONS (Quan hệ tương đương phục vụ tính điểm Partial)
-- ============================================================================
INSERT INTO skill_relations (skill_id, related_skill_id) VALUES
-- RDBMS relations (MySQL, PostgreSQL, MariaDB, Oracle, SQL Server)
(111, 112), (112, 111), -- MySQL <-> PostgreSQL
(111, 118), (118, 111), -- MySQL <-> MariaDB
(112, 115), (115, 112), -- PostgreSQL <-> Oracle Database
(111, 116), (116, 111), -- MySQL <-> MS SQL Server
(112, 116), (116, 112), -- PostgreSQL <-> MS SQL Server

-- NoSQL & Document stores (MongoDB, Cassandra, Couchbase)
(113, 120), (120, 113), -- MongoDB <-> Cassandra
(113, 121), (121, 113), -- MongoDB <-> DynamoDB

-- Caching (Redis, Memcached)
(114, 129), (129, 114), -- Redis <-> Memcached

-- Frontend UI Frameworks (React, Vue.js, Angular, Svelte)
(66, 68), (68, 66),     -- React <-> Vue.js
(66, 67), (67, 66),     -- React <-> Angular
(68, 67), (67, 68),     -- Vue.js <-> Angular
(66, 71), (71, 66),     -- React <-> Svelte

-- SSR / Fullstack Frameworks (Next.js, Nuxt.js, SvelteKit, Remix)
(69, 70), (70, 69),     -- Next.js <-> Nuxt.js
(69, 91), (91, 69),     -- Next.js <-> Remix

-- CSS Frameworks (Tailwind CSS, Bootstrap)
(73, 74), (74, 73),     -- Tailwind CSS <-> Bootstrap

-- Mobile (React Native, Flutter)
(96, 97), (97, 96),     -- React Native <-> Flutter

-- Languages JVM (Java, Kotlin, Scala)
(1, 11), (11, 1),       -- Java <-> Kotlin
(1, 13), (13, 1),       -- Java <-> Scala

-- Languages Web (JavaScript, TypeScript)
(3, 4), (4, 3),         -- JavaScript <-> TypeScript

-- Python Web Frameworks (Django, Flask, FastAPI)
(36, 37), (37, 36),     -- Django <-> Flask
(37, 38), (38, 37),     -- Flask <-> FastAPI
(36, 38), (38, 36),     -- Django <-> FastAPI

-- Node Backend (Express.js, NestJS, Fastify)
(34, 35), (35, 34),     -- Express.js <-> NestJS
(34, 63), (63, 34),     -- Express.js <-> Fastify

-- Cloud Providers (AWS, GCP, Azure)
(138, 139), (139, 138), -- AWS <-> GCP
(138, 140), (140, 138), -- AWS <-> Azure
(139, 140), (140, 139), -- GCP <-> Azure

-- Container & Orchestration (Docker, Podman, Kubernetes, Docker Swarm, OpenShift)
(136, 154), (154, 136), -- Docker <-> Podman
(137, 155), (155, 137), -- Kubernetes <-> Docker Swarm
(137, 152), (152, 137), -- Kubernetes <-> OpenShift

-- CI/CD (Jenkins, GitLab CI/CD, GitHub Actions)
(143, 144), (144, 143), -- Jenkins <-> GitLab CI/CD
(144, 145), (145, 144), -- GitLab CI/CD <-> GitHub Actions
(143, 145), (145, 143), -- Jenkins <-> GitHub Actions

-- Messaging (Kafka, RabbitMQ, ActiveMQ, Pulsar)
(166, 167), (167, 166), -- Kafka <-> RabbitMQ
(167, 168), (168, 167), -- RabbitMQ <-> ActiveMQ
(166, 169), (169, 166), -- Kafka <-> Apache Pulsar

-- Testing Frameworks (JUnit, TestNG, Jest, Mocha)
(210, 211), (211, 210), -- Jest <-> Cypress
(211, 213), (213, 211); -- Cypress <-> Playwright
