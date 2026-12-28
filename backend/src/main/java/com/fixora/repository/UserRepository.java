package com.fixora.repository;

import com.fixora.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findLockedById(Long id);

    // Find user by email
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // Case-sensitive username search
    Optional<User> findByUsername(String username);

    // Case-insensitive check for duplicate registration
    boolean existsByUsernameIgnoreCase(String username);
}
