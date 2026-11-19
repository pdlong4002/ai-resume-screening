package com.screenly.jd.repository;

import com.screenly.jd.entity.Offer;
import com.screenly.jd.enums.OfferStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface OfferRepository extends JpaRepository<Offer, Long> {

    List<Offer> findByApplicationIdAndStatus(Long applicationId, OfferStatus status);

    /** Mọi offer của các hồ sơ, mới nhất trước (để lấy offer gần nhất của mỗi hồ sơ). */
    List<Offer> findByApplicationIdInOrderByCreatedAtDescIdDesc(Collection<Long> applicationIds);
}
