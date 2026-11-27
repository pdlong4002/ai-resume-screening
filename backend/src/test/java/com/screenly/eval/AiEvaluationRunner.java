package com.screenly.eval;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.JdStructuredData;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillsDto;
import com.screenly.ai.prompt.PromptTemplates;
import com.screenly.ai.service.StructuredDataValidator;
import com.screenly.jd.entity.JobDescription;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.service.ScoringEngine;
import com.screenly.resume.entity.Resume;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.repository.SkillRepository;
import com.screenly.skill.service.SkillService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import javax.sql.DataSource;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Supplier;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A1 (G10–G12): đánh giá chất lượng AI trên bộ dữ liệu chuẩn {@code src/test/resources/eval} (30 CV + 10 JD tự tạo).
 * <p>
 * Gọi Gemini THẬT nên không chạy trong CI. Chạy tay (cần GEMINI_API_KEY / LLM_API_KEY trong môi trường hoặc ../.env):
 * <pre>./mvnw test -Dtest=AiEvaluationRunner -Deval=true</pre>
 * Đi đúng pipeline thật: LLM bóc tách → StructuredDataValidator → SkillService.normalizeSkills → ScoringEngine.
 * Điểm semantic bỏ qua (không gọi embedding): engine tự chuẩn hóa lại trọng số trên 3 phần còn lại.
 * Đo: precision / recall skill, sai số số năm, đúng học vấn, độ ổn định (3 lần chạy), Spearman thứ hạng theo từng JD.
 * Báo cáo: {@code target/eval/report.md}; kết quả AI lưu đệm ở {@code target/eval/cache} (chạy lại tiếp từ chỗ dở khi hết hạn mức). Không log nội dung CV (dữ liệu tự tạo, nhưng giữ đúng quy tắc).
 */
@SpringBootTest
@ActiveProfiles("test")
@EnabledIfSystemProperty(named = "eval", matches = "true")
class AiEvaluationRunner {

    /** Mặc định 0 (bỏ đo ổn định) để vừa hạn mức Gemini miễn phí; bật bằng -Deval.stabilityCvs=5. */
    private static final int STABILITY_CVS = Integer.getInteger("eval.stabilityCvs", 0);
    /** Mặc định false: xếp hạng dùng skill / năm / học vấn của JD trong đáp án (không gọi AI đọc JD); bật bằng -Deval.parseJd=true. */
    private static final boolean PARSE_JD = Boolean.getBoolean("eval.parseJd");
    private static final int STABILITY_RUNS = 3;
    /** Giãn cách giữa các lần gọi Gemini để không vượt hạn mức gói miễn phí (đổi bằng -Deval.delayMs). */
    private static final long DELAY_MS = Long.getLong("eval.delayMs", 6500);

    @Autowired private LlmClient llmClient;
    @Autowired private StructuredDataValidator validator;
    @Autowired private SkillService skillService;
    @Autowired private SkillRepository skillRepository;
    @Autowired private ScoringEngine scoringEngine;
    @Autowired private DataSource dataSource;
    @Autowired private ObjectMapper objectMapper;

    @DynamicPropertySource
    static void realGeminiKey(DynamicPropertyRegistry registry) {
        String key = readApiKey();
        registry.add("spring.ai.openai.api-key", () -> key);
        registry.add("spring.ai.google.genai.embedding.api-key", () -> key);
        registry.add("screenly.ai.api-key", () -> key);
        // Cấu hình test cố định model giả; đánh giá dùng đúng model của app (LLM_MODEL trong .env)
        String model = readEnv("LLM_MODEL");
        if (model != null) {
            registry.add("spring.ai.openai.chat.options.model", () -> model);
            registry.add("screenly.ai.model", () -> model);
        }
    }

    private record CvResult(String id, Set<String> skills, Double years, String education) {
    }

    @Test
    void evaluate() throws Exception {
        seedSkillDictionary();
        JsonNode dataset = readJson("eval/dataset.json");

        // 1. Bóc tách từng CV và so với đáp án
        Map<String, CvResult> results = new LinkedHashMap<>();
        Map<String, ResumeStructuredData> parsed = new LinkedHashMap<>();
        List<String> rows = new ArrayList<>();
        double tp = 0, fp = 0, fn = 0, yearsAbsErr = 0;
        int yearsCount = 0, yearsWithinHalf = 0, eduCorrect = 0;
        for (JsonNode cv : dataset.get("cvs")) {
            String id = cv.get("id").asText();
            String text = readText("eval/" + cv.get("file").asText());
            ResumeStructuredData data = extractResume(id, text);
            CvResult r = new CvResult(id, canonical(allSkills(data)), data.totalYearsExperience(), data.highestEducationLevel());
            results.put(id, r);
            parsed.put(id, data);

            Set<String> gold = canonical(strings(cv.get("skills")));
            Set<String> hit = new TreeSet<>(r.skills());
            hit.retainAll(gold);
            Set<String> missed = new TreeSet<>(gold);
            missed.removeAll(r.skills());
            Set<String> extra = new TreeSet<>(r.skills());
            extra.removeAll(gold);
            tp += hit.size();
            fp += extra.size();
            fn += missed.size();

            double goldYears = cv.get("years").asDouble();
            String yearsCell = "—";
            if (r.years() != null) {
                double err = Math.abs(r.years() - goldYears);
                yearsAbsErr += err;
                yearsCount++;
                if (err <= 0.5) yearsWithinHalf++;
                yearsCell = r.years() + " / " + goldYears;
            }
            boolean eduOk = cv.get("education").asText().equalsIgnoreCase(Objects.toString(r.education(), ""));
            if (eduOk) eduCorrect++;
            rows.add("| %s | %s/%s | %d/%d | %s | %s | %s | %s |".formatted(id, cv.get("language").asText(), cv.get("layout").asText(),
                    hit.size(), gold.size(), String.join(", ", missed), String.join(", ", extra), yearsCell, eduOk ? "✓" : r.education()));
        }

        // 2. Độ ổn định: chạy lại vài CV, so skill + số năm với lần đầu
        int stable = 0;
        double jaccardSum = 0;
        int stabilityPairs = 0;
        List<JsonNode> cvList = new ArrayList<>();
        dataset.get("cvs").forEach(cvList::add);
        for (JsonNode cv : cvList.subList(0, STABILITY_CVS)) {
            CvResult first = results.get(cv.get("id").asText());
            boolean allSame = true;
            String text = readText("eval/" + cv.get("file").asText());
            for (int run = 1; run < STABILITY_RUNS; run++) {
                ResumeStructuredData again = extractResume(cv.get("id").asText() + "-run" + run, text);
                Set<String> skills = canonical(allSkills(again));
                jaccardSum += jaccard(first.skills(), skills);
                stabilityPairs++;
                allSame &= skills.equals(first.skills()) && Objects.equals(again.totalYearsExperience(), first.years());
            }
            if (allSame) stable++;
        }

        // 3. Thứ hạng: engine chấm 30 CV cho mỗi JD, so với mức phù hợp đáp án (Spearman)
        List<String> rankRows = new ArrayList<>();
        double spearmanSum = 0;
        for (JsonNode jdNode : dataset.get("jds")) {
            String jdText = readText("eval/" + jdNode.get("file").asText());
            JdStructuredData jdData = PARSE_JD
                    ? validator.validateAndSanitize(
                            cached(jdNode.get("id").asText(), JdStructuredData.class, () -> llmClient.extractJson(
                                    PromptTemplates.JD_EXTRACTION_SYSTEM_PROMPT, PromptTemplates.buildJdExtractionUserPrompt(jdText),
                                    JdStructuredData.class)),
                            jdNode.get("title").asText())
                    : new JdStructuredData(jdNode.get("title").asText(), strings(jdNode.get("required")),
                            strings(jdNode.get("preferred")), jdNode.get("minYears").asInt(), jdNode.get("education").asText(),
                            List.of(), null, null);
            JobDescription jd = JobDescription.builder()
                    .minYears(jdData.minYears() != null ? jdData.minYears() : 0)
                    .educationLevel(jdData.educationLevel())
                    .build();
            List<Skill> required = skillService.normalizeSkills(nullSafe(jdData.requiredSkills()));
            List<Skill> preferred = skillService.normalizeSkills(nullSafe(jdData.preferredSkills()));

            List<Double> engine = new ArrayList<>();
            List<Double> gold = new ArrayList<>();
            Map<String, Integer> scores = new LinkedHashMap<>();
            for (Map.Entry<String, ResumeStructuredData> e : parsed.entrySet()) {
                ResumeStructuredData data = e.getValue();
                Resume resume = Resume.builder().parsedJson(objectMapper.writeValueAsString(data))
                        .totalYearsExperience(data.totalYearsExperience()).build();
                ScoringInput input = scoringEngine.buildInput(resume, jd, null,
                        skillService.normalizeSkills(allSkills(data)), required, preferred);
                int score = scoringEngine.calculateScore(input).getScore();
                scores.put(e.getKey(), score);
                engine.add((double) score);
                gold.add(jdNode.get("relevance").get(e.getKey()).asDouble());
            }
            double rho = spearman(engine, gold);
            spearmanSum += rho;
            String top3 = scores.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed()).limit(3)
                    .map(en -> en.getKey() + "=" + en.getValue() + " (gold " + jdNode.get("relevance").get(en.getKey()).asInt() + ")")
                    .collect(Collectors.joining(", "));
            rankRows.add("| %s | %s | %.3f | %s |".formatted(jdNode.get("id").asText(), jdNode.get("title").asText(), rho, top3));
        }

        // 4. Báo cáo
        int n = results.size();
        int jdCount = dataset.get("jds").size();
        double precision = tp / Math.max(1, tp + fp);
        double recall = tp / Math.max(1, tp + fn);
        double f1 = precision + recall == 0 ? 0 : 2 * precision * recall / (precision + recall);
        String summary = """
                # Screenly AI evaluation (A1) — %s

                Dataset: %d synthetic CVs, %d JDs (`src/test/resources/eval`). Model: %s via Spring AI. Semantic component skipped (no embeddings). JD skills: %s.

                | Metric | Value |
                | --- | --- |
                | Skill precision | %.3f |
                | Skill recall | %.3f |
                | Skill F1 | %.3f |
                | Years MAE | %.2f (on %d/%d CVs with a value) |
                | Years within ±0.5 | %d/%d |
                | Education correct | %d/%d |
                | Stability (%d CVs × %d runs, identical skills + years; 0 = skipped) | %d/%d (mean skill Jaccard %.3f) |
                | Ranking Spearman (mean over JDs) | %.3f |
                """.formatted(LocalDateTime.now().withNano(0), n, jdCount, Objects.toString(readEnv("LLM_MODEL"), "default"), PARSE_JD ? "extracted by the LLM" : "taken from the gold dataset (isolates CV extraction + engine ranking)", precision, recall, f1,
                yearsAbsErr / Math.max(1, yearsCount), yearsCount, n, yearsWithinHalf, n, eduCorrect, n,
                STABILITY_CVS, STABILITY_RUNS, stable, STABILITY_CVS, jaccardSum / Math.max(1, stabilityPairs), spearmanSum / jdCount);
        String report = summary
                + "\n## Per CV\n\n| CV | lang/layout | skills hit | missed | extra | years (got / gold) | education |\n| --- | --- | --- | --- | --- | --- | --- |\n"
                + String.join("\n", rows)
                + "\n\n## Ranking per JD\n\n| JD | title | Spearman | engine top 3 |\n| --- | --- | --- | --- |\n"
                + String.join("\n", rankRows) + "\n";
        Path out = Path.of("target", "eval", "report.md");
        Files.createDirectories(out.getParent());
        Files.writeString(out, report, StandardCharsets.UTF_8);
        System.out.println(summary);
        System.out.println("Full report: " + out.toAbsolutePath());

        assertThat(results).hasSize(n);
    }

    // ---------------------------------------------------------------------------------------

    private ResumeStructuredData extractResume(String cacheKey, String text) {
        ResumeStructuredData raw = cached(cacheKey, ResumeStructuredData.class, () -> llmClient.extractJson(
                PromptTemplates.RESUME_EXTRACTION_SYSTEM_PROMPT, PromptTemplates.buildResumeExtractionUserPrompt(text),
                ResumeStructuredData.class));
        return validator.validateAndSanitize(raw);
    }

    /**
     * Kết quả AI của từng CV / JD lưu ở target/eval/cache/{key}.json: hết hạn mức Gemini giữa chừng thì chạy lại sẽ tiếp
     * từ chỗ dở. Muốn đo lại từ đầu (vd sau khi sửa prompt) thì xóa thư mục cache, hoặc chạy với -Deval.fresh=true.
     */
    private <T> T cached(String key, Class<T> type, Supplier<T> call) {
        Path file = Path.of("target", "eval", "cache", key + ".json");
        try {
            if (!Boolean.getBoolean("eval.fresh") && Files.exists(file)) {
                return objectMapper.readValue(file.toFile(), type);
            }
            Thread.sleep(DELAY_MS);
            T result = call.get();
            Files.createDirectories(file.getParent());
            objectMapper.writeValue(file.toFile(), result);
            System.out.println("[eval] AI done: " + key);
            return result;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read / write eval cache " + file, e);
        }
    }

    /** Tên chuẩn (chữ thường) qua đúng bộ chuẩn hóa của hệ thống. */
    private Set<String> canonical(Collection<String> names) {
        return skillService.normalizeSkills(names).stream()
                .map(s -> s.getCanonicalName().toLowerCase(Locale.ROOT))
                .collect(Collectors.toCollection(TreeSet::new));
    }

    private static List<String> allSkills(ResumeStructuredData data) {
        List<String> all = new ArrayList<>();
        SkillsDto s = data.skills();
        if (s != null) {
            for (List<String> group : List.of(nullSafe(s.languages()), nullSafe(s.frameworks()), nullSafe(s.databases()),
                    nullSafe(s.cloud()), nullSafe(s.tools()), nullSafe(s.other()))) {
                all.addAll(group);
            }
        }
        return all;
    }

    private static List<String> nullSafe(List<String> list) {
        return list != null ? list : List.of();
    }

    private static List<String> strings(JsonNode array) {
        List<String> list = new ArrayList<>();
        array.forEach(n -> list.add(n.asText()));
        return list;
    }

    static double jaccard(Set<String> a, Set<String> b) {
        if (a.isEmpty() && b.isEmpty()) return 1;
        Set<String> union = new HashSet<>(a);
        union.addAll(b);
        Set<String> inter = new HashSet<>(a);
        inter.retainAll(b);
        return (double) inter.size() / union.size();
    }

    /** Spearman = Pearson trên hạng (hạng trung bình cho giá trị bằng nhau). */
    static double spearman(List<Double> x, List<Double> y) {
        return pearson(ranks(x), ranks(y));
    }

    static double[] ranks(List<Double> v) {
        Integer[] idx = new Integer[v.size()];
        for (int i = 0; i < idx.length; i++) idx[i] = i;
        Arrays.sort(idx, Comparator.comparingDouble(v::get));
        double[] r = new double[v.size()];
        for (int i = 0; i < idx.length; ) {
            int j = i;
            while (j + 1 < idx.length && v.get(idx[j + 1]).equals(v.get(idx[i]))) j++;
            double avg = (i + j) / 2.0 + 1;
            for (int k = i; k <= j; k++) r[idx[k]] = avg;
            i = j + 1;
        }
        return r;
    }

    static double pearson(double[] a, double[] b) {
        double ma = Arrays.stream(a).average().orElse(0), mb = Arrays.stream(b).average().orElse(0);
        double num = 0, da = 0, db = 0;
        for (int i = 0; i < a.length; i++) {
            num += (a[i] - ma) * (b[i] - mb);
            da += (a[i] - ma) * (a[i] - ma);
            db += (b[i] - mb) * (b[i] - mb);
        }
        return da == 0 || db == 0 ? 0 : num / Math.sqrt(da * db);
    }

    private void seedSkillDictionary() throws Exception {
        if (skillRepository.count() > 0) return;
        try (Connection c = dataSource.getConnection(); Statement st = c.createStatement()) {
            // Bảng H2 do Hibernate tạo (create-drop) không có DEFAULT cho cột thời gian như migration MySQL
            for (String table : List.of("skills", "skill_aliases", "skill_relations")) {
                for (String column : List.of("created_at", "updated_at")) {
                    try {
                        st.execute("ALTER TABLE " + table + " ALTER COLUMN " + column + " SET DEFAULT CURRENT_TIMESTAMP");
                    } catch (SQLException ignored) {
                        // bảng / cột không có trong schema test
                    }
                }
            }
            ScriptUtils.executeSqlScript(c, new ClassPathResource("db/migration/V2__seed_skills_data.sql"));
            ScriptUtils.executeSqlScript(c, new ClassPathResource("db/migration/V18__more_skill_aliases.sql"));
        }
    }

    private JsonNode readJson(String classpath) throws IOException {
        try (InputStream in = new ClassPathResource(classpath).getInputStream()) {
            return objectMapper.readTree(in);
        }
    }

    private static String readText(String classpath) {
        try (InputStream in = new ClassPathResource(classpath).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read " + classpath, e);
        }
    }

    /** Giá trị trong môi trường, nếu không có thì đọc ../.env (file gốc repo); null nếu không có. */
    private static String readEnv(String name) {
        String v = System.getenv(name);
        if (v != null && !v.isBlank()) return v.trim();
        for (Path env : List.of(Path.of("..", ".env"), Path.of(".env"))) {
            if (!Files.exists(env)) continue;
            try {
                for (String line : Files.readAllLines(env)) {
                    if (line.startsWith(name + "=") && line.length() > name.length() + 1) {
                        return line.substring(name.length() + 1).trim().replaceAll("^\"|\"$", "");
                    }
                }
            } catch (IOException ignored) {
                // thử file tiếp theo
            }
        }
        return null;
    }

    /** GEMINI_API_KEY / LLM_API_KEY từ môi trường, nếu không có thì đọc ../.env (file gốc repo). */
    private static String readApiKey() {
        for (String name : List.of("GEMINI_API_KEY", "LLM_API_KEY")) {
            String v = System.getenv(name);
            if (v != null && !v.isBlank()) return v.trim();
        }
        for (Path env : List.of(Path.of("..", ".env"), Path.of(".env"))) {
            if (!Files.exists(env)) continue;
            try {
                for (String name : List.of("GEMINI_API_KEY", "LLM_API_KEY")) {
                    for (String line : Files.readAllLines(env)) {
                        if (line.startsWith(name + "=") && line.length() > name.length() + 1) {
                            return line.substring(name.length() + 1).trim().replaceAll("^\"|\"$", "");
                        }
                    }
                }
            } catch (IOException ignored) {
                // thử file tiếp theo
            }
        }
        throw new IllegalStateException("No GEMINI_API_KEY / LLM_API_KEY for the evaluation run");
    }
}
