package com.screenly.auth.service;

import com.screenly.auth.entity.User;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * F12a: cửa đọc thông tin người dùng cho các module khác (jd, screening, resume, audit) thay vì dùng thẳng
 * {@code UserRepository} của module auth. Chỉ đọc.
 */
public interface UserLookupService {

    Optional<User> findById(Long id);

    /** N19: email viết thường. */
    Optional<User> findByEmail(String email);

    List<User> findAllById(Collection<Long> ids);
}
