package com.ecommerce.service;

import com.ecommerce.entity.Category;
import com.ecommerce.entity.Product;
import com.ecommerce.exception.NotFoundException;
import com.ecommerce.repository.CategoryRepository;
import com.ecommerce.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void deleteCategory_ShouldDetachProducts_ThenDelete() {
        Category category = Category.builder()
                .id(1L)
                .name("Electronics")
                .slug("electronics")
                .build();
        Product product = Product.builder()
                .id(10L)
                .name("Phone")
                .price(BigDecimal.valueOf(999))
                .sku("PHN-001")
                .stockQuantity(5)
                .category(category)
                .build();

        when(categoryRepository.existsById(1L)).thenReturn(true);
        when(productRepository.findByCategoryId(1L)).thenReturn(List.of(product));

        categoryService.deleteCategory(1L);

        assertNull(product.getCategory());
        verify(productRepository).saveAll(List.of(product));
        verify(productRepository).flush();
        verify(categoryRepository).deleteById(1L);
    }

    @Test
    void deleteCategory_ShouldSkipProductUpdates_WhenCategoryEmpty() {
        when(categoryRepository.existsById(2L)).thenReturn(true);
        when(productRepository.findByCategoryId(2L)).thenReturn(List.of());

        categoryService.deleteCategory(2L);

        verify(productRepository, never()).saveAll(any());
        verify(productRepository, never()).flush();
        verify(categoryRepository).deleteById(2L);
    }

    @Test
    void deleteCategory_ShouldThrow_WhenNotFound() {
        when(categoryRepository.existsById(99L)).thenReturn(false);

        assertThrows(NotFoundException.class, () -> categoryService.deleteCategory(99L));
        verify(categoryRepository, never()).deleteById(any());
    }
}
