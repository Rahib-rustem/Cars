package com.cars.dealer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DealerBrandAuthorizationRepository extends JpaRepository<DealerBrandAuthorization, Long> {

    List<DealerBrandAuthorization> findByDealerIdOrderByMakeAsc(Long dealerId);

    Optional<DealerBrandAuthorization> findByDealerIdAndMakeIgnoreCaseAndAuthorizationType(
            Long dealerId,
            String make,
            DealerBrandAuthorizationType authorizationType
    );

    boolean existsByDealerIdAndMakeIgnoreCaseAndStatus(
            Long dealerId,
            String make,
            DealerBrandAuthorizationStatus status
    );

    boolean existsByDealerIdAndMakeIgnoreCaseAndAuthorizationTypeAndStatus(
            Long dealerId,
            String make,
            DealerBrandAuthorizationType authorizationType,
            DealerBrandAuthorizationStatus status
    );

    boolean existsByDealerIdAndAuthorizationTypeAndStatus(
            Long dealerId,
            DealerBrandAuthorizationType authorizationType,
            DealerBrandAuthorizationStatus status
    );
}
