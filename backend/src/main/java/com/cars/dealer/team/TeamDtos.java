package com.cars.dealer.team;

import com.cars.dealer.DealerTeamRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;

/** Request/response shapes of the dealer team API. */
public final class TeamDtos {

    private TeamDtos() {
    }

    public record TeamInviteRequest(@NotBlank String phone, @NotNull DealerTeamRole role) {
    }

    public record TeamRoleChangeRequest(@NotNull DealerTeamRole role) {
    }

    public record TeamMember(Long userId, String name, String phone, DealerTeamRole role, LocalDateTime joinedAt) {
    }

    public record TeamInvitation(Long id, String phone, DealerTeamRole role, boolean smsSent, LocalDateTime expiresAt,
                             LocalDateTime createdAt) {
    }

    /** The salon's team as seen by one of its people: {@code myRole} drives which buttons they get. */
    public record DealerTeam(DealerTeamRole myRole, int maxMembers, List<TeamMember> members, List<TeamInvitation> invitations) {
    }

    /** An invitation waiting for the signed-in user (matched by their phone). */
    public record MyTeamInvitation(Long id, Long dealerId, String salonName, DealerTeamRole role, LocalDateTime expiresAt) {
    }
}
