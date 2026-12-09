package com.example.campus.config;

import com.example.campus.service.GoogleMemberService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.context.SecurityContextRepository;

import java.io.IOException;

/**
 * Google 로그인 성공 후 처리.
 * Google 계정을 Member와 연결하고, 아이디 로그인과 같은 형태(UserDetails)로 세션에 저장한다.
 * 그래서 authentication.getName()은 Google 로그인이어도 Member의 아이디를 돌려준다.
 */
class GoogleLoginSuccessHandler implements AuthenticationSuccessHandler {

    private final GoogleMemberService googleMemberService;
    private final UserDetailsService userDetailsService;
    private final SecurityContextRepository securityContextRepository;

    GoogleLoginSuccessHandler(GoogleMemberService googleMemberService,
                              UserDetailsService userDetailsService,
                              SecurityContextRepository securityContextRepository) {
        this.googleMemberService = googleMemberService;
        this.userDetailsService = userDetailsService;
        this.securityContextRepository = securityContextRepository;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        OidcUser google = (OidcUser) authentication.getPrincipal();

        String username = googleMemberService.findOrRegister(google.getSubject(), google.getEmail());
        UserDetails user = userDetailsService.loadUserByUsername(username);

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                user, null, user.getAuthorities()));
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);

        // 상대 경로: 로컬은 Vite, 배포는 Vercel 주소의 첫 화면으로 이동
        response.sendRedirect("/");
    }
}
