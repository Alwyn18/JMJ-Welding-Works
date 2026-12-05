package com.jmjwelding.common;

import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class SlugUtilTest {

    @Test
    void toSlugNormalizesText() {
        assertThat(SlugUtil.toSlug("Heavy-Duty MS Sliding Gate (14ft)!"))
                .isEqualTo("heavy-duty-ms-sliding-gate-14ft");
    }

    @Test
    void uniqueSlugAppendsIncrementingSuffixOnCollision() {
        Set<String> existing = Set.of("main-gate", "main-gate-2");
        assertThat(SlugUtil.uniqueSlug("Main Gate", existing::contains))
                .isEqualTo("main-gate-3");
    }
}
