package com.screenly.auth.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserLookupServiceImpl implements UserLookupService {

    private final UserRepository userRepository;

    @Override
    public Optional<User> findById(Long id) {
        return id == null ? Optional.empty() : userRepository.findById(id);
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return email == null ? Optional.empty() : userRepository.findByEmail(email.trim().toLowerCase());
    }

    @Override
    public List<User> findAllById(Collection<Long> ids) {
        return ids == null || ids.isEmpty() ? List.of() : userRepository.findAllById(ids);
    }
}
