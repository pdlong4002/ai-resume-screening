package com.screenly.skill.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.common.dto.PageResponse;
import com.screenly.skill.dto.request.SkillAliasRequest;
import com.screenly.skill.dto.request.SkillLinkRequest;
import com.screenly.skill.dto.request.SkillUpsertRequest;
import com.screenly.skill.dto.response.AdminSkillResponse;
import com.screenly.skill.service.SkillAdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Quản lý từ điển skill (N6a, N6b; G41–G42). {@code /api/admin/**} chỉ ADMIN (SecurityConfig). */
@RestController
@RequestMapping("/api/admin/skills")
@RequiredArgsConstructor
@Tag(name = "Admin: Skills", description = "Skill dictionary, aliases, relations and the unmapped review queue")
public class AdminSkillController {

    private final SkillAdminService skillAdminService;

    @GetMapping
    @Operation(summary = "Search skills (unmapped=true: review queue of auto-created skills)")
    public ResponseEntity<ApiResponse<PageResponse<AdminSkillResponse>>> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "false") boolean unmapped,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.search(q, category, unmapped, page, size)));
    }

    @PostMapping
    @Operation(summary = "Create a skill")
    public ResponseEntity<ApiResponse<AdminSkillResponse>> create(@Valid @RequestBody SkillUpsertRequest request) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.create(request)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Rename a skill or change its category (approve an unmapped skill by giving it a category)")
    public ResponseEntity<ApiResponse<AdminSkillResponse>> update(@PathVariable Long id, @Valid @RequestBody SkillUpsertRequest request) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an unused skill")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        skillAdminService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Skill deleted", null));
    }

    @PostMapping("/{id}/aliases")
    @Operation(summary = "Add an alias")
    public ResponseEntity<ApiResponse<AdminSkillResponse>> addAlias(@PathVariable Long id, @Valid @RequestBody SkillAliasRequest request) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.addAlias(id, request.getAlias())));
    }

    @DeleteMapping("/{id}/aliases/{aliasId}")
    @Operation(summary = "Remove an alias")
    public ResponseEntity<ApiResponse<AdminSkillResponse>> removeAlias(@PathVariable Long id, @PathVariable Long aliasId) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.removeAlias(id, aliasId)));
    }

    @PostMapping("/{id}/relations")
    @Operation(summary = "Mark two skills as related (partial match, both directions)")
    public ResponseEntity<ApiResponse<AdminSkillResponse>> addRelation(@PathVariable Long id, @Valid @RequestBody SkillLinkRequest request) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.addRelation(id, request.getSkillId())));
    }

    @DeleteMapping("/{id}/relations/{relatedId}")
    @Operation(summary = "Remove a relation (both directions)")
    public ResponseEntity<ApiResponse<AdminSkillResponse>> removeRelation(@PathVariable Long id, @PathVariable Long relatedId) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.removeRelation(id, relatedId)));
    }

    @PostMapping("/{id}/merge")
    @Operation(summary = "Merge this skill into another one (CVs/JDs, aliases move; the old name becomes an alias)")
    public ResponseEntity<ApiResponse<AdminSkillResponse>> merge(@PathVariable Long id, @Valid @RequestBody SkillLinkRequest request) {
        return ResponseEntity.ok(ApiResponse.success(skillAdminService.merge(id, request.getSkillId())));
    }
}
