package com.cars.dealer;

import com.cars.car.Car;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

/**
 * Who may act for a salon, and what they may do (2026-11-05, dealer teams). The owner is
 * `dealers.user_id`; MANAGER / STAFF are active `dealer_operators`. Checked from the database on
 * every request — a removed member loses access on their next call, whatever their token says.
 */
@Service
@RequiredArgsConstructor
public class DealerAccessService {

    private final DealerRepository dealerRepository;
    private final DealerOperatorRepository operatorRepository;

    /** The user's role in this salon, if any. */
    @Transactional(readOnly = true)
    public Optional<DealerTeamRole> roleIn(Dealer dealer, Long userId) {
        if (dealer == null || userId == null) {
            return Optional.empty();
        }
        if (dealer.getUser() != null && userId.equals(dealer.getUser().getId())) {
            return Optional.of(DealerTeamRole.OWNER);
        }
        return operatorRepository.findByDealerIdAndUserIdAndStatus(dealer.getId(), userId, DealerOperator.Status.ACTIVE)
                .map(DealerOperator::getRole);
    }

    /** The salon the user works in, if they may do {@code permission} there; 403 otherwise. */
    @Transactional(readOnly = true)
    public Dealer require(Long userId, DealerPermission permission) {
        Dealer dealer = dealerRepository.findByUserId(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "userId", userId));
        if (isBlocked(dealer)) {
            throw ApiErrors.forbidden(ErrorCode.DEALER_DISABLED);
        }
        if (!permission.allows(roleIn(dealer, userId).orElse(null))) {
            throw ApiErrors.forbidden(ErrorCode.DEALER_PERMISSION_DENIED);
        }
        return dealer;
    }

    /** A listing's owner, or — for a salon listing — any member of that salon's team. */
    @Transactional(readOnly = true)
    public boolean canWorkOn(Car car, Long userId) {
        if (car == null || userId == null) {
            return false;
        }
        if (car.getDealer() != null && isBlocked(car.getDealer())) {
            return false;
        }
        if (car.isOwnedBy(userId)) {
            return true;
        }
        return car.getDealer() != null && roleIn(car.getDealer(), userId).isPresent();
    }

    /**
     * An admin blocked the salon's owner account (`disableDealer` / user disable). The owner is
     * signed out by that, but before 2026-11-14 the team kept working for the salon — creating,
     * editing and bumping its listings. Now nobody acts for a blocked salon.
     */
    private static boolean isBlocked(Dealer dealer) {
        return dealer.getUser() != null && !dealer.getUser().isEnabled();
    }

    /** Like {@link #canWorkOn}, but for actions the role must be allowed (e.g. delete = MANAGE). */
    @Transactional(readOnly = true)
    public boolean canDo(Car car, Long userId, DealerPermission permission) {
        if (car == null || userId == null) {
            return false;
        }
        if (car.getDealer() == null) {
            return car.isOwnedBy(userId);
        }
        if (isBlocked(car.getDealer())) {
            return false;
        }
        return permission.allows(roleIn(car.getDealer(), userId).orElse(null));
    }
}
