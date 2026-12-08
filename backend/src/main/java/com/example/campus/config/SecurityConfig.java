package com.example.campus.config;

import com.example.campus.exception.ApiError;
import com.example.campus.service.GoogleMemberService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.util.List;

@Configuration
public class SecurityConfig {

    private final ObjectMapper objectMapper;

    // Google OAuth 클라이언트. 비어 있으면 Google 로그인을 켜지 않음
    @Value("${app.google.client-id:}")
    private String googleClientId;

    @Value("${app.google.client-secret:}")
    private String googleClientSecret;

    @Value("${app.google.redirect-uri:}")
    private String googleRedirectUri;

    public SecurityConfig(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        return CookieCsrfTokenRepository.withHttpOnlyFalse();
    }

    @Bean
    SessionAuthenticationStrategy sessionAuthenticationStrategy() {
        CsrfAuthenticationStrategy csrfStrategy = new CsrfAuthenticationStrategy(csrfTokenRepository());
        csrfStrategy.setRequestHandler(csrfTokenRequestHandler());
        return new CompositeSessionAuthenticationStrategy(
                List.of(new ChangeSessionIdAuthenticationStrategy(), csrfStrategy));
    }

    private CsrfTokenRequestAttributeHandler csrfTokenRequestHandler() {
        CsrfTokenRequestAttributeHandler handler = new CsrfTokenRequestAttributeHandler();
        handler.setCsrfRequestAttributeName(null); // 모든 요청에서 토큰 쿠키 발급
        return handler;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http,
                                            GoogleMemberService googleMemberService,
                                            UserDetailsService userDetailsService) throws Exception {

        http.cors(Customizer.withDefaults()) // WebConfig의 CORS 설정 사용
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/error").permitAll()
                        .requestMatchers("/api/auth/register", "/api/auth/login",
                                "/api/auth/logout", "/api/auth/csrf", "/api/auth/providers").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/items/my").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/items/**", "/api/attachments/**").permitAll()
                        .anyRequest().authenticated()
                )
                // 로그인·로그아웃은 AuthController에서 처리
                .logout(logout -> logout.disable())
                .securityContext(context -> context
                        .securityContextRepository(securityContextRepository()))
                // CSRF 유지: XSRF-TOKEN 쿠키 값을 X-XSRF-TOKEN 헤더로 전달
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository())
                        .csrfTokenRequestHandler(csrfTokenRequestHandler()))
                // 화면 이동 대신 JSON으로 401·403 응답
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint((request, response, exception) ->
                                writeError(response, HttpStatus.UNAUTHORIZED,
                                        "UNAUTHORIZED", "로그인이 필요합니다."))
                        .accessDeniedHandler((request, response, exception) ->
                                writeError(response, HttpStatus.FORBIDDEN,
                                        "FORBIDDEN", "요청 권한이 없습니다."))
                );

        if (StringUtils.hasText(googleClientId)) {
            // /api 아래에 두어야 Vite proxy·Vercel rewrite를 거쳐 같은 도메인 쿠키로 처리됨
            http.oauth2Login(oauth -> oauth
                    .clientRegistrationRepository(
                            new InMemoryClientRegistrationRepository(googleRegistration()))
                    .loginPage("/login") // 기본 로그인 화면 생성 방지 (화면은 Frontend)
                    .authorizationEndpoint(endpoint -> endpoint.baseUri("/api/oauth2/authorization"))
                    .redirectionEndpoint(endpoint -> endpoint.baseUri("/api/login/oauth2/code/*"))
                    .successHandler(new GoogleLoginSuccessHandler(
                            googleMemberService, userDetailsService, securityContextRepository()))
                    .failureHandler(new SimpleUrlAuthenticationFailureHandler("/login?error=google")));
        }
        return http.build();
    }

    private ClientRegistration googleRegistration() {
        // 기본 scope: openid, profile, email
        return CommonOAuth2Provider.GOOGLE.getBuilder("google")
                .clientId(googleClientId)
                .clientSecret(googleClientSecret)
                .redirectUri(StringUtils.hasText(googleRedirectUri)
                        ? googleRedirectUri
                        : "{baseUrl}/api/login/oauth2/code/{registrationId}")
                .build();
    }

    private void writeError(HttpServletResponse response, HttpStatus status,
                            String code, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getWriter(), new ApiError(code, message));
    }
}
