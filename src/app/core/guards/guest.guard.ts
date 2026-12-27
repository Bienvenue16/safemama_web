import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { getDefaultRouteForRole } from '../models/auth.models';
import { AuthService } from '../services/auth.service';

/**
 * Redirige un utilisateur déjà connecté hors des écrans publics d'accueil/connexion.
 */
export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return true;
  }

  if (authService.mustChangePassword()) {
    return router.createUrlTree(['/changer-mot-de-passe']);
  }

  const role = authService.userRole();
  return role ? router.createUrlTree([getDefaultRouteForRole(role)]) : true;
};
