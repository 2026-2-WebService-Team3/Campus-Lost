package com.example.campus;

import com.example.campus.entity.Member;
import com.example.campus.repository.LostItemRepository;
import com.example.campus.repository.MemberRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class OwnershipTests {

    private static final String BODY = """
            {"title":"지갑","description":"검은색","type":"LOST",
             "category":"WALLET_CARD","location":"뉴턴홀","contact":"010"}
            """;

    @Autowired
    MockMvc mockMvc;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    LostItemRepository lostItemRepository;

    Long itemId;

    @BeforeEach
    void setUp() throws Exception {
        clear();
        memberRepository.save(new Member("owner", "x"));
        memberRepository.save(new Member("other", "x"));

        String response = mockMvc.perform(post("/api/items").with(owner()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.writer").value("owner"))
                .andReturn().getResponse().getContentAsString();
        itemId = new ObjectMapper().readTree(response).get("id").asLong();
    }

    @AfterEach
    void clear() {
        lostItemRepository.deleteAll();
        memberRepository.deleteAll();
    }

    private RequestPostProcessor owner() {
        return user("owner");
    }

    private RequestPostProcessor other() {
        return user("other");
    }

    @Test
    void 타인은_수정_삭제_반환_업로드할_수_없다() throws Exception {
        mockMvc.perform(put("/api/items/" + itemId).with(other()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        mockMvc.perform(delete("/api/items/" + itemId).with(other()).with(csrf()))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/items/" + itemId + "/return").with(other()).with(csrf()))
                .andExpect(status().isForbidden());
        mockMvc.perform(multipart("/api/items/" + itemId + "/attachments")
                        .file(new MockMultipartFile("files", "a.png", "image/png", new byte[]{1}))
                        .with(other()).with(csrf()))
                .andExpect(status().isForbidden());
    }

    @Test
    void 작성자는_수정_반환_삭제할_수_있다() throws Exception {
        mockMvc.perform(put("/api/items/" + itemId).with(owner()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isOk());
        mockMvc.perform(patch("/api/items/" + itemId + "/return").with(owner()).with(csrf()))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/items/" + itemId).with(owner()).with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void 내_글_목록은_본인_글만_보여준다() throws Exception {
        mockMvc.perform(get("/api/items/my").with(owner()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        mockMvc.perform(get("/api/items/my").with(other()))
                .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/items/my"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 목록은_페이지로_반환하고_잘못된_값은_400() throws Exception {
        mockMvc.perform(get("/api/items?size=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.totalElements").value(1));
        mockMvc.perform(get("/api/items?category=BAG"))
                .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/items?page=-1"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/items/my?size=101").with(owner()))
                .andExpect(status().isBadRequest());
    }
}
