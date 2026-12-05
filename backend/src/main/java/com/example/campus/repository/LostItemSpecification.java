package com.example.campus.repository;

import com.example.campus.entity.Category;
import com.example.campus.entity.ItemType;
import com.example.campus.entity.ItemStatus;
import com.example.campus.entity.LostItem;

import jakarta.persistence.criteria.Predicate;

import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class LostItemSpecification {

    private LostItemSpecification() {
    }

    public static Specification<LostItem> search(
            String keyword,
            ItemType type,
            Category category,
            String location,
            ItemStatus status,
            LocalDate from,
            LocalDate to) {

        return (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            // 1. 키워드 검색
            if (hasText(keyword)) {

                String pattern = containsPattern(keyword);

                predicates.add(
                        cb.or(
                                cb.like(
                                        cb.lower(root.<String>get("title")),
                                        pattern, '!'
                                ),
                                cb.like(
                                        cb.lower(root.<String>get("description")),
                                        pattern, '!'
                                )
                        )
                );
            }

            // 2. 신고 유형 검색
            if (type != null) {

                predicates.add(
                        cb.equal(root.get("type"), type)
                );
            }

            // 3. 카테고리 검색
            if (category != null) {

                predicates.add(
                        cb.equal(root.get("category"), category)
                );
            }

            // 4. 장소 검색
            if (hasText(location)) {

                predicates.add(
                        cb.like(
                                cb.lower(root.<String>get("location")),
                                containsPattern(location),
                                '!'
                        )
                );
            }

            // 5. 반환 상태 검색
            if (status != null) {

                predicates.add(
                        cb.equal(root.get("status"), status)
                );
            }

            // 6. 시작 날짜 검색
            if (from != null) {

                predicates.add(
                        cb.greaterThanOrEqualTo(
                                root.<LocalDateTime>get("createdAt"),
                                from.atStartOfDay()
                        )
                );
            }

            // 7. 종료 날짜 검색
            if (to != null) {

                predicates.add(
                        cb.lessThan(
                                root.<LocalDateTime>get("createdAt"),
                                to.plusDays(1).atStartOfDay()
                        )
                );
            }

            // 모든 검색 조건을 결합
            return cb.and(
                    predicates.toArray(new Predicate[0])
            );
        };
    }

    private static boolean hasText(String value) {

        return value != null && !value.isBlank();
    }

    // 부분 일치 검색 및 LIKE 특수문자 처리
    private static String containsPattern(String value) {

        String escaped = value.trim()
                .toLowerCase(Locale.ROOT)
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");

        return "%" + escaped + "%";
    }
}
