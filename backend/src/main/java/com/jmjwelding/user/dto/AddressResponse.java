package com.jmjwelding.user.dto;

import com.jmjwelding.user.Address;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class AddressResponse {
    private Long id;
    private String label;
    private String addressLine1;
    private String addressLine2;
    private String landmark;
    private String city;
    private String district;
    private String state;
    private String pinCode;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private boolean defaultAddress;

    public static AddressResponse from(Address a) {
        return AddressResponse.builder()
                .id(a.getId())
                .label(a.getLabel())
                .addressLine1(a.getAddressLine1())
                .addressLine2(a.getAddressLine2())
                .landmark(a.getLandmark())
                .city(a.getCity())
                .district(a.getDistrict())
                .state(a.getState())
                .pinCode(a.getPinCode())
                .latitude(a.getLatitude())
                .longitude(a.getLongitude())
                .defaultAddress(a.isDefaultAddress())
                .build();
    }
}
