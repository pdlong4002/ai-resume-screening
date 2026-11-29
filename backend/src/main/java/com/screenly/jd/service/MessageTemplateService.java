package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.dto.MessageTemplateDto;
import com.screenly.jd.entity.MessageTemplate;
import com.screenly.jd.repository.MessageTemplateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

/** N38: mẫu tin nhắn riêng của từng recruiter (chỉ chủ mẫu xem / sửa / xóa). */
@Service
@RequiredArgsConstructor
public class MessageTemplateService {

    static final int MAX_PER_OWNER = 50;

    private final MessageTemplateRepository repository;
    private final FindAuthenticatedUser securityUtils;

    @Transactional(readOnly = true)
    public List<MessageTemplateDto> list() {
        return repository.findByOwnerIdOrderByKindAscNameAsc(securityUtils.getAuthenticatedUser().getId())
                .stream().map(MessageTemplateService::toDto).toList();
    }

    @Transactional
    public MessageTemplateDto create(MessageTemplateDto request) {
        User owner = securityUtils.getAuthenticatedUser();
        if (repository.countByOwnerId(owner.getId()) >= MAX_PER_OWNER) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Tối đa " + MAX_PER_OWNER + " mẫu tin nhắn.");
        }
        MessageTemplate saved = repository.save(MessageTemplate.builder()
                .ownerId(owner.getId()).kind(request.kind()).name(request.name().trim()).body(request.body().trim()).build());
        return toDto(saved);
    }

    @Transactional
    public MessageTemplateDto update(Long id, MessageTemplateDto request) {
        MessageTemplate template = findOwned(id);
        template.setKind(request.kind());
        template.setName(request.name().trim());
        template.setBody(request.body().trim());
        return toDto(repository.save(template));
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findOwned(id));
    }

    private MessageTemplate findOwned(Long id) {
        MessageTemplate template = repository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_INPUT, "Không tìm thấy mẫu tin nhắn."));
        // Mẫu của người khác: báo như không tồn tại để không lộ id
        if (!Objects.equals(template.getOwnerId(), securityUtils.getAuthenticatedUser().getId())) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Không tìm thấy mẫu tin nhắn.");
        }
        return template;
    }

    private static MessageTemplateDto toDto(MessageTemplate t) {
        return new MessageTemplateDto(t.getId(), t.getKind(), t.getName(), t.getBody());
    }
}
