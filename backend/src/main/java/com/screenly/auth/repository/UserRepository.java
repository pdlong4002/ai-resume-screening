package com.screenly.auth.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import com.screenly.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByGoogleSub(String googleSub);

    boolean existsByEmail(String email);

    /**
     * N14a: recruiter có quan hệ thật với ứng viên để được xem ảnh: ứng viên đã ứng tuyển vào JD của recruiter,
     * hoặc CV của ứng viên nằm trong phiên lọc hồ sơ của recruiter mà phiên đó KHÔNG bật ẩn danh (N11).
     */
    @Query(value = """
            SELECT CASE WHEN EXISTS (SELECT 1 FROM job_applications a
                                     JOIN job_descriptions j ON j.id = a.jd_id
                                     WHERE a.candidate_id = :candidateId AND j.owner_id = :recruiterId)
                          OR EXISTS (SELECT 1 FROM screening_items si
                                     JOIN screenings s ON s.id = si.screening_id
                                     JOIN resumes r ON r.id = si.resume_id
                                     WHERE r.owner_id = :candidateId AND s.recruiter_id = :recruiterId
                                       AND s.blind_mode = FALSE)
                        THEN 1 ELSE 0 END
            """, nativeQuery = true)
    int recruiterKnowsCandidate(@Param("recruiterId") Long recruiterId, @Param("candidateId") Long candidateId);
}
