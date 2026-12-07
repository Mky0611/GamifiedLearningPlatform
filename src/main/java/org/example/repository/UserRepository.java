package org.example.repository;

import jakarta.persistence.LockModeType;
import org.example.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    @Query("""
            select u
            from User u
            where lower(u.username) = lower(:keyword)
               or lower(u.email) = lower(:keyword)
            """)
    Optional<User> findByUsernameOrEmail(@Param("keyword") String keyword);

    List<User> findTop8ByStatusOrderByXpTotalDesc(String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.userId = :userId")
    Optional<User> findByIdForUpdate(@Param("userId") Long userId);

    @Query("SELECT u.status FROM User u WHERE u.userId = :userId")
    Optional<String> findStatusByUserId(@Param("userId") Long userId);

    @Query("SELECT r.code FROM User u JOIN u.role r WHERE u.userId = :userId")
    Optional<String> findRoleCodeByUserId(@Param("userId") Long userId);
}
