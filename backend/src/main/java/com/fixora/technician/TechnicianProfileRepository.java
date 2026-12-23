package com.fixora.technician;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TechnicianProfileRepository
        extends JpaRepository<TechnicianProfile, Long> {

    Optional<TechnicianProfile> findByUserId(Long userId);

    boolean existsByUserId(Long userId);
}