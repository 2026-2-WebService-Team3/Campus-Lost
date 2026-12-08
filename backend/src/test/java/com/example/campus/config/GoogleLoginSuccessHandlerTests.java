package com.example.campus.config;

import com.example.campus.service.GoogleMemberService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class GoogleLoginSuccessHandlerTests {

    @Autowired
    GoogleMemberService googleMemberService;

    @Autowired
    UserDetailsService userDetailsService;

    @Autowired
    SecurityContextRepository securityContextRepository;

    @Test
    void Google_로그인_후_세션에는_회원_아이디로_저장된다() throws Exception {
        OidcIdToken idToken = new OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(60),
                Map.of("sub", "sub-9", "email", "newbie@gmail.com"));
        DefaultOidcUser google = new DefaultOidcUser(List.of(new OidcUserAuthority(idToken)), idToken);
        OAuth2AuthenticationToken token =
                new OAuth2AuthenticationToken(google, google.getAuthorities(), "google");

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        new GoogleLoginSuccessHandler(googleMemberService, userDetailsService, securityContextRepository)
                .onAuthenticationSuccess(request, response, token);

        SecurityContext saved = (SecurityContext) request.getSession()
                .getAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        assertEquals("newbie", saved.getAuthentication().getName());
        assertEquals("/", response.getRedirectedUrl());
    }
}
