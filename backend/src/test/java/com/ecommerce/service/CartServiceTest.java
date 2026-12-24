package com.ecommerce.service;

import com.ecommerce.dto.response.CartItemResponse;
import com.ecommerce.entity.CartItem;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.User;
import com.ecommerce.exception.BadRequestException;
import com.ecommerce.repository.CartItemRepository;
import com.ecommerce.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartItemRepository cartItemRepository;

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private CartService cartService;

    private User createTestUser(Long id) {
        return User.builder().id(id).name("Test User").email("test@example.com").build();
    }

    private Product createTestProduct(int stock) {
        return Product.builder()
                .id(1L)
                .name("Test Product")
                .price(BigDecimal.valueOf(100))
                .sku("TST-001")
                .stockQuantity(stock)
                .build();
    }

    @Test
    void addToCart_ShouldThrow_WhenCumulativeQuantityExceedsStock() {
        User user = createTestUser(1L);
        Product product = createTestProduct(5);
        CartItem existing = CartItem.builder()
                .id(10L)
                .user(user)
                .product(product)
                .quantity(4)
                .build();

        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(cartItemRepository.findByUserAndProduct(user, product)).thenReturn(Optional.of(existing));

        assertThrows(BadRequestException.class, () -> cartService.addToCart(user, 1L, 2));
        verify(cartItemRepository, never()).save(any());
    }

    @Test
    void addToCart_ShouldMergeQuantities_WhenStockAvailable() {
        User user = createTestUser(1L);
        Product product = createTestProduct(10);
        CartItem existing = CartItem.builder()
                .id(10L)
                .user(user)
                .product(product)
                .quantity(4)
                .build();

        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(cartItemRepository.findByUserAndProduct(user, product)).thenReturn(Optional.of(existing));
        when(cartItemRepository.save(any(CartItem.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CartItemResponse response = cartService.addToCart(user, 1L, 2);

        assertEquals(6, response.getQuantity());
        assertEquals(0, response.getSubtotal().compareTo(BigDecimal.valueOf(600)));
    }

    @Test
    void addToCart_ShouldThrow_WhenRequestedQuantityExceedsStock() {
        User user = createTestUser(1L);
        Product product = createTestProduct(2);

        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(cartItemRepository.findByUserAndProduct(user, product)).thenReturn(Optional.empty());

        assertThrows(BadRequestException.class, () -> cartService.addToCart(user, 1L, 3));
        verify(cartItemRepository, never()).save(any());
    }

    @Test
    void updateCartItem_ShouldThrow_WhenQuantityExceedsStock() {
        User user = createTestUser(1L);
        Product product = createTestProduct(3);
        CartItem cartItem = CartItem.builder()
                .id(10L)
                .user(user)
                .product(product)
                .quantity(2)
                .build();

        when(cartItemRepository.findById(10L)).thenReturn(Optional.of(cartItem));

        assertThrows(BadRequestException.class, () -> cartService.updateCartItem(user, 10L, 4));
        verify(cartItemRepository, never()).save(any());
    }

    @Test
    void updateCartItem_ShouldDeleteItem_WhenQuantityIsZero() {
        User user = createTestUser(1L);
        Product product = createTestProduct(3);
        CartItem cartItem = CartItem.builder()
                .id(10L)
                .user(user)
                .product(product)
                .quantity(2)
                .build();

        when(cartItemRepository.findById(10L)).thenReturn(Optional.of(cartItem));

        CartItemResponse response = cartService.updateCartItem(user, 10L, 0);

        assertNull(response);
        verify(cartItemRepository).delete(cartItem);
        verify(cartItemRepository, never()).save(any());
    }

    @Test
    void updateCartItem_ShouldThrow_WhenItemBelongsToAnotherUser() {
        User user = createTestUser(1L);
        User otherUser = createTestUser(2L);
        Product product = createTestProduct(3);
        CartItem cartItem = CartItem.builder()
                .id(10L)
                .user(otherUser)
                .product(product)
                .quantity(1)
                .build();

        when(cartItemRepository.findById(10L)).thenReturn(Optional.of(cartItem));

        assertThrows(BadRequestException.class, () -> cartService.updateCartItem(user, 10L, 2));
        verify(cartItemRepository, never()).save(any());
    }
}
