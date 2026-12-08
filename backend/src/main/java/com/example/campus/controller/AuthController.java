package com.example.campus.controller;

import com.example.campus.dto.LoginRequest;
import com.example.campus.dto.MemberResponse;
import com.example.campus.dto.RegisterRequest;
import com.example.campus.service.MemberService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfLogoutHandler;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final MemberService memberService;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final CsrfTokenRepository csrfTokenRepository;

    @Value("${app.google.client-id:}")
    private String googleClientId;

    @Operation(summary = "회원가입", description = "이미 사용 중인 아이디는 409를 반환합니다.")
    @PostMapping("/register")
    public ResponseEntity<MemberResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(memberService.register(request));
    }

    @Operation(summary = "로그인", description = "성공하면 세션 쿠키를 발급합니다. 실패하면 401을 반환합니다.")
    @PostMapping("/login")
    public ResponseEntity<MemberResponse> login(@Valid @RequestBody LoginRequest body,
                                                HttpServletRequest request,
                                                HttpServletResponse response) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(body.username(), body.password()));

        // 세션 ID와 CSRF 토큰 교체 (세션 고정 공격 방지)
        sessionAuthenticationStrategy.onAuthentication(authentication, request, response);

        // 인증 정보를 세션에 저장
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);

        return ResponseEntity.ok(new MemberResponse(authentication.getName()));
    }

    @Operation(summary = "로그아웃", description = "세션을 종료합니다.")
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(Authentication authentication,
                                       HttpServletRequest request,
                                       HttpServletResponse response) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
        new CsrfLogoutHandler(csrfTokenRepository).logout(request, response, authentication);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "내 정보", description = "로그인하지 않으면 401을 반환합니다.")
    @GetMapping("/me")
    public ResponseEntity<MemberResponse> me(Authentication authentication) {
        return ResponseEntity.ok(new MemberResponse(authentication.getName()));
    }

    @Operation(summary = "로그인 방식", description = "Google 로그인이 설정돼 있으면 google: true")
    @GetMapping("/providers")
    public Map<String, Boolean> providers() {
        return Map.of("google", StringUtils.hasText(googleClientId));
    }

    @Operation(summary = "CSRF 토큰 발급", description = "GET이 아닌 요청은 이 토큰을 헤더에 담아야 합니다.")
    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken token) {
        return token;
    }
}
