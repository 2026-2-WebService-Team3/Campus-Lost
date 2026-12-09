package com.example.campus;

import com.example.campus.entity.Member;
import com.example.campus.repository.MemberRepository;
import com.example.campus.service.GoogleMemberService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// 실제 Google 호출 없이 설정·회원 연결만 확인
@SpringBootTest(properties = {
        "app.google.client-id=test-client-id",
        "app.google.client-secret=test-client-secret"
})
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Transactional
class GoogleLoginTests {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    GoogleMemberService googleMemberService;

    @Autowired
    MemberRepository memberRepository;

    @Test
    void 설정돼_있으면_providers가_google_true() throws Exception {
        mockMvc.perform(get("/api/auth/providers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.google").value(true));
    }

    @Test
    void 로그인_시작_주소는_Google_인증_화면으로_보낸다() throws Exception {
        mockMvc.perform(get("/api/oauth2/authorization/google"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", allOf(
                        startsWith("https://accounts.google.com/o/oauth2/v2/auth"),
                        containsString("client_id=test-client-id"),
                        containsString("redirect_uri=http://localhost/api/login/oauth2/code/google"))));
    }

    @Test
    void 처음_로그인하면_가입되고_다시_로그인하면_같은_회원이다() {
        String first = googleMemberService.findOrRegister("sub-1", "Kim.Student@handong.ac.kr");
        String again = googleMemberService.findOrRegister("sub-1", "Kim.Student@handong.ac.kr");

        assertEquals("kim.student", first);
        assertEquals(first, again);
        assertTrue(memberRepository.findByGoogleSub("sub-1").isPresent());
    }

    @Test
    void 아이디가_겹치면_숫자를_붙인다() {
        memberRepository.save(new Member("tester", "hash"));

        assertEquals("tester1", googleMemberService.findOrRegister("sub-2", "tester@gmail.com"));
    }
}
