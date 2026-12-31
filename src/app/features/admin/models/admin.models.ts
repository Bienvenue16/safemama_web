import { Role } from '../../../core/models/auth.models';

export interface Csps {
  id: number;
  nom: string;
  localite: string;
  actif: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CspsRequest {
  nom: string;
  localite: string;
}

export interface CreateCompteRequest {
  nom: string;
  prenom: string;
  numeroTelephone: string;
  email: string | null;
  motDePasseInitial: string;
  role: Role;
  fonction: string | null;
  village: string | null;
  cspsId: number | null;
}

export interface UpdateCompteRequest {
  nom: string;
  prenom: string;
  numeroTelephone: string;
  email: string | null;
  fonction: string | null;
  village: string | null;
  cspsId: number | null;
}

export interface RegleCalendrier {
  id: number;
  version: number;
  nombreCpn: number;
  nombreCpnCles: number;
  intervalleCpnJours: number;
  intervalleCpnCleJours: number;
  delaiRattrapageMemeMoisJours: number;
  delaiRattrapageHorsMoisJours: number;
  seuilAlerteRetardJours: number;
  description: string | null;
  actif: boolean;
  modifieParId: number | null;
  modifieParNomComplet: string;
  createdAt: string;
}

export interface RegleCalendrierRequest {
  nombreCpn: number;
  nombreCpnCles: number;
  intervalleCpnJours: number;
  intervalleCpnCleJours: number;
  delaiRattrapageMemeMoisJours: number;
  delaiRattrapageHorsMoisJours: number;
  seuilAlerteRetardJours: number;
  description: string | null;
}

export interface StatistiquesGenerales {
  cspsId: number | null;
  periodeDebut: string | null;
  periodeFin: string | null;
  nombreCspsActifs: number;
  nombrePatientesInscrites: number;
  nombreAgentsSanteActifs: number;
  nombreAscActifs: number;
  nombreRendezVous: number;
  tauxPresencePourcent: number;
}

export interface ChatbotStats {
  totalSessions: number;
  totalMessages: number;
  totalOrientationsCsps: number;
  tauxOrientationCsps: number;
  repartitionGravite: Record<string, number>;
  themesFrequents: Record<string, number>;
}

export type TypeEvenementAcces =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILURE'
  | 'LOGIN_BLOCKED'
  | 'LOGOUT'
  | 'PASSWORD_CHANGED'
  | 'ACCOUNT_CREATED'
  | 'ACCOUNT_UPDATED'
  | 'ACCOUNT_DISABLED'
  | 'ACCOUNT_REACTIVATED'
  | 'CSPS_CREATED'
  | 'CSPS_UPDATED'
  | 'CSPS_DISABLED'
  | 'CSPS_REACTIVATED'
  | 'CALENDAR_RULES_UPDATED'
  | 'COMMUNICATION_PROGRAMMED'
  | 'PROVIDER_FALLBACK_TRIGGERED'
  | 'PROVIDER_INCIDENT_RESOLVED'
  | 'CRITICAL_ALERT_CALL_TRIGGERED'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_RESET_COMPLETED';

export interface JournalAcces {
  id: number;
  utilisateurId: number | null;
  identifiantTente: string | null;
  typeEvenement: TypeEvenementAcces;
  succes: boolean;
  adresseIp: string | null;
  details: string | null;
  dateEvenement: string;
}

export interface MessageEducatif {
  id: string;
  titre: string;
  contenu: string;
  categorie: string;
  referenceSource: string | null;
  publie: boolean;
  medecinAuteurId: number | null;
  datePublication: string | null;
}

export interface MessageEducatifRequest {
  id?: string | null;
  titre: string;
  contenu: string;
  categorie: string;
  referenceSource: string;
  publie: boolean;
}

export const TYPE_EVENEMENT_LABELS: Record<TypeEvenementAcces, string> = {
  LOGIN_SUCCESS: 'Connexion réussie',
  LOGIN_FAILURE: 'Échec de connexion',
  LOGIN_BLOCKED: 'Compte verrouillé',
  LOGOUT: 'Déconnexion',
  PASSWORD_CHANGED: 'Mot de passe modifié',
  ACCOUNT_CREATED: 'Compte créé',
  ACCOUNT_UPDATED: 'Compte modifié',
  ACCOUNT_DISABLED: 'Compte désactivé',
  ACCOUNT_REACTIVATED: 'Compte réactivé',
  CSPS_CREATED: 'CSPS créé',
  CSPS_UPDATED: 'CSPS modifié',
  CSPS_DISABLED: 'CSPS désactivé',
  CSPS_REACTIVATED: 'CSPS réactivé',
  CALENDAR_RULES_UPDATED: 'Règles calendrier mises à jour',
  COMMUNICATION_PROGRAMMED: 'Chaîne de rappel programmée',
  PROVIDER_FALLBACK_TRIGGERED: 'Basculement secours SMS',
  PROVIDER_INCIDENT_RESOLVED: 'Incident fournisseur résolu',
  CRITICAL_ALERT_CALL_TRIGGERED: 'Appel alerte critique',
  PASSWORD_RESET_REQUESTED: 'Demande de réinitialisation de mot de passe',
  PASSWORD_RESET_COMPLETED: 'Réinitialisation de mot de passe terminée',
};

export const CATEGORIES_CONSEILS = [
  'Allaitement',
  'Grossesse',
  'Nutrition',
  'Vaccination',
  'Post-partum',
  'Hygiène',
] as const;
