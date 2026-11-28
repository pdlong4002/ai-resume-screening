package com.screenly.demo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.dto.JdStructuredData;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillsDto;
import com.screenly.ai.service.StructuredDataValidator;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.jd.dto.request.InterviewFeedbackRequest;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.dto.request.ScheduleInterviewRequest;
import com.screenly.jd.dto.request.SendOfferRequest;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.InterviewMode;
import com.screenly.jd.enums.InterviewRecommendation;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.service.ApplicationPipelineService;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.jd.service.OfferService;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.matching.service.MatchExplanationServiceImpl;
import com.screenly.matching.service.MatchScoringInputLoader;
import com.screenly.matching.service.ScoringEngine;
import com.screenly.matching.service.SkillEvidenceResolver;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningStatus;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillService;
import com.screenly.storage.FileStorage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * N27 (G132–G133): nạp dữ liệu demo để xem / demo app mà KHÔNG gọi Gemini. Chỉ chạy với profile {@code demo}:
 * <pre>cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo</pre>
 * Đã có tài khoản demo thì bỏ qua (chạy lại không nhân đôi dữ liệu). Dữ liệu là bộ 30 CV + 10 JD tự tạo của A1
 * ({@code db/seed/demo}), CV đã được AI phân tích sẵn (kết quả lưu trong {@code parsed/}).
 * <p>
 * Là công cụ dev nên ghi thẳng repository của nhiều module (khác quy tắc F12); các bước pipeline đi qua service thật
 * (đăng nhập tạm bằng tài khoản recruiter demo) để có lịch sử bước, thông báo, offer đúng như dùng thật.
 * Không đánh index vector nên điểm so khớp demo không có phần semantic.
 */
@Slf4j
@Profile("demo")
@Component
@RequiredArgsConstructor
public class DemoDataSeeder implements ApplicationRunner {

    static final String RECRUITER_EMAIL = "demo.recruiter@screenly.dev";
    static final String CANDIDATE_EMAIL = "demo.candidate@screenly.dev";
    static final String PASSWORD = "Demo@123456";
    private static final String BASE = "db/seed/demo/";
    private static final String CANDIDATE_CV = "cv01";
    static final String DEMO_SCREENING = "Đợt lọc mẫu – Java Backend";
    private static final String JAVA_JOB_TITLE = "Senior Java Backend Engineer";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ResumeRepository resumeRepository;
    private final ResumeSkillRepository resumeSkillRepository;
    private final JobDescriptionRepository jdRepository;
    private final JdSkillRepository jdSkillRepository;
    private final MatchResultRepository matchResultRepository;
    private final SkillService skillService;
    private final StructuredDataValidator validator;
    private final FileStorage fileStorage;
    private final MatchScoringInputLoader scoringInputLoader;
    private final ScoringEngine scoringEngine;
    private final SkillEvidenceResolver evidenceResolver;
    private final MatchExplanationServiceImpl explanationService;
    private final ApplicationPipelineService pipelineService;
    private final OfferService offerService;
    private final JobDescriptionService jobDescriptionService;
    private final ObjectMapper objectMapper;
    private final ScreeningRepository screeningRepository;
    private final ScreeningItemRepository screeningItemRepository;
    private final JobApplicationRepository jobApplicationRepository;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        if (userRepository.existsByEmail(RECRUITER_EMAIL)) {
            log.info("[demo] Demo data already present, skipping the main seed");
        } else {
            seedAll();
        }
        // Phần thêm sau (N30/N31): chạy riêng nên DB đã nạp demo trước đó vẫn nhận được
        userRepository.findByEmail(RECRUITER_EMAIL).ifPresent(this::ensureDemoScreening);
    }

    private void seedAll() throws Exception {
        JsonNode dataset = readJson("dataset.json");
        User recruiter = saveUser(RECRUITER_EMAIL, "Demo Recruiter", Role.RECRUITER);
        recruiter.setCompany("Screenly Demo JSC");
        recruiter = userRepository.save(recruiter);
        User candidate = saveUser(CANDIDATE_EMAIL, "Nguyen Van An", Role.CANDIDATE);

        Map<String, Resume> resumes = new HashMap<>();
        for (JsonNode cv : dataset.get("cvs")) {
            String id = cv.get("id").asText();
            resumes.put(id, saveResume(id, CANDIDATE_CV.equals(id) ? candidate : recruiter));
        }
        Map<String, JobDescription> jobs = new HashMap<>();
        for (JsonNode jd : dataset.get("jds")) {
            jobs.put(jd.get("id").asText(), saveJob(jd, recruiter));
        }
        for (JobDescription jd : jobs.values()) {
            saveMatch(resumes.get(CANDIDATE_CV), jd);
        }
        try {
            seedPipeline(recruiter, candidate, resumes, jobs);
        } finally {
            SecurityContextHolder.clearContext();
        }
        log.info("[demo] Seeded {} CVs, {} jobs. Log in as {} or {} (password {})",
                resumes.size(), jobs.size(), RECRUITER_EMAIL, CANDIDATE_EMAIL, PASSWORD);
    }

    /**
     * Phiên lọc mẫu đã chấm xong cho tin Java (các CV của recruiter chưa có trong bảng), để thử Shortlist → bảng Tuyển
     * dụng và "Đưa N người điểm cao nhất vào bảng" mà không gọi Gemini. Đã có phiên cùng tên thì bỏ qua.
     */
    private void ensureDemoScreening(User recruiter) {
        if (screeningRepository.findByRecruiterIdOrderByCreatedAtDesc(recruiter.getId()).stream()
                .anyMatch(sc -> DEMO_SCREENING.equals(sc.getName()))) {
            return;
        }
        JobDescription javaJob = jdRepository.findAll().stream()
                .filter(jd -> recruiter.getId().equals(jd.getOwnerId()) && JAVA_JOB_TITLE.equals(jd.getTitle()))
                .findFirst().orElse(null);
        if (javaJob == null) {
            return;
        }
        Set<Long> onBoard = new HashSet<>();
        jobApplicationRepository.findByJdIdOrderByCreatedAtDesc(javaJob.getId()).forEach(a -> onBoard.add(a.getResumeId()));
        List<Resume> cvs = resumeRepository.findByOwnerIdOrderByCreatedAtDesc(recruiter.getId()).stream()
                .filter(r -> r.getStatus() == ResumeStatus.READY && !onBoard.contains(r.getId()))
                .toList();
        if (cvs.isEmpty()) {
            return;
        }
        Screening screening = screeningRepository.save(Screening.builder().recruiterId(recruiter.getId())
                .jdId(javaJob.getId()).name(DEMO_SCREENING).status(ScreeningStatus.COMPLETED).build());
        String version = scoringEngine.formulaVersion(ScoringEngine.customWeights(javaJob));
        for (Resume cv : cvs) {
            screeningItemRepository.save(ScreeningItem.builder().screeningId(screening.getId()).resumeId(cv.getId()).build());
            if (!matchResultRepository.existsByResumeIdAndJdIdAndFormulaVersion(cv.getId(), javaJob.getId(), version)) {
                try {
                    saveMatch(cv, javaJob);
                } catch (IOException e) {
                    log.warn("[demo] Could not store match for resume {}", cv.getId());
                }
            }
        }
        log.info("[demo] Added sample screening '{}' with {} CVs", DEMO_SCREENING, cvs.size());
    }

    private User saveUser(String email, String name, Role role) {
        return userRepository.save(User.builder().email(email).fullName(name).role(role)
                .passwordHash(passwordEncoder.encode(PASSWORD)).build());
    }

    private Resume saveResume(String id, User owner) throws IOException {
        byte[] text = new ClassPathResource(BASE + "cvs/" + id + ".txt").getContentAsByteArray();
        ResumeStructuredData parsed = validator.validateAndSanitize(readParsed(id));
        String name = parsed.fullName() != null ? parsed.fullName() : id;
        String filename = "CV " + name + ".txt";
        String storageKey = fileStorage.store(new TextFile(filename, text));
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(owner.getId())
                .originalFilename(filename)
                .storageKey(storageKey)
                .contentType("text/plain")
                .sizeBytes((long) text.length)
                .rawText(new String(text, StandardCharsets.UTF_8))
                .parsedJson(objectMapper.writeValueAsString(parsed))
                .totalYearsExperience(parsed.totalYearsExperience())
                .status(ResumeStatus.READY)
                // N28: CV của ứng viên demo công khai cho nhà tuyển dụng
                .openToRecruiters(owner.getRole() == Role.CANDIDATE)
                .build());
        Set<Long> skillIds = new LinkedHashSet<>();
        skillService.normalizeSkills(allSkills(parsed.skills())).forEach(s -> skillIds.add(s.getId()));
        skillIds.forEach(skillId -> resumeSkillRepository.save(
                ResumeSkill.builder().resumeId(resume.getId()).skillId(skillId).build()));
        return resume;
    }

    private JobDescription saveJob(JsonNode node, User owner) throws IOException {
        List<String> required = strings(node.get("required"));
        List<String> preferred = strings(node.get("preferred"));
        String title = node.get("title").asText();
        JdStructuredData parsed = new JdStructuredData(title, required, preferred, node.get("minYears").asInt(),
                node.get("education").asText(), List.of(), null, null);
        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(owner.getId())
                .title(title)
                .rawText(new String(new ClassPathResource(BASE + node.get("file").asText()).getContentAsByteArray(),
                        StandardCharsets.UTF_8))
                .parsedJson(objectMapper.writeValueAsString(parsed))
                .minYears(node.get("minYears").asInt())
                .educationLevel(node.get("education").asText())
                .build());
        Set<Long> seen = new LinkedHashSet<>();
        for (Skill s : skillService.normalizeSkills(required)) {
            if (seen.add(s.getId())) {
                jdSkillRepository.save(JdSkill.builder().jdId(jd.getId()).skillId(s.getId()).type(SkillRequirementType.REQUIRED).build());
            }
        }
        for (Skill s : skillService.normalizeSkills(preferred)) {
            if (seen.add(s.getId())) {
                jdSkillRepository.save(JdSkill.builder().jdId(jd.getId()).skillId(s.getId()).type(SkillRequirementType.PREFERRED).build());
            }
        }
        return jd;
    }

    /** Kết quả so khớp như MatchingServiceImpl nhưng không semantic, lời giải thích dạng mẫu (không gọi AI). */
    private void saveMatch(Resume resume, JobDescription jd) throws IOException {
        ScoringInput input = scoringInputLoader.load(resume, jd, null);
        ScoringResult result = scoringEngine.calculateScore(input);
        MatchBreakdownDto breakdown = MatchBreakdownDto.builder()
                .scoreBreakdown(result.getBreakdown())
                .matched(result.getMatched())
                .partial(result.getPartial())
                .missing(result.getMissing())
                .weightsUsed(result.getWeightsUsed())
                .evidence(evidenceResolver.resolve(input, result))
                .build();
        matchResultRepository.save(MatchResult.builder()
                .resumeId(resume.getId())
                .jdId(jd.getId())
                .score(result.getScore())
                .breakdown(objectMapper.writeValueAsString(breakdown))
                .explanation(objectMapper.writeValueAsString(explanationService.generateFallbackExplanation(result)))
                .formulaVersion(scoringEngine.formulaVersion(ScoringEngine.customWeights(jd)))
                .build());
    }

    /** Thẻ ở nhiều bước để bảng Tuyển dụng, báo cáo, lịch phỏng vấn, phiếu đánh giá, offer đều có dữ liệu. */
    private void seedPipeline(User recruiter, User candidate, Map<String, Resume> cv, Map<String, JobDescription> jobs) {
        Long javaJob = jobs.get("jd01").getId();
        // Ứng viên demo tự nộp đơn (recruiter chỉ được thêm CV của mình hoặc CV đã ứng tuyển vào tin của mình)
        login(candidate);
        JdApplyRequest apply = new JdApplyRequest();
        apply.setResumeId(cv.get(CANDIDATE_CV).getId());
        apply.setNote("Em rất mong được tham gia đội Backend.");
        Long candidateCard = jobDescriptionService.applyToJob(javaJob, apply).getId();

        login(recruiter);
        Instant soon = Instant.now().plus(3, ChronoUnit.DAYS).truncatedTo(ChronoUnit.HOURS);

        Map<String, Long> java = add(javaJob, cv, "cv02", "cv03", "cv24", "cv25");
        java.put(CANDIDATE_CV, candidateCard);
        pipelineService.moveStage(candidateCard, JobApplicationStatus.INTERVIEW, null);
        pipelineService.scheduleInterview(java.get("cv02"),
                new ScheduleInterviewRequest(soon, InterviewMode.ONLINE, "https://meet.example.com/demo-java", "Mang laptop để code trực tiếp."));
        pipelineService.saveInterviewFeedback(java.get("cv02"),
                new InterviewFeedbackRequest(4, 4, 3, 4, InterviewRecommendation.YES, "Vững Spring Boot, cần luyện trình bày."));
        offerService.send(java.get("cv01"), SendOfferRequest.builder()
                .startDate(LocalDate.now().plusDays(30)).salaryText("35–40 triệu").note("Chào mừng bạn tới đội Backend!")
                .expiresAt(Instant.now().plus(7, ChronoUnit.DAYS)).build());
        pipelineService.moveStage(java.get("cv03"), JobApplicationStatus.SHORTLISTED, null);
        pipelineService.moveStage(java.get("cv24"), JobApplicationStatus.REJECTED, RejectionReason.NOT_FIT);

        Long reactJob = jobs.get("jd02").getId();
        Map<String, Long> react = add(reactJob, cv, "cv04", "cv05", "cv06");
        pipelineService.moveStage(react.get("cv04"), JobApplicationStatus.HIRED, null);
        pipelineService.scheduleInterview(react.get("cv05"),
                new ScheduleInterviewRequest(soon.plus(1, ChronoUnit.DAYS), InterviewMode.ONSITE, "Tầng 5, 123 Lê Lợi, Q.1", null));

        Long dataJob = jobs.get("jd04").getId();
        Map<String, Long> data = add(dataJob, cv, "cv10", "cv11", "cv12");
        pipelineService.moveStage(data.get("cv10"), JobApplicationStatus.INTERVIEW, null);
        pipelineService.saveInterviewFeedback(data.get("cv10"),
                new InterviewFeedbackRequest(5, 4, 4, 5, InterviewRecommendation.STRONG_YES, "Rất mạnh Spark và Airflow."));
    }

    private static void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    /** Thêm CV vào bảng của tin (như "Thêm từ Kho"), trả id thẻ theo mã CV. */
    private Map<String, Long> add(Long jdId, Map<String, Resume> cv, String... ids) {
        List<Long> resumeIds = new ArrayList<>();
        for (String id : ids) {
            resumeIds.add(cv.get(id).getId());
        }
        List<AddToPipelineResult> results = pipelineService.addResumes(jdId, resumeIds, ApplicationSource.TALENT_POOL,
                JobApplicationStatus.REVIEWING);
        Map<Long, Long> cardByResume = new HashMap<>();
        results.forEach(r -> cardByResume.put(r.getResumeId(), r.getApplicationId()));
        Map<String, Long> byCv = new HashMap<>();
        for (String id : ids) {
            byCv.put(id, cardByResume.get(cv.get(id).getId()));
        }
        return byCv;
    }

    private ResumeStructuredData readParsed(String id) throws IOException {
        try (InputStream in = new ClassPathResource(BASE + "parsed/" + id + ".json").getInputStream()) {
            return objectMapper.readValue(in, ResumeStructuredData.class);
        }
    }

    private JsonNode readJson(String name) throws IOException {
        try (InputStream in = new ClassPathResource(BASE + name).getInputStream()) {
            return objectMapper.readTree(in);
        }
    }

    private static List<String> strings(JsonNode array) {
        List<String> list = new ArrayList<>();
        array.forEach(n -> list.add(n.asText()));
        return list;
    }

    private static List<String> allSkills(SkillsDto s) {
        List<String> all = new ArrayList<>();
        if (s != null) {
            for (List<String> group : Arrays.asList(s.languages(), s.frameworks(), s.databases(), s.cloud(), s.tools(), s.other())) {
                if (group != null) all.addAll(group);
            }
        }
        return all;
    }

    /** MultipartFile tối giản để lưu file CV demo qua FileStorage như upload thật. */
    private record TextFile(String filename, byte[] bytes) implements MultipartFile {
        @Override public String getName() { return "file"; }
        @Override public String getOriginalFilename() { return filename; }
        @Override public String getContentType() { return "text/plain"; }
        @Override public boolean isEmpty() { return bytes.length == 0; }
        @Override public long getSize() { return bytes.length; }
        @Override public byte[] getBytes() { return bytes; }
        @Override public InputStream getInputStream() { return new ByteArrayInputStream(bytes); }
        @Override public void transferTo(File dest) throws IOException { Files.write(dest.toPath(), bytes); }
    }
}
