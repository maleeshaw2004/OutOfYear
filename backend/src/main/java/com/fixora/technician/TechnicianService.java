package com.fixora.technician;

import com.fixora.dto.TechnicianRegistrationRequest;
import com.fixora.dto.TechnicianRegistrationResponse;

import com.fixora.entity.Role;
import com.fixora.entity.User;

import com.fixora.repository.RoleRepository;
import com.fixora.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;

import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class TechnicianService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final TechnicianProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;

    private final Path uploadDirectory;

    public TechnicianService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            TechnicianProfileRepository profileRepository,
            PasswordEncoder passwordEncoder,

            @Value("${fixora.upload.technician-dir:uploads/technician-qualifications}")
            String uploadDirectory) {

        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;

        this.uploadDirectory = Path.of(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    @Transactional
    public TechnicianRegistrationResponse registerTechnician(
            TechnicianRegistrationRequest request) {

        validateRequired(request);

        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new IllegalArgumentException(
                    "Username already exists!");
        }

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "Email already exists!");
        }

        Role technicianRole = roleRepository
                .findByRoleName("TECHNICIAN")
                .orElseThrow(() ->
                        new IllegalStateException(
                                "TECHNICIAN role not found!"));

        String storedDocumentPath =
                storeQualificationDocument(
                        request.getQualificationDocument());

        // The manager flow also saves skills and a property invitation in this transaction.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    deleteStoredFile(storedDocumentPath);
                }
            }
        });

        try {

            // Create User Account

            User technician = new User();

            technician.setFirstName(
                    request.getFirstName().trim());

            technician.setLastName(
                    request.getLastName().trim());

            technician.setUsername(username);

            technician.setEmail(email);

            technician.setPhone(
                    request.getPhone().trim());

            // Encrypt Password

            technician.setPassword(
                    passwordEncoder.encode(
                            request.getPassword()));

            technician.setIsActive(true);
            technician.setAccountStatus("ACTIVE");

            // Assign TECHNICIAN Role

            Set<Role> roles = new HashSet<>();
            roles.add(technicianRole);

            technician.setRoles(roles);

            User savedUser =
                    userRepository.saveAndFlush(technician);

            // Create Technician Profile

            TechnicianProfile profile =
                    new TechnicianProfile();

            profile.setUser(savedUser);

            profile.setSpecialization(
                    request.getSpecialization().trim());

            profile.setQualification(
                    request.getQualification().trim());

            profile.setExperienceYears(
                    request.getExperienceYears());

            profile.setQualificationDocumentPath(
                    storedDocumentPath);

            TechnicianProfile savedProfile =
                    profileRepository.save(profile);

            return new TechnicianRegistrationResponse(

                    savedUser.getId(),
                    savedProfile.getId(),

                    savedUser.getFirstName(),
                    savedUser.getLastName(),
                    savedUser.getUsername(),
                    savedUser.getEmail(),

                    "TECHNICIAN",

                    savedProfile.getSpecialization(),

                    "Technician registration successful! You can now log in."
            );

        } catch (DataIntegrityViolationException exception) {

            deleteStoredFile(storedDocumentPath);

            throw new IllegalArgumentException(
                    "Username or email already exists!");

        } catch (RuntimeException exception) {

            deleteStoredFile(storedDocumentPath);

            throw exception;
        }
    }

    // Validate Registration Details

    private void validateRequired(
            TechnicianRegistrationRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Registration details are required.");
        }

        requireText(request.getFirstName(),
                "First name is required.");

        requireText(request.getLastName(),
                "Last name is required.");

        requireText(request.getUsername(),
                "Username is required.");

        requireText(request.getEmail(),
                "Email is required.");

        requireText(request.getPhone(),
                "Phone number is required.");

        requireText(request.getPassword(),
                "Password is required.");

        requireText(request.getSpecialization(),
                "Specialization is required.");

        requireText(request.getQualification(),
                "Qualification is required.");

        if (!request.getEmail().trim()
                .matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {

            throw new IllegalArgumentException(
                    "Please provide a valid email address.");
        }

        if (request.getPassword().length() < 8) {
            throw new IllegalArgumentException(
                    "Password must contain at least 8 characters.");
        }

        if (request.getUsername().trim().length() > 50) {
            throw new IllegalArgumentException(
                    "Username must not exceed 50 characters.");
        }

        if (request.getSpecialization().trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Specialization must not exceed 100 characters.");
        }

        if (request.getExperienceYears() == null
                || request.getExperienceYears() < 0
                || request.getExperienceYears() > 60) {

            throw new IllegalArgumentException(
                    "Experience years must be between 0 and 60.");
        }

        if (request.getQualificationDocument() == null
                || request.getQualificationDocument().isEmpty()) {

            throw new IllegalArgumentException(
                    "Please upload a qualification certificate.");
        }
    }

    private void requireText(String value, String message) {

        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException(message);
        }
    }

    // Store Qualification Document

    private String storeQualificationDocument(
            MultipartFile file) {

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Qualification document must be 5 MB or smaller.");
        }

        String originalName = StringUtils.cleanPath(
                file.getOriginalFilename() == null
                        ? ""
                        : file.getOriginalFilename());

        String extension = originalName.contains(".")
                ? originalName.substring(
                        originalName.lastIndexOf('.') + 1)
                        .toLowerCase(Locale.ROOT)
                : "";

        if (!Set.of("pdf", "jpg", "jpeg", "png")
                .contains(extension)) {

            throw new IllegalArgumentException(
                    "Only PDF, JPG, JPEG and PNG files are allowed.");
        }

        try {

            byte[] bytes = file.getBytes();

            if (!hasValidFileSignature(bytes, extension)) {
                throw new IllegalArgumentException(
                        "The uploaded file does not match its file type.");
            }

            Files.createDirectories(uploadDirectory);

            String storedName =
                    UUID.randomUUID() + "." + extension;

            Path destination =
                    uploadDirectory.resolve(storedName).normalize();

            if (!destination.startsWith(uploadDirectory)) {
                throw new IllegalArgumentException(
                        "Invalid file name.");
            }

            Files.write(destination, bytes);

            return destination.toString();

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Could not store qualification document.",
                    exception);
        }
    }

    // Validate File Signature

    private boolean hasValidFileSignature(
            byte[] bytes,
            String extension) {

        if (bytes.length < 4) {
            return false;
        }

        if ("pdf".equals(extension)) {

            return bytes.length >= 5
                    && bytes[0] == '%'
                    && bytes[1] == 'P'
                    && bytes[2] == 'D'
                    && bytes[3] == 'F'
                    && bytes[4] == '-';
        }

        if ("png".equals(extension)) {

            return (bytes[0] & 0xFF) == 0x89
                    && bytes[1] == 'P'
                    && bytes[2] == 'N'
                    && bytes[3] == 'G';
        }

        // JPEG

        return (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF;
    }

    private void deleteStoredFile(String path) {

        if (path == null) {
            return;
        }

        try {
            Files.deleteIfExists(Path.of(path));
        } catch (IOException ignored) {
            // File cleanup failure does not replace original error.
        }
    }
}
