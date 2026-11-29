package com.screenly.auth.entity;

import com.screenly.auth.enums.Role;
import com.screenly.common.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "email", nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    /** N7c: "sub" của tài khoản Google đã liên kết; null = chưa liên kết. */
    @Column(name = "google_sub", unique = true, length = 255)
    private String googleSub;

    @Column(name = "full_name", nullable = false, length = 255)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 50)
    private Role role;

    @Column(name = "phone_number", length = 50)
    private String phoneNumber;

    @Column(name = "title", length = 255)
    private String title;

    @Column(name = "company", length = 255)
    private String company;

    @Column(name = "bio", columnDefinition = "TEXT")
    private String bio;

    /** N14a: tên file ảnh đại diện trong {@code AvatarStorage}, null = chưa có ảnh. */
    @Column(name = "avatar_key", length = 100)
    private String avatarKey;

    /** N14a: ứng viên cho nhà tuyển dụng xem ảnh (mặc định không). */
    @Column(name = "avatar_visible_to_recruiters", nullable = false)
    @Builder.Default
    private Boolean avatarVisibleToRecruiters = false;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<RefreshToken> refreshTokens = new ArrayList<>();

    // ================= UserDetails Implementation =================

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
