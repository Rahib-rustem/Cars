package com.cars.dealer.team;

import com.cars.common.ApiErrors;
import com.cars.common.AzPhone;
import com.cars.common.ErrorCode;
import com.cars.common.ratelimit.RateLimitStore;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerAccessService;
import com.cars.dealer.DealerInvitation;
import com.cars.dealer.DealerInvitationRepository;
import com.cars.dealer.DealerOperator;
import com.cars.dealer.DealerOperatorRepository;
import com.cars.dealer.DealerPermission;
import com.cars.dealer.DealerRepository;
import com.cars.dealer.DealerTeamRole;
import com.cars.notification.NotificationService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

/**
 * A salon's team (2026-11-05): the owner (`dealers.user_id`) brings in MANAGERs and STAFF by phone
 * number; the invitee signs in with OTP and accepts. Rules: owner + at most {@link #MAX_MEMBERS}
 * (members and open invitations together); one salon per person; an invitation lives 7 days and a
 * new one to the same number replaces it; a MANAGER handles STAFF only; the owner cannot be removed
 * or invited. Removing a member takes their salon access away on their next request.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TeamService {

    public static final int MAX_MEMBERS = 10;
    static final Duration INVITATION_LIFETIME = Duration.ofDays(7);
    static final int INVITATION_SMS_PER_DAY = 20;

    private final DealerRepository dealerRepository;
    private final DealerOperatorRepository operatorRepository;
    private final DealerInvitationRepository invitationRepository;
    private final DealerAccessService access;
    private final UserRepository userRepository;
    private final TeamInvitationSms sms;
    private final NotificationService notificationService;
    private final RateLimitStore rateLimitStore;

    // ─── the salon's side ───────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public TeamDtos.DealerTeam team(Long userId) {
        Dealer dealer = access.require(userId, DealerPermission.WORK);
        DealerTeamRole myRole = access.roleIn(dealer, userId).orElseThrow();
        LocalDateTime now = LocalDateTime.now();
        User owner = dealer.getUser();
        List<TeamDtos.TeamMember> members = new ArrayList<>();
        members.add(new TeamDtos.TeamMember(owner.getId(), name(owner), owner.getPhone(), DealerTeamRole.OWNER, dealer.getCreatedAt()));
        operatorRepository.findByDealerIdAndStatusOrderByCreatedAtAsc(dealer.getId(), DealerOperator.Status.ACTIVE)
                .forEach(o -> members.add(new TeamDtos.TeamMember(o.getUser().getId(), name(o.getUser()), o.getUser().getPhone(),
                        o.getRole(), o.getCreatedAt())));
        List<TeamDtos.TeamInvitation> invitations = myRole == DealerTeamRole.STAFF ? List.of()
                : invitationRepository.findByDealerIdAndStatusOrderByCreatedAtDesc(dealer.getId(), DealerInvitation.Status.PENDING)
                        .stream().filter(i -> i.isOpen(now)).map(TeamService::toDto).toList();
        return new TeamDtos.DealerTeam(myRole, MAX_MEMBERS, members, invitations);
    }

    @Transactional
    public TeamDtos.TeamInvitation invite(Long userId, String rawPhone, DealerTeamRole role) {
        if (role == DealerTeamRole.OWNER) {
            throw ApiErrors.badRequest(ErrorCode.DEALER_PERMISSION_DENIED);
        }
        Dealer dealer = access.require(userId, role == DealerTeamRole.MANAGER ? DealerPermission.TEAM_MANAGERS : DealerPermission.TEAM_STAFF);
        String phone = AzPhone.normalize(rawPhone);
        if (phone == null || !phone.matches("^\\+994\\d{9}$")) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_PHONE);
        }
        if (phone.equals(dealer.getUser().getPhone())) {
            throw ApiErrors.badRequest(ErrorCode.TEAM_CANNOT_INVITE_SELF);
        }
        userRepository.findByPhone(phone)
                .flatMap(u -> operatorRepository.findByDealerIdAndUserIdAndStatus(dealer.getId(), u.getId(), DealerOperator.Status.ACTIVE))
                .ifPresent(o -> {
                    throw ApiErrors.conflict(ErrorCode.TEAM_ALREADY_MEMBER);
                });
        LocalDateTime now = LocalDateTime.now();
        // A new invitation to the same number replaces the open one (does not count twice).
        invitationRepository.findByDealerIdAndPhoneAndStatus(dealer.getId(), phone, DealerInvitation.Status.PENDING)
                .ifPresent(old -> {
                    old.setStatus(DealerInvitation.Status.REVOKED);
                    invitationRepository.saveAndFlush(old);
                });
        long taken = operatorRepository.countByDealerIdAndStatus(dealer.getId(), DealerOperator.Status.ACTIVE)
                + invitationRepository.countByDealerIdAndStatusAndExpiresAtAfter(dealer.getId(), DealerInvitation.Status.PENDING, now);
        if (taken >= MAX_MEMBERS) {
            throw ApiErrors.conflict(ErrorCode.TEAM_LIMIT_REACHED);
        }
        String limitKey = "rl:team-invite:" + dealer.getId();
        if (rateLimitStore.getCount(limitKey, Duration.ofDays(1)) >= INVITATION_SMS_PER_DAY) {
            throw ApiErrors.tooManyRequests(ErrorCode.TEAM_INVITATION_RATE_LIMIT);
        }
        DealerInvitation invitation = invitationRepository.save(DealerInvitation.builder()
                .dealer(dealer)
                .phone(phone)
                .role(role)
                .status(DealerInvitation.Status.PENDING)
                .invitedBy(userId)
                .expiresAt(now.plus(INVITATION_LIFETIME))
                .build());
        deliver(invitation, limitKey);
        return toDto(invitation);
    }

    @Transactional
    public TeamDtos.TeamInvitation resend(Long userId, Long invitationId) {
        DealerInvitation invitation = ownInvitation(userId, invitationId);
        deliver(invitation, "rl:team-invite:" + invitation.getDealer().getId());
        return toDto(invitation);
    }

    @Transactional
    public void cancelInvitation(Long userId, Long invitationId) {
        DealerInvitation invitation = ownInvitation(userId, invitationId);
        invitation.setStatus(DealerInvitation.Status.REVOKED);
        invitationRepository.save(invitation);
    }

    @Transactional
    public TeamDtos.TeamMember changeRole(Long userId, Long memberUserId, DealerTeamRole role) {
        if (role == DealerTeamRole.OWNER) {
            throw ApiErrors.badRequest(ErrorCode.DEALER_PERMISSION_DENIED);
        }
        Dealer dealer = access.require(userId, DealerPermission.TEAM_MANAGERS);
        DealerOperator member = activeMember(dealer, memberUserId);
        member.setRole(role);
        operatorRepository.save(member);
        return new TeamDtos.TeamMember(member.getUser().getId(), name(member.getUser()), member.getUser().getPhone(), role, member.getCreatedAt());
    }

    /** Owner removes anyone but themselves; a manager removes STAFF only; a member may leave. */
    @Transactional
    public void remove(Long userId, Long memberUserId) {
        Dealer dealer;
        DealerOperator member;
        if (userId.equals(memberUserId)) {
            dealer = access.require(userId, DealerPermission.WORK);
            if (access.roleIn(dealer, userId).orElse(null) == DealerTeamRole.OWNER) {
                throw ApiErrors.badRequest(ErrorCode.DEALER_PERMISSION_DENIED);
            }
            member = activeMember(dealer, memberUserId);
        } else {
            dealer = access.require(userId, DealerPermission.TEAM_STAFF);
            member = activeMember(dealer, memberUserId);
            if (member.getRole() == DealerTeamRole.MANAGER && !DealerPermission.TEAM_MANAGERS.allows(access.roleIn(dealer, userId).orElse(null))) {
                throw ApiErrors.forbidden(ErrorCode.DEALER_PERMISSION_DENIED);
            }
        }
        member.setStatus(DealerOperator.Status.REVOKED);
        member.setRevokedAt(LocalDateTime.now());
        operatorRepository.save(member);
        User user = member.getUser();
        if (user.getRole() == Role.DEALER && dealerRepository.findOwnedByUserId(user.getId()).isEmpty()) {
            user.setRole(Role.BUYER);
            userRepository.save(user);
        }
    }

    // ─── the invitee's side ─────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<TeamDtos.MyTeamInvitation> myInvitations(User user) {
        if (user.getPhone() == null) {
            return List.of();
        }
        return invitationRepository.findByPhoneAndStatusAndExpiresAtAfterOrderByCreatedAtDesc(
                        AzPhone.normalize(user.getPhone()), DealerInvitation.Status.PENDING, LocalDateTime.now())
                .stream()
                .map(i -> new TeamDtos.MyTeamInvitation(i.getId(), i.getDealer().getId(), i.getDealer().getCompanyName(),
                        i.getRole(), i.getExpiresAt()))
                .toList();
    }

    @Transactional
    public TeamDtos.MyTeamInvitation accept(User user, Long invitationId) {
        DealerInvitation invitation = addressedTo(user, invitationId);
        if (dealerRepository.findByUserId(user.getId()).isPresent()) {
            throw ApiErrors.conflict(ErrorCode.TEAM_ALREADY_IN_OTHER_SALON);
        }
        operatorRepository.save(DealerOperator.builder()
                .dealer(invitation.getDealer())
                .user(user)
                .role(invitation.getRole())
                .status(DealerOperator.Status.ACTIVE)
                .invitedBy(invitation.getInvitedBy())
                .build());
        invitation.setStatus(DealerInvitation.Status.ACCEPTED);
        invitationRepository.save(invitation);
        if (user.getRole() == Role.BUYER) {
            User fresh = userRepository.findById(user.getId()).orElseThrow();
            fresh.setRole(Role.DEALER);
            userRepository.save(fresh);
        }
        return new TeamDtos.MyTeamInvitation(invitation.getId(), invitation.getDealer().getId(),
                invitation.getDealer().getCompanyName(), invitation.getRole(), invitation.getExpiresAt());
    }

    @Transactional
    public void decline(User user, Long invitationId) {
        DealerInvitation invitation = addressedTo(user, invitationId);
        invitation.setStatus(DealerInvitation.Status.DECLINED);
        invitationRepository.save(invitation);
    }

    // ─── helpers ────────────────────────────────────────────────────────────

    private void deliver(DealerInvitation invitation, String limitKey) {
        rateLimitStore.increment(limitKey, Duration.ofDays(1));
        invitation.setSmsSent(sms.send(invitation.getPhone(), invitation.getDealer().getCompanyName()));
        invitationRepository.save(invitation);
        // Already has an account → also an in-app / push notice that opens the invitation.
        userRepository.findByPhone(invitation.getPhone()).ifPresent(u -> {
            try {
                notificationService.teamInvitation(u.getId(), invitation.getDealer().getCompanyName(), invitation.getId());
            } catch (RuntimeException e) {
                log.warn("Team invitation notice to user {} failed", u.getId(), e);
            }
        });
    }

    private DealerInvitation ownInvitation(Long userId, Long invitationId) {
        Dealer dealer = access.require(userId, DealerPermission.TEAM_STAFF);
        DealerInvitation invitation = invitationRepository.findById(invitationId)
                .filter(i -> i.getDealer().getId().equals(dealer.getId()) && i.isOpen(LocalDateTime.now()))
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.TEAM_INVITATION_NOT_FOUND));
        if (invitation.getRole() == DealerTeamRole.MANAGER
                && !DealerPermission.TEAM_MANAGERS.allows(access.roleIn(dealer, userId).orElse(null))) {
            throw ApiErrors.forbidden(ErrorCode.DEALER_PERMISSION_DENIED);
        }
        return invitation;
    }

    private DealerInvitation addressedTo(User user, Long invitationId) {
        String phone = user.getPhone() == null ? null : AzPhone.normalize(user.getPhone());
        return invitationRepository.findById(invitationId)
                .filter(i -> i.getPhone().equals(phone) && i.isOpen(LocalDateTime.now()))
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.TEAM_INVITATION_NOT_FOUND));
    }

    private DealerOperator activeMember(Dealer dealer, Long memberUserId) {
        return operatorRepository.findByDealerIdAndUserIdAndStatus(dealer.getId(), memberUserId, DealerOperator.Status.ACTIVE)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.TEAM_MEMBER_NOT_FOUND));
    }

    private static TeamDtos.TeamInvitation toDto(DealerInvitation i) {
        return new TeamDtos.TeamInvitation(i.getId(), i.getPhone(), i.getRole(), i.isSmsSent(), i.getExpiresAt(), i.getCreatedAt());
    }

    private static String name(User u) {
        String n = Stream.of(u.getFirstName(), u.getLastName()).filter(s -> s != null && !s.isBlank())
                .reduce((a, b) -> a + " " + b).orElse("");
        return n.isBlank() ? u.getPhone() : n;
    }
}
