package com.example.campus;

import com.example.campus.entity.Member;
import com.example.campus.repository.LostItemRepository;
import com.example.campus.repository.MemberRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.LocalDate;
import java.util.Map;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Transactional // 테스트마다 롤백
@WithMockUser(username = "owner")
class LostItemApiTests {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    LostItemRepository lostItemRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        memberRepository.save(new Member("owner", "x"));
    }

    // CSRF 토큰을 포함한 요청 (사용자는 @WithMockUser)
    private ResultActions asOwner(MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.with(csrf()));
    }

    private String body(String title, String type, String category, String location) throws Exception {
        return objectMapper.writeValueAsString(Map.of(
                "title", title, "description", "설명", "type", type,
                "category", category, "location", location, "contact", "010"));
    }

    private long create(String title, String type, String category, String location) throws Exception {
        String response = asOwner(post("/api/items")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(title, type, category, location)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asLong();
    }

    private long createWallet() throws Exception {
        return create("지갑", "LOST", "WALLET_CARD", "뉴턴홀");
    }

    @Test
    void 등록하면_미반환_상태이고_공백은_제거된다() throws Exception {
        long id = create("  지갑  ", "LOST", "WALLET_CARD", "뉴턴홀");

        mockMvc.perform(get("/api/items/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("지갑"))
                .andExpect(jsonPath("$.status").value("UNRETURNED"))
                .andExpect(jsonPath("$.writer").value("owner"));
    }

    @Test
    void 수정과_삭제가_반영된다() throws Exception {
        long id = createWallet();

        asOwner(put("/api/items/" + id).contentType(MediaType.APPLICATION_JSON)
                .content(body("가방", "FOUND", "BAG", "학생회관")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("가방"))
                .andExpect(jsonPath("$.category").value("BAG"));

        asOwner(delete("/api/items/" + id)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/items/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void 입력값이_잘못되면_400() throws Exception {
        asOwner(post("/api/items").contentType(MediaType.APPLICATION_JSON)
                .content(body(" ", "LOST", "BAG", "뉴턴홀")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        asOwner(post("/api/items").contentType(MediaType.APPLICATION_JSON)
                .content(body("지갑", "WRONG", "BAG", "뉴턴홀")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_JSON"));

        mockMvc.perform(get("/api/items/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
    }

    @Test
    void 없는_신고는_404이고_삭제는_204() throws Exception {
        mockMvc.perform(get("/api/items/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("LOST_ITEM_NOT_FOUND"));
        asOwner(patch("/api/items/999999/return")).andExpect(status().isNotFound());
        asOwner(delete("/api/items/999999")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/attachments/999999/view"))
                .andExpect(status().isNotFound());
    }

    @Test
    void 두_번_반환_처리하면_409() throws Exception {
        // Given
        long id = createWallet();

        // When & Then
        asOwner(patch("/api/items/" + id + "/return"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RETURNED"));
        asOwner(patch("/api/items/" + id + "/return"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_RETURNED"));
    }

    @Test
    void 검색_조건을_조합해_조회한다() throws Exception {
        createWallet();
        long found = create("검은 우산", "FOUND", "ETC", "학생회관");
        asOwner(patch("/api/items/" + found + "/return"));
        String today = LocalDate.now().toString();

        mockMvc.perform(get("/api/items/page").param("keyword", "우산").param("type", "FOUND")
                        .param("location", "학생").param("status", "RETURNED")
                        .param("from", today).param("to", today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(found));

        mockMvc.perform(get("/api/items/page").param("keyword", "우산").param("type", "LOST"))
                .andExpect(jsonPath("$.totalElements").value(0));

        // % 는 와일드카드가 아닌 문자로 검색
        mockMvc.perform(get("/api/items/page").param("keyword", "%"))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void 페이지와_정렬이_적용된다() throws Exception {
        long first = create("첫째", "LOST", "BAG", "뉴턴홀");
        long second = create("둘째", "LOST", "BAG", "뉴턴홀");

        mockMvc.perform(get("/api/items/page?size=1"))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content[0].id").value(second));
        mockMvc.perform(get("/api/items/page?size=1&sort=createdAt,asc"))
                .andExpect(jsonPath("$.content[0].id").value(first));
        mockMvc.perform(get("/api/items/page?size=1&page=1"))
                .andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.last").value(true));
    }

    @Test
    void 잘못된_검색_파라미터는_400() throws Exception {
        for (String query : new String[]{
                "page=-1", "size=0", "size=101", "sort=title,asc",
                "from=2026-12-02&to=2026-12-01", "from=2026-13-01"}) {
            mockMvc.perform(get("/api/items/page?" + query))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    void 사진을_업로드하고_미리보기와_다운로드를_한다() throws Exception {
        long id = createWallet();
        byte[] content = {1, 2, 3};

        String response = asOwner(multipart("/api/items/" + id + "/attachments")
                .file(new MockMultipartFile("files", "a.png", "image/png", content)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long attachmentId = objectMapper.readTree(response).get(0).get("id").asLong();

        mockMvc.perform(get("/api/attachments/" + attachmentId + "/view"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(content));
        mockMvc.perform(get("/api/attachments/" + attachmentId + "/download"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.startsWith("attachment")));

        // 신고를 삭제하면 사진도 조회되지 않음
        asOwner(delete("/api/items/" + id)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/attachments/" + attachmentId + "/view"))
                .andExpect(status().isNotFound());
    }

    @Test
    void 허용하지_않는_파일이나_빈_업로드는_400() throws Exception {
        long id = createWallet();

        asOwner(multipart("/api/items/" + id + "/attachments")
                .file(new MockMultipartFile("files", "a.txt", "text/plain", new byte[]{1})))
                .andExpect(status().isBadRequest());
        asOwner(multipart("/api/items/" + id + "/attachments"))
                .andExpect(status().isBadRequest());
    }
}
