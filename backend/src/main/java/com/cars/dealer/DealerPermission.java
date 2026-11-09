package com.cars.dealer;

import java.util.EnumSet;
import java.util.Set;

/** What a team role may do in its salon — one matrix, checked server-side on every request. */
public enum DealerPermission {
    /** Create / edit / bump / mark sold; reply to inquiries, set stage and note; see analytics. */
    WORK(EnumSet.allOf(DealerTeamRole.class)),
    /** Delete listings, bulk actions, bulk import, manage reply templates, edit the salon profile. */
    MANAGE(EnumSet.of(DealerTeamRole.OWNER, DealerTeamRole.MANAGER)),
    /** Invite / remove STAFF. */
    TEAM_STAFF(EnumSet.of(DealerTeamRole.OWNER, DealerTeamRole.MANAGER)),
    /** Invite / remove MANAGER, change roles. */
    TEAM_MANAGERS(EnumSet.of(DealerTeamRole.OWNER)),
    /** Take the salon offline. */
    OWN(EnumSet.of(DealerTeamRole.OWNER));

    private final Set<DealerTeamRole> roles;

    DealerPermission(Set<DealerTeamRole> roles) {
        this.roles = roles;
    }

    public boolean allows(DealerTeamRole role) {
        return role != null && roles.contains(role);
    }
}
