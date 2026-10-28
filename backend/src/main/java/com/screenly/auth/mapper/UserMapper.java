package com.screenly.auth.mapper;

import com.screenly.auth.dto.request.RegisterRequest;
import com.screenly.auth.dto.response.UserResponse;
import com.screenly.auth.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface UserMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "passwordHash", ignore = true)
    @Mapping(target = "refreshTokens", ignore = true)
    @Mapping(target = "phoneNumber", ignore = true)
    @Mapping(target = "title", ignore = true)
    @Mapping(target = "company", ignore = true)
    @Mapping(target = "bio", ignore = true)
    User toUser(RegisterRequest request);

    UserResponse toUserResponse(User user);
}
