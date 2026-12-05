package com.jmjwelding.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AddressRepository extends JpaRepository<Address, Long> {
    List<Address> findAllByUserIdAndDeletedAtIsNullOrderByDefaultAddressDescIdAsc(Long userId);
    Optional<Address> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);
}
