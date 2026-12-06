package com.example.campus.service;

import com.example.campus.dto.MemberResponse;
import com.example.campus.dto.RegisterRequest;
import com.example.campus.entity.Member;
import com.example.campus.exception.DuplicateUsernameException;
import com.example.campus.repository.MemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class MemberService {

    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;

    // 가입 시 역할은 항상 USER
    @Transactional
    public MemberResponse register(RegisterRequest request) {

        if (memberRepository.existsByUsername(request.username())) {
            throw new DuplicateUsernameException(request.username());
        }

        Member member = memberRepository.save(new Member(
                request.username(),
                passwordEncoder.encode(request.password())));

        return new MemberResponse(member.getUsername());
    }
}
