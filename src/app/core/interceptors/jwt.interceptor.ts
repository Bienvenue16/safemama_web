import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { getLoginRouteForRole } from '../models/auth.models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Intercepteur JWT :
 * - Injecte Authorization: Bearer <token> uniquement sur les appels API SafeMama.
 * - Sur 401 (hors login/logout), purge la session, avertit l'utilisateur et redirige vers la connexion.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toastService = inject(ToastService);
  const router = inject(Router);

  const isApiRequest =
    req.url.startsWith('/api/') ||
    (environment.apiBaseUrl.length > 0 && req.url.startsWith(environment.apiBaseUrl));

  const token = authService.token();
  const isPublicAuthRequest =
    req.url.includes('/api/v1/auth/login') ||
    req.url.includes('/api/v1/auth/reset-password/');

  const requestToSend =
    isApiRequest && token && !isPublicAuthRequest
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(requestToSend).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isApiRequest &&
        !isPublicAuthRequest &&
        !req.url.includes('/api/v1/auth/logout')
      ) {
        const loginRoute = getLoginRouteForRole(authService.userRole());
        const wasAuthenticated = authService.isAuthenticated();
        authService.clearSession();

        if (wasAuthenticated) {
          toastService.warning(
            'Votre session a expiré ou a été révoquée. Veuillez vous reconnecter.',
            'Session expirée'
          );
        }

        if (!router.url.startsWith('/connexion')) {
          void router.navigateByUrl(loginRoute);
        }
      }

      return throwError(() => error);
    })
  );
};
