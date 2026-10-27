AI Resume Screening & Matching Platform | GitHub
2026
• Tech Stack: Java 21, Spring Boot, Spring AI (ChatClient, EmbeddingModel, VectorStore), Google Gemini API, Redis Vector Store,
MySQL, React, TypeScript, Docker
• Building a platform that scores how well a CV fits a job description: candidates get a fit score, matched/missing skills and CV
suggestions; recruiters rank batches of CVs against a single JD.
• AI Pipeline: Implemented an ingestion pipeline using Apache Tika for text extraction, Spring AI structured output (Gemini) to map
LLM responses into typed Java records, skill normalization via an alias dictionary, and embeddings indexed in Redis Vector Store
for semantic similarity search.
• Explainable Scoring: Implemented a configurable 4-component formula (skills, semantic similarity, experience, education)
computed deterministically in Java. The LLM never decides the score, it only writes explanations from computed
matched/partial/missing skills, with a guardrail that drops any skill not present in the data.
• Reliability & Safety: Async CV processing with task tracking; defended against prompt injection from untrusted CV content
(delimited input, schema-validated output) and validated uploads by MIME type and magic bytes.
