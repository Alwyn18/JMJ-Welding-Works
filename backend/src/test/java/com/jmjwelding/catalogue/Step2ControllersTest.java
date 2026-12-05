package com.jmjwelding.catalogue;

import com.jmjwelding.catalogue.dto.CategoryResponse;
import com.jmjwelding.catalogue.dto.ProductResponse;
import com.jmjwelding.common.PageResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.design.DesignController;
import com.jmjwelding.design.DesignService;
import com.jmjwelding.material.MaterialController;
import com.jmjwelding.material.MaterialService;
import com.jmjwelding.material.dto.MaterialResponse;
import com.jmjwelding.media.CloudinaryService;
import com.jmjwelding.media.MediaController;
import com.jmjwelding.security.CustomUserDetailsService;
import com.jmjwelding.security.JwtService;
import com.jmjwelding.security.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        CategoryController.class,
        MaterialController.class,
        ProductController.class,
        DesignController.class,
        MediaController.class
})
@Import(SecurityConfig.class)
class Step2ControllersTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CategoryService categoryService;
    @MockitoBean
    private MaterialService materialService;
    @MockitoBean
    private ProductService productService;
    @MockitoBean
    private DesignService designService;
    @MockitoBean
    private CloudinaryService cloudinaryService;
    @MockitoBean
    private SecurityUtil securityUtil;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @Test
    void publicCanFetchCategoriesMaterialsAndProducts() throws Exception {
        when(categoryService.listCategories(false)).thenReturn(List.of(
                CategoryResponse.builder().id(1L).name("Main Gates").slug("main-gates").active(true).build()
        ));
        when(materialService.listMaterials(false)).thenReturn(List.of(
                MaterialResponse.builder().id(1L).code("MS").name("Mild Steel (MS)").active(true).build()
        ));
        when(productService.listProducts(isNull(), isNull(), isNull(), isNull(), isNull(), eq(false), any()))
                .thenReturn(PageResponse.<ProductResponse>builder()
                        .items(List.of())
                        .page(0)
                        .size(20)
                        .totalElements(0)
                        .totalPages(0)
                        .last(true)
                        .build());

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].slug").value("main-gates"));

        mockMvc.perform(get("/api/materials"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].code").value("MS"));

        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.page").value(0));
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void customerCannotCreateProduct() throws Exception {
        mockMvc.perform(post("/api/products")
                        .contentType("application/json")
                        .content("{\"categoryId\":1,\"name\":\"Test Gate\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void unauthenticatedUserCannotGetMediaSignature() throws Exception {
        mockMvc.perform(get("/api/media/signature"))
                .andExpect(status().isForbidden());
    }
}
