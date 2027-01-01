import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiErrorResponse,
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  ResetPasswordConfirmRequest,
  ResetPasswordRequest,
  ResetPasswordResponse,
  Role,
  UserProfile,
  getLoginRouteForRole,
} from '../models/auth.models';

const TOKEN_STORAGE_KEY = 'safemama_access_token';
const USER_STORAGE_KEY = 'safemama_current_user';

export interface ParsedApiError {
  status: number;
  message: string;
  fieldErrors: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly authUrl = `${environment.apiBaseUrl}/api/v1/auth`;

  private readonly _token = signal<string | null>(null);
  private readonly _currentUser = signal<UserProfile | null>(null);

  readonly token = this._token.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();

  readonly isAuthenticated = computed(
    () => this._token() !== null && this._currentUser() !== null
  );
  readonly userRole = computed<Role | null>(() => this._currentUser()?.role ?? null);
  readonly mustChangePassword = computed<boolean>(
    () => this._currentUser()?.doitChangerMotDePasse ?? false
  );
  readonly fullName = computed<string>(() => {
    const user = this._currentUser();
    return user ? `${user.prenom} ${user.nom}`.trim() : '';
  });
  readonly initials = computed<string>(() => {
    const user = this._currentUser();
    if (!user) {
      return 'SM';
    }
    const first = user.prenom?.trim().charAt(0) ?? '';
    const last = user.nom?.trim().charAt(0) ?? '';
    return `${first}${last}`.toUpperCase() || 'SM';
  });

  constructor() {
    this.restoreSession();
  }

  login(payload: LoginRequest, rememberMe = true): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authUrl}/login`, payload).pipe(
      tap((response) => {
        this.persistSession(response.accessToken, response.utilisateur, rememberMe);
      })
    );
  }

  refreshProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.authUrl}/me`).pipe(
      tap((user) => {
        this._currentUser.set(user);
        this.updateStoredUser(user);
      })
    );
  }

  changePassword(payload: ChangePasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.authUrl}/change-password`, payload);
  }

  requestPasswordReset(payload: ResetPasswordRequest): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>(
      `${this.authUrl}/reset-password/request`,
      payload
    );
  }

  confirmPasswordReset(
    payload: ResetPasswordConfirmRequest
  ): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>(
      `${this.authUrl}/reset-password/confirm`,
      payload
    );
  }

  logout(redirectTo?: string): void {
    const role = this.userRole();
    const targetRoute = redirectTo ?? getLoginRouteForRole(role);
    const hasToken = this._token() !== null;

    if (!hasToken) {
      this.clearSession();
      void this.router.navigateByUrl(targetRoute);
      return;
    }

    this.http
      .post<void>(`${this.authUrl}/logout`, {})
      .pipe(
        catchError(() => of(undefined)),
        finalize(() => {
          this.clearSession();
          void this.router.navigateByUrl(targetRoute);
        })
      )
      .subscribe();
  }

  clearSession(): void {
    this._token.set(null);
    this._currentUser.set(null);
    this.safeRemoveStorage(localStorage, TOKEN_STORAGE_KEY);
    this.safeRemoveStorage(localStorage, USER_STORAGE_KEY);
    this.safeRemoveStorage(sessionStorage, TOKEN_STORAGE_KEY);
    this.safeRemoveStorage(sessionStorage, USER_STORAGE_KEY);
  }

  hasAnyRole(roles: readonly Role[]): boolean {
    const role = this.userRole();
    return role !== null && roles.includes(role);
  }

  parseError(error: unknown): ParsedApiError {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return {
          status: 0,
          message:
            "Impossible de joindre le serveur SafeMama. Vérifiez votre connexion réseau ou que l'API est démarrée.",
          fieldErrors: {},
        };
      }

      const body = error.error as Partial<ApiErrorResponse> | null;
      const fieldErrors = body?.fieldErrors ?? {};
      const backendMessage = typeof body?.message === 'string' && body.message.trim().length > 0
        ? body.message.trim()
        : null;

      if (backendMessage) {
        return { status: error.status, message: backendMessage, fieldErrors };
      }

      switch (error.status) {
        case 401:
          return {
            status: 401,
            message: 'Identifiant ou mot de passe incorrect.',
            fieldErrors,
          };
        case 403:
          return {
            status: 403,
            message: 'Accès refusé ou compte désactivé. Contactez votre administrateur.',
            fieldErrors,
          };
        case 423:
          return {
            status: 423,
            message: 'Compte temporairement verrouillé après plusieurs tentatives échouées. Réessayez plus tard.',
            fieldErrors,
          };
        default:
          return {
            status: error.status,
            message: 'Une erreur inattendue est survenue. Veuillez réessayer.',
            fieldErrors,
          };
      }
    }

    return {
      status: -1,
      message: 'Une erreur inattendue est survenue.',
      fieldErrors: {},
    };
  }

  private persistSession(token: string, user: UserProfile, rememberMe: boolean): void {
    this.clearSession();
    this._token.set(token);
    this._currentUser.set(user);

    const target = rememberMe ? localStorage : sessionStorage;
    this.safeSetStorage(target, TOKEN_STORAGE_KEY, token);
    this.safeSetStorage(target, USER_STORAGE_KEY, JSON.stringify(user));
  }

  private updateStoredUser(user: UserProfile): void {
    if (this.safeGetStorage(localStorage, TOKEN_STORAGE_KEY)) {
      this.safeSetStorage(localStorage, USER_STORAGE_KEY, JSON.stringify(user));
    } else if (this.safeGetStorage(sessionStorage, TOKEN_STORAGE_KEY)) {
      this.safeSetStorage(sessionStorage, USER_STORAGE_KEY, JSON.stringify(user));
    }
  }

  private restoreSession(): void {
    const token =
      this.safeGetStorage(localStorage, TOKEN_STORAGE_KEY) ??
      this.safeGetStorage(sessionStorage, TOKEN_STORAGE_KEY);
    const rawUser =
      this.safeGetStorage(localStorage, USER_STORAGE_KEY) ??
      this.safeGetStorage(sessionStorage, USER_STORAGE_KEY);

    if (!token || !rawUser || this.isJwtExpired(token)) {
      this.clearSession();
      return;
    }

    try {
      const user = JSON.parse(rawUser) as UserProfile;
      if (user && typeof user.id === 'number' && typeof user.role === 'string') {
        this._token.set(token);
        this._currentUser.set(user);
      } else {
        this.clearSession();
      }
    } catch {
      this.clearSession();
    }
  }

  private isJwtExpired(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return true;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { exp?: number };
      if (typeof payload.exp !== 'number') {
        return false;
      }
      return payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  private safeGetStorage(storage: Storage, key: string): string | null {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  private safeSetStorage(storage: Storage, key: string, value: string): void {
    try {
      storage.setItem(key, value);
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }

  private safeRemoveStorage(storage: Storage, key: string): void {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}
