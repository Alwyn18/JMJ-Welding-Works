package com.jmjwelding.user;

import com.jmjwelding.auth.dto.UserProfileResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.exception.BadRequestException;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.user.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CustomerProfileRepository customerProfileRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final AddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityUtil securityUtil;

    @Transactional
    public UserProfileResponse updateCurrentProfile(UpdateProfileRequest request) {
        User user = securityUtil.requireCurrentUser();

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getEmail() != null) {
            String cleanEmail = request.getEmail().isBlank() ? null : request.getEmail().trim();
            if (cleanEmail != null && !cleanEmail.equalsIgnoreCase(user.getEmail())
                    && userRepository.existsByEmail(cleanEmail)) {
                throw new BadRequestException("Email address is already registered");
            }
            user.setEmail(cleanEmail);
        }
        if (request.getPreferredLanguage() != null) {
            user.setPreferredLanguage(request.getPreferredLanguage());
        }
        if (request.getProfileImageUrl() != null) {
            user.setProfileImageUrl(request.getProfileImageUrl().isBlank() ? null : request.getProfileImageUrl().trim());
        }

        userRepository.save(user);

        if (request.getDefaultCity() != null || request.getDefaultPinCode() != null || request.getNotes() != null) {
            CustomerProfile profile = customerProfileRepository.findByUserId(user.getId())
                    .orElseGet(() -> CustomerProfile.builder().user(user).build());
            if (request.getDefaultCity() != null) {
                profile.setDefaultCity(trimToNull(request.getDefaultCity()));
            }
            if (request.getDefaultPinCode() != null) {
                profile.setDefaultPinCode(trimToNull(request.getDefaultPinCode()));
            }
            if (request.getNotes() != null) {
                profile.setNotes(trimToNull(request.getNotes()));
            }
            customerProfileRepository.save(profile);
        }

        return UserProfileResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .mobileNumber(user.getMobileNumber())
                .email(user.getEmail())
                .preferredLanguage(user.getPreferredLanguage())
                .profileImageUrl(user.getProfileImageUrl())
                .roles(user.getRoles().stream().map(r -> r.getName().name()).collect(Collectors.toSet()))
                .build();
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> listMyAddresses() {
        Long userId = securityUtil.requireCurrentUserId();
        return addressRepository.findAllByUserIdAndDeletedAtIsNullOrderByDefaultAddressDescIdAsc(userId)
                .stream().map(AddressResponse::from).toList();
    }

    @Transactional
    public AddressResponse createAddress(AddressRequest request) {
        User user = securityUtil.requireCurrentUser();
        List<Address> existing = addressRepository.findAllByUserIdAndDeletedAtIsNullOrderByDefaultAddressDescIdAsc(user.getId());
        boolean makeDefault = Boolean.TRUE.equals(request.getDefaultAddress()) || existing.isEmpty();

        if (makeDefault) {
            existing.forEach(a -> {
                if (a.isDefaultAddress()) {
                    a.setDefaultAddress(false);
                    addressRepository.save(a);
                }
            });
        }

        Address address = Address.builder()
                .user(user)
                .label(request.getLabel() != null && !request.getLabel().isBlank() ? request.getLabel().trim() : "Home")
                .addressLine1(request.getAddressLine1().trim())
                .addressLine2(trimToNull(request.getAddressLine2()))
                .landmark(trimToNull(request.getLandmark()))
                .city(request.getCity() != null && !request.getCity().isBlank() ? request.getCity().trim() : "Sira")
                .district(request.getDistrict() != null && !request.getDistrict().isBlank() ? request.getDistrict().trim() : "Tumkur")
                .state(request.getState() != null && !request.getState().isBlank() ? request.getState().trim() : "Karnataka")
                .pinCode(trimToNull(request.getPinCode()))
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .defaultAddress(makeDefault)
                .build();

        return AddressResponse.from(addressRepository.save(address));
    }

    @Transactional
    public AddressResponse updateAddress(Long id, AddressRequest request) {
        Long userId = securityUtil.requireCurrentUserId();
        Address address = addressRepository.findByIdAndUserIdAndDeletedAtIsNull(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found: " + id));

        if (Boolean.TRUE.equals(request.getDefaultAddress())) {
            addressRepository.findAllByUserIdAndDeletedAtIsNullOrderByDefaultAddressDescIdAsc(userId)
                    .forEach(a -> {
                        if (!a.getId().equals(id) && a.isDefaultAddress()) {
                            a.setDefaultAddress(false);
                            addressRepository.save(a);
                        }
                    });
            address.setDefaultAddress(true);
        }

        if (request.getLabel() != null && !request.getLabel().isBlank()) {
            address.setLabel(request.getLabel().trim());
        }
        address.setAddressLine1(request.getAddressLine1().trim());
        address.setAddressLine2(trimToNull(request.getAddressLine2()));
        address.setLandmark(trimToNull(request.getLandmark()));
        if (request.getCity() != null && !request.getCity().isBlank()) {
            address.setCity(request.getCity().trim());
        }
        if (request.getDistrict() != null && !request.getDistrict().isBlank()) {
            address.setDistrict(request.getDistrict().trim());
        }
        if (request.getState() != null && !request.getState().isBlank()) {
            address.setState(request.getState().trim());
        }
        address.setPinCode(trimToNull(request.getPinCode()));
        address.setLatitude(request.getLatitude());
        address.setLongitude(request.getLongitude());

        return AddressResponse.from(addressRepository.save(address));
    }

    @Transactional
    public void deleteAddress(Long id) {
        Long userId = securityUtil.requireCurrentUserId();
        Address address = addressRepository.findByIdAndUserIdAndDeletedAtIsNull(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found: " + id));
        address.setDeletedAt(Instant.now());
        address.setDefaultAddress(false);
        addressRepository.save(address);
    }

    @Transactional(readOnly = true)
    public List<WorkerResponse> listWorkers() {
        return workerProfileRepository.findAllByUserDeletedAtIsNullOrderByIdAsc()
                .stream().map(WorkerResponse::from).toList();
    }

    @Transactional
    public WorkerResponse createWorker(CreateWorkerRequest request) {
        String mobile = request.getMobileNumber().trim();
        if (userRepository.existsByMobileNumber(mobile)) {
            throw new BadRequestException("Mobile number is already registered");
        }
        String cleanEmail = trimToNull(request.getEmail());
        if (cleanEmail != null && userRepository.existsByEmail(cleanEmail)) {
            throw new BadRequestException("Email address is already registered");
        }

        Role workerRole = roleRepository.findByName(RoleName.ROLE_WORKER)
                .orElseThrow(() -> new ResourceNotFoundException("Worker role not seeded"));

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .mobileNumber(mobile)
                .email(cleanEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .preferredLanguage(request.getPreferredLanguage() != null ? request.getPreferredLanguage() : "kn")
                .roles(Set.of(workerRole))
                .build();
        userRepository.save(user);

        WorkerProfile profile = WorkerProfile.builder()
                .user(user)
                .jobRole(request.getJobRole().trim())
                .skills(trimToNull(request.getSkills()))
                .joiningDate(request.getJoiningDate())
                .available(request.getAvailable() == null || request.getAvailable())
                .build();

        return WorkerResponse.from(workerProfileRepository.save(profile));
    }

    @Transactional
    public WorkerResponse updateWorker(Long workerUserId, UpdateWorkerRequest request) {
        WorkerProfile profile = workerProfileRepository.findByUserId(workerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Worker not found: " + workerUserId));
        User user = profile.getUser();

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getPreferredLanguage() != null) {
            user.setPreferredLanguage(request.getPreferredLanguage());
        }
        if (request.getActive() != null) {
            user.setActive(request.getActive());
        }
        if (request.getJobRole() != null && !request.getJobRole().isBlank()) {
            profile.setJobRole(request.getJobRole().trim());
        }
        if (request.getSkills() != null) {
            profile.setSkills(trimToNull(request.getSkills()));
        }
        if (request.getJoiningDate() != null) {
            profile.setJoiningDate(request.getJoiningDate());
        }
        if (request.getAvailable() != null) {
            profile.setAvailable(request.getAvailable());
        }

        userRepository.save(user);
        return WorkerResponse.from(workerProfileRepository.save(profile));
    }

    private String trimToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
