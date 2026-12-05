package com.jmjwelding.order;

import com.jmjwelding.enquiry.Enquiry;
import com.jmjwelding.order.dto.OrderResponse;
import com.jmjwelding.quotation.Quotation;
import com.jmjwelding.user.User;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class OrderPrivacyTest {

    @Test
    void workerOrderResponseRedactsAllCostAndQuotationFieldsWhilePreservingCustomerDetails() {
        User customer = User.builder()
                .id(10L)
                .fullName("Ramesh Kumar")
                .mobileNumber("9876543210")
                .build();
        Enquiry enquiry = Enquiry.builder()
                .id(20L)
                .enquiryNumber("JMJ-ENQ-2026-0001")
                .title("14ft Sliding Gate")
                .customer(customer)
                .build();
        Quotation quotation = Quotation.builder()
                .id(30L)
                .quotationNumber("JMJ-QT-2026-0001")
                .enquiry(enquiry)
                .customer(customer)
                .totalAmount(new BigDecimal("48500.00"))
                .build();
        Order order = Order.builder()
                .id(40L)
                .orderNumber("JMJ-ORD-2026-0001")
                .enquiry(enquiry)
                .quotation(quotation)
                .customer(customer)
                .totalAmount(new BigDecimal("48500.00"))
                .paidAmount(new BigDecimal("20000.00"))
                .internalOwnerNotes("Margin note")
                .approvedSpecifications(Map.of(
                        "siteAddressText", "Santhepete, Sira",
                        "pricingBasis", "LUMP_SUM",
                        "quotationVersion", 2
                ))
                .build();

        OrderResponse workerView = OrderResponse.from(order, false, false);
        assertNull(workerView.getTotalAmount());
        assertNull(workerView.getPaidAmount());
        assertNull(workerView.getBalanceAmount());
        assertNull(workerView.getQuotationId());
        assertNull(workerView.getQuotationNumber());
        assertNull(workerView.getInternalOwnerNotes());
        assertEquals("Ramesh Kumar", workerView.getCustomerName());
        assertEquals("9876543210", workerView.getCustomerMobile());
        assertEquals("Santhepete, Sira", workerView.getApprovedSpecifications().get("siteAddressText"));
        assertFalse(workerView.getApprovedSpecifications().containsKey("pricingBasis"));
        assertFalse(workerView.getApprovedSpecifications().containsKey("quotationVersion"));

        OrderResponse ownerView = OrderResponse.from(order, true, true);
        assertEquals(new BigDecimal("48500.00"), ownerView.getTotalAmount());
        assertEquals("JMJ-QT-2026-0001", ownerView.getQuotationNumber());
        assertEquals("Margin note", ownerView.getInternalOwnerNotes());
    }
}
