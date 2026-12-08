package com.example.campus.service;

import com.example.campus.entity.Member;
import com.example.campus.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class GoogleMemberService {

    private static final int MAX_USERNAME = 30;

    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;

    // Google sub로 회원을 찾고, 없으면 새로 가입시킨 뒤 아이디를 돌려줌
    @Transactional
    public String findOrRegister(String googleSub, String email) {
        return memberRepository.findByGoogleSub(googleSub)
                .orElseGet(() -> memberRepository.save(Member.fromGoogle(
                        availableUsername(email),
                        passwordEncoder.encode(UUID.randomUUID().toString()),
                        googleSub)))
                .getUsername();
    }

    // 이메일 앞부분으로 아이디를 만들고, 이미 있으면 숫자를 붙임
    private String availableUsername(String email) {
        String base = email == null ? "" : email.split("@")[0]
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._-]", "");
        if (base.length() < 3) {
            base = "google";
        }
        base = base.substring(0, Math.min(base.length(), MAX_USERNAME - 4));

        String candidate = base;
        for (int i = 1; memberRepository.existsByUsername(candidate); i++) {
            candidate = base + i;
        }
        return candidate;
    }
}
