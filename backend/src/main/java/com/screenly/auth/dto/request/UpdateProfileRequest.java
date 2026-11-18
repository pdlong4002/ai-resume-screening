package com.screenly.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateProfileRequest {

    @NotBlank(message = "Full name cannot be blank")
    @Size(max = 255, message = "Full name must be at most 255 characters")
    private String fullName;

    @Size(max = 50, message = "Phone number must be at most 50 characters")
    private String phoneNumber;

    @Size(max = 255, message = "Title must be at most 255 characters")
    private String title;

    @Size(max = 255, message = "Company must be at most 255 characters")
    private String company;

    @Size(max = 1000, message = "Bio must be at most 1000 characters")
    private String bio;

    /** N14a: null = giữ nguyên. */
    private Boolean avatarVisibleToRecruiters;
}

