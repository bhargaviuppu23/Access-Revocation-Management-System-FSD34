package com.accessrevocation.repository;

import com.accessrevocation.entity.User;
import com.accessrevocation.enums.AccessStatus;
import com.accessrevocation.enums.Role;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    long countByAccessStatus(AccessStatus accessStatus);

    long countByRole(Role role);

    List<User> findAllByOrderByCreatedAtDesc();
}
