package com.example.campus.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(

        @NotBlank(message = "아이디를 입력해주세요.")
        @Size(min = 3, max = 30, message = "아이디는 3~30자로 입력해주세요.")
        String username,

        @NotBlank(message = "비밀번호를 입력해주세요.")
        @Size(min = 6, max = 72, message = "비밀번호는 6~72자로 입력해주세요.")
        String password
) {
}
