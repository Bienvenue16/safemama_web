/**
 * Modèles d'authentification et d'erreur alignés 1:1 avec safemama-api (Module 1).
 */

export type Role = 'PATIENTE' | 'AGENT_SANTE' | 'ASC' | 'ADMIN';

export interface UserProfile {
  id: number;
  nom: string;
  prenom: string;
  numeroTelephone: string;
  email: string | null;
  role: Role;
  fonction: string | null;
  village: string | null;
  cspsId: number | null;
  cspsNom: string | null;
  actif: boolean;
  doitChangerMotDePasse: boolean;
  derniereConnexion: string | null;
}

export interface LoginRequest {
  identifiant: string;
  motDePasse: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  utilisateur: UserProfile;
}

export interface ChangePasswordRequest {
  ancienMotDePasse: string;
  nouveauMotDePasse: string;
}

export interface ResetPasswordRequest {
  identifiant: string;
}

export interface ResetPasswordConfirmRequest {
  token: string;
  nouveauMotDePasse: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  path: string;
  fieldErrors: Record<string, string> | null;
}

export const ROLE_LABELS: Record<Role, string> = {
  PATIENTE: 'Patiente',
  ASC: 'Agent de santé communautaire',
  AGENT_SANTE: 'Agent de santé',
  ADMIN: 'Administrateur',
};

export const ROLE_SHORT_LABELS: Record<Role, string> = {
  PATIENTE: 'Patiente',
  ASC: 'ASC',
  AGENT_SANTE: 'Agent de santé',
  ADMIN: 'Admin',
};

/**
 * Retourne la route d'accueil par défaut d'un utilisateur selon son rôle serveur.
 */
export function getDefaultRouteForRole(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'AGENT_SANTE':
      return '/agent';
    case 'ASC':
      return '/asc';
    case 'PATIENTE':
      return '/patiente';
  }
}

/**
 * Retourne l'écran de connexion adapté au contexte d'un rôle.
 */
export function getLoginRouteForRole(role: Role | null): string {
  if (role === 'ADMIN' || role === 'AGENT_SANTE') {
    return '/connexion-centre';
  }
  return '/connexion';
}
