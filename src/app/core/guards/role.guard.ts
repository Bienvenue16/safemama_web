import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role, getDefaultRouteForRole } from '../models/auth.models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Contrôle d'accès par rôle (RBAC) sur les routes Angular.
 */
export function roleGuard(...allowedRoles: Role[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const toastService = inject(ToastService);

    const role = authService.userRole();
    if (!role) {
      return router.createUrlTree(['/connexion']);
    }

    if (allowedRoles.includes(role)) {
      return true;
    }

    toastService.warning(
      "Vous n'avez pas les permissions nécessaires pour accéder à cette section.",
      'Accès restreint'
    );
    return router.createUrlTree([getDefaultRouteForRole(role)]);
  };
}
