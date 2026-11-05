package com.cars.dealer.team;

import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Dealer team — the salon's side under /api/dashboard/team, the invitee's under /api/team. */
@RestController
@RequiredArgsConstructor
public class TeamController {

    private final TeamService teamService;

    @GetMapping("/api/dashboard/team")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<TeamDtos.DealerTeam> team(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(teamService.team(user.getId()));
    }

    @PostMapping("/api/dashboard/team/invitations")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<TeamDtos.TeamInvitation> invite(@AuthenticationPrincipal User user,
                                                      @Valid @RequestBody TeamDtos.TeamInviteRequest request) {
        return ResponseEntity.ok(teamService.invite(user.getId(), request.phone(), request.role()));
    }

    @PostMapping("/api/dashboard/team/invitations/{id}/resend")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<TeamDtos.TeamInvitation> resend(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ResponseEntity.ok(teamService.resend(user.getId(), id));
    }

    @DeleteMapping("/api/dashboard/team/invitations/{id}")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Void> cancel(@AuthenticationPrincipal User user, @PathVariable Long id) {
        teamService.cancelInvitation(user.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/api/dashboard/team/members/{userId}")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<TeamDtos.TeamMember> changeRole(@AuthenticationPrincipal User user, @PathVariable Long userId,
                                                      @Valid @RequestBody TeamDtos.TeamRoleChangeRequest request) {
        return ResponseEntity.ok(teamService.changeRole(user.getId(), userId, request.role()));
    }

    /** Remove a member — or, with one's own id, leave the team. */
    @DeleteMapping("/api/dashboard/team/members/{userId}")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Void> remove(@AuthenticationPrincipal User user, @PathVariable Long userId) {
        teamService.remove(user.getId(), userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/team/invitations")
    public ResponseEntity<List<TeamDtos.MyTeamInvitation>> myInvitations(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(teamService.myInvitations(user));
    }

    @PostMapping("/api/team/invitations/{id}/accept")
    public ResponseEntity<TeamDtos.MyTeamInvitation> accept(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return ResponseEntity.ok(teamService.accept(user, id));
    }

    @PostMapping("/api/team/invitations/{id}/decline")
    public ResponseEntity<Void> decline(@AuthenticationPrincipal User user, @PathVariable Long id) {
        teamService.decline(user, id);
        return ResponseEntity.noContent().build();
    }
}
