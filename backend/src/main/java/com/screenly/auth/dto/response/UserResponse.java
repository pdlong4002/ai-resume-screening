package com.screenly.auth.dto.response;

import com.screenly.auth.enums.Role;
import lombok.*;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {

    private Long id;
    private String email;
    private String fullName;
    private Role role;
    private String phoneNumber;
    private String title;
    private String company;
    private String bio;
    private Instant createdAt;
}
