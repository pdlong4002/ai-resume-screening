package com.screenly.auth.service;

import com.screenly.auth.dto.response.UserResponse;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.mapper.UserMapper;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUserImpl;
import com.screenly.storage.AvatarImage;
import com.screenly.storage.AvatarStorage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class AvatarServiceImpl implements AvatarService {

    private final UserRepository userRepository;
    private final AvatarStorage avatarStorage;
    private final UserMapper userMapper;
    private final FindAuthenticatedUserImpl securityUtils;

    @Override
    @Transactional
    public UserResponse upload(MultipartFile file) {
        AvatarImage image = AvatarImage.from(file);
        User user = securityUtils.getAuthenticatedUser();
        String oldKey = user.getAvatarKey();

        user.setAvatarKey(avatarStorage.store(image));
        User saved = userRepository.save(user);
        avatarStorage.delete(oldKey);
        log.info("Avatar updated for user id={}", saved.getId());
        return userMapper.toUserResponse(saved);
    }

    @Override
    @Transactional
    public UserResponse remove() {
        User user = securityUtils.getAuthenticatedUser();
        String oldKey = user.getAvatarKey();
        user.setAvatarKey(null);
        User saved = userRepository.save(user);
        avatarStorage.delete(oldKey);
        return userMapper.toUserResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AvatarFile load(Long userId) {
        User viewer = securityUtils.getAuthenticatedUser();
        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        if (!canView(viewer, owner)) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        if (!StringUtils.hasText(owner.getAvatarKey())) {
            throw new AppException(ErrorCode.USER_NOT_FOUND, "Avatar not found");
        }
        return new AvatarFile(avatarStorage.load(owner.getAvatarKey()), AvatarImage.contentTypeOf(owner.getAvatarKey()));
    }

    boolean canView(User viewer, User owner) {
        if (Objects.equals(viewer.getId(), owner.getId()) || viewer.getRole() == Role.ADMIN) {
            return true;
        }
        return viewer.getRole() == Role.RECRUITER
                && owner.getRole() == Role.CANDIDATE
                && Boolean.TRUE.equals(owner.getAvatarVisibleToRecruiters())
                && userRepository.recruiterKnowsCandidate(viewer.getId(), owner.getId()) == 1;
    }
}
