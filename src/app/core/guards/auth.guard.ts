import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Protège les routes nécessitant une session authentifiée.
 * Force le passage par /changer-mot-de-passe lorsque le compte impose un premier changement.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    const isCentreArea =
      state.url.startsWith('/admin') || state.url.startsWith('/agent');
    const loginPath = isCentreArea ? '/connexion-centre' : '/connexion';

    return router.createUrlTree([loginPath], {
      queryParams: { redirect: state.url },
    });
  }

  if (
    authService.mustChangePassword() &&
    !state.url.startsWith('/changer-mot-de-passe')
  ) {
    return router.createUrlTree(['/changer-mot-de-passe']);
  }

  return true;
};
