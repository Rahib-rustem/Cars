package com.cars.admin;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.List;

@Aspect
@Component
@RequiredArgsConstructor
public class PermissionAspect {

    private final AdminPermissionService adminPermissionService;

    @Before("@annotation(requirePermission)")
    public void checkPermission(RequirePermission requirePermission) {
        User user = currentUser();
        if (adminPermissionService.isSuperAdmin(user.getId())) {
            return;
        }
        List<String> perms = adminPermissionService.getPermissions(user);
        if (adminPermissionService.hasPermissionKey(perms, requirePermission.value())) {
            return;
        }
        throw ApiErrors.forbidden();
    }

    private User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof User user)) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        return user;
    }
}
