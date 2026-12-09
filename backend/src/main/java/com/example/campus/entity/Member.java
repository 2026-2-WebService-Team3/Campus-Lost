package com.example.campus.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "member")
public class Member {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String username;

    // BCrypt 해시만 저장
    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.USER;

    // Google 계정 고유 ID(sub). 아이디·비밀번호로 가입한 회원은 null
    @Column(unique = true)
    private String googleSub;

    public Member(String username, String encodedPassword) {
        this.username = username;
        this.password = encodedPassword;
    }

    // Google 로그인으로 처음 들어온 회원. 비밀번호는 쓰지 않는 임의 값의 해시
    public static Member fromGoogle(String username, String encodedRandomPassword, String googleSub) {
        Member member = new Member(username, encodedRandomPassword);
        member.googleSub = googleSub;
        return member;
    }
}
