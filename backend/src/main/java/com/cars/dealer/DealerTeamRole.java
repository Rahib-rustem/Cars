package com.cars.dealer;

/** A person's role in a salon. OWNER is `dealers.user_id`; MANAGER/STAFF are `dealer_operators` rows. */
public enum DealerTeamRole {
    OWNER,
    MANAGER,
    STAFF
}
