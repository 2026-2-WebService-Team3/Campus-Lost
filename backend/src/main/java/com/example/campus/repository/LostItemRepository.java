
package com.example.campus.repository;

import com.example.campus.entity.Category;
import com.example.campus.entity.LostItem;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface LostItemRepository
        extends JpaRepository<LostItem, Long>,
        JpaSpecificationExecutor<LostItem> {

    // 내 글 목록
    Page<LostItem> findByWriterUsername(String username, Pageable pageable);

    // 카테고리별 목록
    Page<LostItem> findByCategory(
            Category category, Pageable pageable);
}
