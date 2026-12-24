package com.ecommerce.service;

import com.ecommerce.entity.Order;
import com.ecommerce.entity.OrderItem;
import com.ecommerce.entity.Product;
import com.ecommerce.entity.User;
import com.ecommerce.entity.enums.OrderStatus;
import com.ecommerce.entity.enums.Role;
import com.ecommerce.exception.BadRequestException;
import com.ecommerce.exception.NotFoundException;
import com.ecommerce.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InvoiceServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @InjectMocks
    private InvoiceService invoiceService;

    private User createCustomer(Long id) {
        return User.builder()
                .id(id)
                .name("Test Customer")
                .email("customer@example.com")
                .role(Role.ROLE_CUSTOMER)
                .build();
    }

    private Order createTestOrder(User owner) {
        Product product = Product.builder()
                .id(1L)
                .name("Test Product")
                .price(new BigDecimal("499.00"))
                .sku("TST-001")
                .stockQuantity(5)
                .build();

        Order order = Order.builder()
                .id(1L)
                .orderNumber("ORD-TEST")
                .user(owner)
                .status(OrderStatus.DELIVERED)
                .totalAmount(new BigDecimal("998.00"))
                .shippingAddress("123 Test Street")
                .createdAt(LocalDateTime.of(2026, 1, 15, 10, 0))
                .orderItems(new ArrayList<>())
                .build();

        OrderItem item = OrderItem.builder()
                .id(1L)
                .order(order)
                .product(product)
                .quantity(2)
                .price(new BigDecimal("499.00"))
                .build();
        order.setOrderItems(new ArrayList<>(List.of(item)));
        return order;
    }

    @Test
    void generateInvoice_ShouldThrow_WhenOrderNotFound() {
        when(orderRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class,
                () -> invoiceService.generateInvoice(createCustomer(1L), 99L));
    }

    @Test
    void generateInvoice_ShouldThrow_WhenRequestedByAnotherUser() {
        Order order = createTestOrder(createCustomer(1L));
        when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

        assertThrows(BadRequestException.class,
                () -> invoiceService.generateInvoice(createCustomer(2L), 1L));
    }

    @Test
    void generateInvoice_ShouldReturnPdf_ForOwner() {
        User owner = createCustomer(1L);
        Order order = createTestOrder(owner);
        when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

        byte[] pdf = invoiceService.generateInvoice(owner, 1L);

        assertNotNull(pdf);
        assertTrue(pdf.length > 0);
        String header = new String(pdf, 0, Math.min(pdf.length, 5), StandardCharsets.US_ASCII);
        assertEquals("%PDF-", header);
    }

    @Test
    void generateInvoice_ShouldReturnPdf_ForAdmin() {
        User admin = User.builder()
                .id(99L)
                .name("Admin")
                .email("admin@shop.com")
                .role(Role.ROLE_ADMIN)
                .build();
        Order order = createTestOrder(createCustomer(1L));
        when(orderRepository.findById(1L)).thenReturn(Optional.of(order));

        byte[] pdf = invoiceService.generateInvoice(admin, 1L);

        assertNotNull(pdf);
        assertTrue(pdf.length > 0);
    }
}
