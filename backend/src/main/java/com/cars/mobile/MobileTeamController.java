package com.cars.mobile;

import com.cars.config.MobileOpenApiConfig;
import com.cars.dealer.team.TeamDtos;
import com.cars.dealer.team.TeamService;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Mirrors {@link com.cars.dealer.team.TeamController} under the Bearer namespace — same service. */
@RestController
@RequestMapping("/api/mobile/v1")
@RequiredArgsConstructor
@Tag(name = "Mobile team", description = "Dealer team: members, invitations, accepting an invitation")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileTeamController {

    private final TeamService teamService;

    @GetMapping("/dashboard/team")
    public ResponseEntity<TeamDtos.DealerTeam> team(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(teamService.team(user.getId()));
    }

    @PostMapping("/dashboard/team/invitations")
    public ResponseEntity<TeamDtos.TeamInvitation> invite(@AuthenticationPrincipal User user,
                                                      @Valid @RequestBody TeamDtos.TeamInviteRequest request) {
        return ResponseEntity.ok(teamService.invite(user.getId(), request.phone(), request.role()));
    }

    @PostMapping("/dashboard/team/invitations/{id}/resend")
    public ResponseEntity<TeamDtos.TeamInvitation> resendInvitation(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ResponseEntity.ok(teamService.resend(user.getId(), id));
    }

    @DeleteMapping("/dashboard/team/invitations/{id}")
    public ResponseEntity<Void> cancelInvitation(@AuthenticationPrincipal User user, @PathVariable Long id) {
        teamService.cancelInvitation(user.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/dashboard/team/members/{userId}")
    public ResponseEntity<TeamDtos.TeamMember> changeMemberRole(@AuthenticationPrincipal User user, @PathVariable Long userId,
                                                            @Valid @RequestBody TeamDtos.TeamRoleChangeRequest request) {
        return ResponseEntity.ok(teamService.changeRole(user.getId(), userId, request.role()));
    }

    @DeleteMapping("/dashboard/team/members/{userId}")
    public ResponseEntity<Void> removeMember(@AuthenticationPrincipal User user, @PathVariable Long userId) {
        teamService.remove(user.getId(), userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/team/invitations")
    public ResponseEntity<List<TeamDtos.MyTeamInvitation>> myInvitations(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(teamService.myInvitations(user));
    }

    @PostMapping("/team/invitations/{id}/accept")
    public ResponseEntity<TeamDtos.MyTeamInvitation> acceptInvitation(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ResponseEntity.ok(teamService.accept(user, id));
    }

    @PostMapping("/team/invitations/{id}/decline")
    public ResponseEntity<Void> declineInvitation(@AuthenticationPrincipal User user, @PathVariable Long id) {
        teamService.decline(user, id);
        return ResponseEntity.noContent().build();
    }
}
