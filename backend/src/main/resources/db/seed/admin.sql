-- Seed tài khoản Admin cho Screenly
-- Mật khẩu mặc định: 123456 (được băm bằng BCrypt)
INSERT INTO users (email, password_hash, full_name, role, created_at, updated_at)
VALUES (
    'longphamk2@gmail.com',
    '$2a$10$vAwxRvNo2zNLeKLscNzlquVPNXnK29EtlUpkRGCkYO74SimCDHmEi',
    'Admin',
    'ADMIN',
    NOW(),
    NOW()
) ON DUPLICATE KEY UPDATE
    password_hash = VALUES(password_hash),
    role = VALUES(role),
    updated_at = NOW();
