package com.example.campus;

import com.example.campus.dto.LostItemRequest;
import com.example.campus.entity.*;
import com.example.campus.exception.AlreadyReturnedException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

// 단위 테스트: Spring 컨테이너와 DB 없이 실행
class LostItemTest {

    private LostItem newItem(Member writer) {
        return new LostItem(new LostItemRequest(
                "지갑", "검은색", ItemType.LOST, Category.WALLET_CARD, "뉴턴홀", "010"), writer);
    }

    @Test
    void 반환_처리하면_상태가_바뀐다() {
        // Given
        LostItem item = newItem(null);

        // When
        item.markAsReturned();

        // Then
        assertEquals(ItemStatus.RETURNED, item.getStatus());
    }

    @Test
    void 이미_반환된_신고를_다시_반환하면_예외() {
        LostItem item = newItem(null);
        item.markAsReturned();

        assertThrows(AlreadyReturnedException.class, () -> item.markAsReturned());
    }

    @Test
    void 작성자만_본인_글로_판단한다() {
        LostItem item = newItem(new Member("owner", "x"));

        assertTrue(item.isWrittenBy("owner"));
        assertFalse(item.isWrittenBy("other"));
        assertFalse(newItem(null).isWrittenBy("owner"));
    }
}
