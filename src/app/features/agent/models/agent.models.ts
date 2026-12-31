/**
 * Modèles de l'espace Agent de santé (05-01 à 05-06) — couches Feature.
 *
 * Convention de routes (user 2026-12-28) : Module 2 sans /v1
 * (`/api/patientes` + `/api/suivi`). Côté backend réel, les routes
 * `/api/v1/...` sont montées ; le service renvoie des données
 * d'exemple **étiquetées `demo`** tant que ces écrans ne sont pas
 * branchés à l'API ( scaffold ).
 */

/** DTO miroir de `MessageEducatifDTO` du backend (05-04 Assistant éditorial). */
export interface MessageEducatifDTO {
  id: string;
  titre: string;
  contenu: string;
  categorie: string;
  referenceSource: string | null;
  publie: boolean;
  medecinAuteurId: number | null;
  datePublication: string | null;
  auteurNom: string | null;
  auteurFonction: string | null;
}

/** Miroir de `RendezVousListItemDTO` du backend. */
export interface RendezVousListItemDTO {
  id: number;
  patienteId: number;
  patientePrenom: string | null;
  patienteNom: string | null;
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

/** Miroir de `PatienteListeResponse` du backend. */
export interface PatienteListeResponse {
  id: number;
  nom: string;
  prenom: string;
  age: number | null;
  village: string;
  adresse: string | null;
  numeroTelephone: string;
  profilAlphabetisation: ProfilAlphabetisation | null;
  statutMaternite: StatutMaternite | null;
  canalCommunicationPrefere: CanalCommunication | null;
  canalConsultation: CanalConsultation | null;
  cspsId: number | null;
  nomCsps: string | null;
  consentementDate: string | null;
  createdAt: string | null;
  derniereConsultationDate: string | null;
  nombreConsultations: number;
}

/** DTO miroir de `DossierSuiviResponse` du backend (05-03 Fiche patiente). */
export interface DossierSuiviDTO {
  id: number;
  patienteId: number;
  dateCreation: string;
  typeDateReference: string;
  dateReference: string | null;
  dateDernieresRegles: string | null;
  datePrevueAccouchement: string | null;
  createdAt: string;
  updatedAt: string;
}

/** DTO miroir de `ConsultationResponse` du backend. */
export interface ConsultationDTO {
  id: number;
  dossierId: number;
  dateConsultation: string;
  typeConsultation: string;
  observations: string | null;
  professionnelId: number | null;
  createdAt: string;
}

export type GraviteConseil = 'NORMALE' | 'MODEREE' | 'CRITIQUE';

export interface PatienteSummary {
  id: number;
  /** Créée ce session directement depuis l'écran (badge « Nouvelle »). */
  isNew?: boolean;
  prenom: string;
  nom: string;
  age: number;
  village: string;
  tel: string;
  cspsNom: string;
  /** Statut maternité réelle du backend (ENCEINTE / ALLAITANTE). */
  statutMaternite: StatutMaternite | null;
  /** Dernière consultation enregistrée (date ISO, null si aucune). */
  derniereConsultationDate: string | null;
  /** Nombre de consultations enregistrées (réel, via dossier). */
  nombreConsultations: number;
  /** true uniquement pour les données d'exemple balisées — jamais pour les données backend réelles. */
  demo: boolean;
}

export interface PatienteConsultation {
  date: string;
  type: 'CPN 1' | 'CPN 2' | 'CPN 3' | 'CPN 4' | 'CPN 5';
  statutNote: string;
  demo: boolean;
}

export interface PatienteDetail extends PatienteSummary {
  /** Dossier de suivi réel (backend) — null si indisponible. */
  dossier?: DossierSuiviDTO | null;
  /** Semaines de grossesse calculées à partir du dossier — null si indisponibles. */
  semaines: number | null;
  /** Type de grossesse — NON fourni par le backend → toujours null. */
  typeGrossesse: string | null;
  /** Date de début du suivi (dossier réel). */
  dateDebut: string | null;
  /** true si un dossier existe et révèle des retards — false autrement. */
  semainesAlerte: boolean;
  consultationsRecentes: PatienteConsultation[];
  demo: boolean;
}

export interface Conseil {
  id: string;
  titre: string;
  categorie: 'Allaitement' | 'Grossesse' | 'Nutrition' | 'Vaccination' | string;
  source: string;
  publie: boolean;
  medecinAuteur: string;
  /** Fonction de l'auteur (ex. Sage-femme) — non fournie → null. */
  auteurFonction: string | null;
  datePublication: string;
  demo: boolean;
}

export interface RendezVous {
  id: string;
  patiente: {
    prenom: string;
    nom: string;
    /** Non fourni par le backend — null. */
    semaines: number | null;
  };
  /** Type de rendez-vous backend (CPN / VACCINATION / RATTRAPAGE). */
  type: string;
  typeVaccin: string | null;
  dateHeure: string;
  statut: 'confirme' | 'present' | 'rattrapage' | 'absent' | 'en-attente';
  notes: string | null;
  demo: boolean;
}

/** Dashboard AGENT_SANTE — miroir de `AgentDashboardResponse` du backend. */
export interface DashboardData {
  patientesSuivies: number;
  consultationsAujourdHui: number;
  conseilsPublies: number;
  consultationsDuJour: DashboardConsultation[];
  alertesRecentes: DashboardAlerte[];
}

export interface DashboardKpis {
  patientes: { value: number; delta: string };
  consultes: { value: number; delta: string };
  brouillons: { value: number; delta: string };
  publie: { value: number; delta: string };
}

export interface DashboardConsultation {
  id: number;
  prenom: string;
  nom: string;
  type: string;
  note: string | null;
  heure: string | null;
}

export interface DashboardAlerte {
  rendezVousId: number;
  prenom: string;
  nom: string;
  gravite: 'CRITIQUE' | 'MODEREE';
  resume: string;
  heure: string;
}

/* ------------------------------------------------------------------
 * Types réalignés sur les records backend safemama-api (records).
 * ------------------------------------------------------------------ */

export type CategorieEcheance = 'CPN' | 'VAT' | 'PEV';
export type StatutEcheance = 'A_VENIR' | 'EN_RETARD' | 'REALISEE' | 'ANNULEE';
export type TypeDateReference = 'DERNIERES_REGLES' | 'DATE_PREVUE_ACCOUCHEMENT' | 'NAISSANCE_BEBE';
export type SexeNourrisson = 'FEMININ' | 'MASCULIN';
export type LienDeParente = 'MARI' | 'MERE' | 'PERE' | 'SOEUR' | 'FRERE' | 'AUTRE';
export type ProfilAlphabetisation = 'LETTREE' | 'ILLETTREE';
export type StatutMaternite = 'ENCEINTE' | 'ALLAITANTE';
export type CanalCommunication = 'SMS' | 'APPEL' | 'ESPACE_WEB';
export type CanalConsultation = 'PRESENTIEL_CSPS' | 'SUIVI_COMMUNAUTAIRE';
export type TypeConsultation = 'CPN' | 'VACCINATION' | 'POSTNATALE' | 'AUTRE';

/** Miroir de `EcheanceSuiviResponse` (backend record). */
export interface EcheanceSuiviResponse {
  id: number;
  dossierId: number;
  nourrissonId: number | null;
  categorie: CategorieEcheance;
  code: string;
  dateDebut: string | null;
  dateFin: string | null;
  statut: StatutEcheance;
  dateRealisation: string | null;
}

/** Miroir de `VaccinationResponse` (backend record). */
export interface VaccinationResponse {
  id: number;
  echeanceId: number;
  codeEcheance: string;
  categorie: CategorieEcheance;
  dateAdministration: string;
  numeroLot: string | null;
  professionnelId: number | null;
  professionnelNom: string | null;
  professionnelPrenom: string | null;
  observations: string | null;
  createdAt: string;
}

/** Miroir de `NourrissonResponse` (backend record). */
export interface NourrissonResponse {
  id: number;
  mereId: number;
  nom: string;
  sexe: SexeNourrisson;
  poids: number | null;
  dateNaissance: string;
  createdAt: string;
}

/** Miroir de `NourrissonRapportResponse` (backend record). */
export interface NourrissonRapportResponse {
  nourrisson: NourrissonResponse;
  calendrierPev: EcheanceSuiviResponse[];
  vaccinationsPev: VaccinationResponse[];
}

/** Miroir de `RapportDossierSuiviResponse` (backend record). */
export interface RapportDossierSuiviResponse {
  dossier: DossierSuiviDTO;
  consultations: ConsultationDTO[];
  echeances: EcheanceSuiviResponse[];
  vaccinations: VaccinationResponse[];
  nourrissons: NourrissonRapportResponse[];
}

/** Miroir de `GroupeVaccinalResume` (backend record). */
export interface GroupeVaccinalResume {
  typeVaccin: string | null;
  effectifEligible: number;
  effectifConfirme: number;
  minimumFlacon: number;
  flaconOptimise: boolean;
  messageAlerte: string;
}

/** Miroir de `PatienteResponse` (backend record). */
export interface PatienteResponse {
  id: number;
  nom: string;
  prenom: string;
  age: number;
  village: string;
  adresse: string | null;
  numeroTelephone: string;
  profilAlphabetisation: ProfilAlphabetisation;
  statutMaternite: StatutMaternite;
  canalCommunicationPrefere: CanalCommunication;
  canalConsultation: CanalConsultation;
  cspsId: number | null;
  nomCsps: string | null;
  consentementDate: string | null;
  createdAt: string;
}

/** Payload de création — `CreatePatienteRequest` (backend record). */
export interface CreatePatientePayload {
  nom: string;
  prenom: string;
  age: number;
  village: string;
  adresse: string | null;
  profilAlphabetisation: ProfilAlphabetisation;
  statutMaternite: StatutMaternite;
  canalCommunicationPrefere: CanalCommunication;
  canalConsultation: CanalConsultation;
  numeroTelephone: string;
  consentement: boolean;
  cspsId?: number | null;
  accompagnant?: {
    nom: string;
    prenom: string;
    numeroTelephone: string;
    lienDeParente: LienDeParente;
  } | null;
}

export interface CreateNourrissonPayload {
  nom: string;
  sexe: SexeNourrisson;
  poids?: number | null;
  dateNaissance: string;
}

export interface EnregistrerVaccinationPayload {
  dateAdministration: string;
  numeroLot?: string | null;
  observations?: string | null;
}

export interface RecordConsultationPayload {
  dateConsultation: string;
  typeConsultation: TypeConsultation;
  echeanceId?: number | null;
  observations?: string | null;
}

export interface AddCpnSupplementairePayload {
  code: string;
  datePrevue: string;
}

export interface CreateDossierSuiviPayload {
  typeDateReference: TypeDateReference;
  dateReference: string;
}

/**
 * Rendez-vous non jointe ASC — miroir de l'entité backend `RendezVous`
 * (aucun DTO d'export dédié côté backend). Suffisant pour exposer
 * id / date / statuts au frontend.
 */
export interface RendezVousNonJointe {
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
