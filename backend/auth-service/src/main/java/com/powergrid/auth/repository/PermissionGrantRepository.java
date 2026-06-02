package com.powergrid.auth.repository;

import com.powergrid.auth.model.PermissionGrant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PermissionGrantRepository extends JpaRepository<PermissionGrant, UUID> {
    List<PermissionGrant> findAllByOrderByModuleAscPermissionKeyAscRoleNameAsc();

    Optional<PermissionGrant> findByPermissionKeyAndRoleName(String permissionKey, String roleName);

    long count();
}
