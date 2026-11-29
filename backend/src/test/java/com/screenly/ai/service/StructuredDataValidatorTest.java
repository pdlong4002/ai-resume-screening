package com.screenly.ai.service;

import com.screenly.ai.dto.JdStructuredData;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillsDto;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

public class StructuredDataValidatorTest {

    private StructuredDataValidator validator;

    @BeforeEach
    void setUp() {
        validator = new StructuredDataValidator();
    }

    @Test
    void validateResumeData_ValidData_SanitizedSuccessfully() {
        ResumeStructuredData data = new ResumeStructuredData(
                "  John Doe  ",
                "  JOHN.DOE@EXAMPLE.COM  ",
                Collections.emptyList(),
                Collections.emptyList(),
                Collections.emptyList(),
                new SkillsDto(List.of("  Java  ", ""), List.of("Spring Boot"), Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList()),
                Collections.emptyList(),
                3.5,
                "bachelor"
        );

        ResumeStructuredData sanitized = validator.validateAndSanitize(data);

        assertNotNull(sanitized);
        assertEquals("John Doe", sanitized.fullName());
        assertEquals("john.doe@example.com", sanitized.email());
        assertEquals(3.5, sanitized.totalYearsExperience());
        assertEquals("BACHELOR", sanitized.highestEducationLevel());
        assertEquals(1, sanitized.skills().languages().size());
        assertEquals("Java", sanitized.skills().languages().get(0));
    }

    @Test
    void validateResumeData_NullData_ThrowsAiProcessingError() {
        AppException ex = assertThrows(AppException.class, () -> validator.validateAndSanitize((ResumeStructuredData) null));
        assertEquals(ErrorCode.AI_PROCESSING_ERROR, ex.getErrorCode());
    }

    @Test
    void validateResumeData_EmptyData_ThrowsAiProcessingError() {
        ResumeStructuredData emptyData = new ResumeStructuredData(
                null, null, Collections.emptyList(), Collections.emptyList(), Collections.emptyList(),
                new SkillsDto(Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList()),
                Collections.emptyList(), 0.0, null
        );

        AppException ex = assertThrows(AppException.class, () -> validator.validateAndSanitize(emptyData));
        assertEquals(ErrorCode.AI_PROCESSING_ERROR, ex.getErrorCode());
    }

    @Test
    void validateJdData_ValidData_SanitizedSuccessfully() {
        JdStructuredData data = new JdStructuredData(
                "  Backend Engineer  ",
                List.of(" Java ", " "),
                List.of(" Docker "),
                -1,
                "master",
                List.of(" Build scalable APIs "),
                " Hanoi ",
                "remote"
        );

        JdStructuredData sanitized = validator.validateAndSanitize(data);

        assertNotNull(sanitized);
        assertEquals("Backend Engineer", sanitized.title());
        assertEquals(1, sanitized.requiredSkills().size());
        assertEquals("Java", sanitized.requiredSkills().get(0));
        assertEquals(1, sanitized.preferredSkills().size());
        assertEquals("Docker", sanitized.preferredSkills().get(0));
        assertEquals(0, sanitized.minYears()); // negative clamped to 0
        assertEquals("MASTER", sanitized.educationLevel());
        assertEquals("REMOTE", sanitized.workMode());
        assertEquals("Hanoi", sanitized.location());
    }

    @Test
    void validateJdData_BlankTitle_FallsBackToDefaultTitle() {
        JdStructuredData data = new JdStructuredData(
                "   ",
                List.of("Java"),
                Collections.emptyList(),
                2,
                "BACHELOR",
                Collections.emptyList(),
                null,
                null
        );

        JdStructuredData sanitized = validator.validateAndSanitize(data);
        assertEquals("Job Position", sanitized.title());
    }

    @Test
    void validateResumeData_TotalYearsExperienceRoundedToOneDecimal() {
        ResumeStructuredData data = new ResumeStructuredData(
                "John Doe",
                "john@example.com",
                Collections.emptyList(),
                Collections.emptyList(),
                Collections.emptyList(),
                new SkillsDto(List.of("Java"), Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList()),
                Collections.emptyList(),
                0.3333333333333333,
                "bachelor"
        );

        ResumeStructuredData sanitized = validator.validateAndSanitize(data);
        assertEquals(0.3, sanitized.totalYearsExperience());
    }

    /** A1: học vấn tiếng Việt được nhận; "High school diploma" là THPT chứ không phải cao đẳng. */
    @Test
    void normalizesVietnameseEducationLevels() {
        Map<String, String> cases = new LinkedHashMap<>();
        cases.put("Cử nhân", "BACHELOR");
        cases.put("Kỹ sư phần mềm", "BACHELOR");
        cases.put("Đại học", "BACHELOR");
        cases.put("Thạc sĩ", "MASTER");
        cases.put("Tiến sĩ", "PHD");
        cases.put("Cao đẳng", "COLLEGE");
        cases.put("Tốt nghiệp THPT", "HIGH_SCHOOL");
        cases.put("High school diploma", "HIGH_SCHOOL");
        cases.put("Associate degree", "COLLEGE");
        cases.forEach((raw, expected) -> {
            ResumeStructuredData data = new ResumeStructuredData("A", "a@example.com", List.of(), List.of(), List.of(),
                    null, List.of(), 1.0, raw);
            assertEquals(expected, validator.validateAndSanitize(data).highestEducationLevel(), raw);
        });
    }

    @Test
    void placeholderLocationsBecomeNull() {
        assertNull(StructuredDataValidator.placeholderToNull("null"));
        assertNull(StructuredDataValidator.placeholderToNull(" N/A "));
        assertNull(StructuredDataValidator.placeholderToNull(""));
        assertEquals("Hà Nội", StructuredDataValidator.placeholderToNull(" Hà Nội "));
    }
}
