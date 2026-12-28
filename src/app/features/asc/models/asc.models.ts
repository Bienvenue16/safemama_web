export type StatutVisiteAsc = 'EN_ATTENTE' | 'INFORMEE_DOMICILE' | 'INTROUVABLE';

export interface RendezVousAsc {
  id: number;
  dossierSuiviId: number;
  cspsId: number;
  patienteId: number;
  nourrissonId: number | null;
  typeRendezVous: string;
  typeVaccin: string | null;
  dateHeurePrevue: string;
  statutContact: string;
  statutConfirmation: string;
  dateConfirmation: string | null;
  dateRattrapageProposee: string | null;
  alerteImmunite: boolean;
  transmisAsc: boolean;
  dateTransmissionAsc: string | null;
}

export interface BilanAscRequest {
  ascId: number | null;
  statutVisite: StatutVisiteAsc;
  observations: string;
}

export interface BilanVisiteAsc {
  id: number;
  rendezVousId: number;
  ascId: number;
  statutVisite: StatutVisiteAsc;
  observations: string | null;
  dateEnregistrement: string;
}

export interface ConseilEducatifPublic {
  id: string;
  titre: string;
  contenu: string;
  categorie: string;
  referenceSource: string | null;
  publie: boolean;
  medecinAuteurId: number | null;
  datePublication: string | null;
}

export const STATUT_VISITE_LABELS: Record<StatutVisiteAsc, string> = {
  EN_ATTENTE: 'En attente de visite',
  INFORMEE_DOMICILE: 'Informée à domicile',
  INTROUVABLE: 'Patiente introuvable',
};
