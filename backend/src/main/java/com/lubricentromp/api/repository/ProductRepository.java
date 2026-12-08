package com.lubricentromp.api.repository;

import com.lubricentromp.api.entity.Product;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.category
            WHERE p.active = true
            ORDER BY CASE WHEN p.sortOrder IS NULL THEN 1 ELSE 0 END ASC,
                     p.sortOrder ASC,
                     p.name ASC
            """)
    List<Product> findActiveOrdered();

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.category
            WHERE p.active = true
              AND (
                LOWER(REPLACE(REPLACE(p.name, '-', ''), ' ', '')) LIKE LOWER(CONCAT('%', :term, '%'))
                OR LOWER(REPLACE(REPLACE(COALESCE(p.code, ''), '-', ''), ' ', '')) LIKE LOWER(CONCAT('%', :term, '%'))
                OR LOWER(REPLACE(REPLACE(COALESCE(p.brand, ''), '-', ''), ' ', '')) LIKE LOWER(CONCAT('%', :term, '%'))
              )
            ORDER BY CASE WHEN p.sortOrder IS NULL THEN 1 ELSE 0 END ASC,
                     p.sortOrder ASC,
                     p.name ASC
            """)
    List<Product> searchActiveByTerm(@Param("term") String term);

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.category
            WHERE p.active = true
              AND p.category.name <> :excludedCategoryName
              AND (p.localStock + p.warehouseStock) <= p.minStock
            ORDER BY p.category.name ASC,
                     CASE WHEN p.sortOrder IS NULL THEN 1 ELSE 0 END ASC,
                     p.sortOrder ASC,
                     p.name ASC
            """)
    List<Product> findLowStockProducts(@Param("excludedCategoryName") String excludedCategoryName);

    @Query("SELECT COALESCE(MAX(p.sortOrder), 0) FROM Product p")
    int findMaxSortOrder();

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.category
            WHERE p.id IN :ids
            """)
    List<Product> findAllByIdWithCategory(@Param("ids") List<Long> ids);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);
}
