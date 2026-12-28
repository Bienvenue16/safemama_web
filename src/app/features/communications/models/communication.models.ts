export type TypeRappel = 'SMS' | 'APPEL_VOCAL';
export type TypeDestinataire = 'PATIENTE' | 'ACCOMPAGNANT';
export type StatutExecutionRappel = 'PROGRAMME' | 'EN_COURS' | 'ENVOYE' | 'ECHEC' | 'ANNULE';
export type FournisseurCommunication =
  | 'ORANGE_SMS'
  | 'BBG_SMS'
  | 'PLIVO_VOICE'
  | 'MOCK_SMS'
  | 'MOCK_VOICE';
export type MotifAppel = 'CONFIRMATION_RDV' | 'RELANCE_ACCOMPAGNANT' | 'ALERTE_CRITIQUE';
export type ResultatAppel =
  | 'EN_ATTENTE'
  | 'CONFIRME'
  | 'REFUSE'
  | 'NON_REPONDU'
  | 'ACCOMPAGNANT_INFORME'
  | 'ECHEC_TECHNIQUE';

export interface RappelResponse {
  id: number;
  typeRappel: TypeRappel;
  rendezVousId: number | null;
  patienteId: number | null;
  cspsId: number | null;
  rappelParentId: number | null;
  typeDestinataire: TypeDestinataire;
  destinataireNom: string | null;
  destinataireTelephone: string;
  dateProgrammation: string;
  dateDeclenchement: string | null;
  statutExecution: StatutExecutionRappel;
  fournisseurUtilise: FournisseurCommunication | null;
  basculementSecours: boolean;
  referenceExterne: string | null;
  nombreTentatives: number;
  maxTentatives: number;
  prochaineTentative: string | null;
  derniereErreur: string | null;
  expediteur: string | null;
  contenuSms: string | null;
  motifAppel: MotifAppel | null;
  scriptVocal: string | null;
  resultatAppel: ResultatAppel | null;
  toucheDtmf: string | null;
  accompagnantNom: string | null;
  accompagnantTelephone: string | null;
  escaladeEffectuee: boolean;
  createdAt: string;
}

export interface ProgrammerChaineRappelRequest {
  rendezVousId: number;
  patienteId: number | null;
  cspsId: number;
  nomCsps: string;
  dateRendezVous: string;
  heureRendezVous: string;
  documentsAApporter: string | null;
  patienteNom: string | null;
  patienteTelephone: string;
  accompagnantNom: string | null;
  accompagnantTelephone: string | null;
  dateEnvoiSms: string | null;
  dateAppelConfirmation: string | null;
  inclureAppelVocal: boolean;
  notifierAccompagnantDesLeDepart: boolean;
  contenuSmsPersonnalise: string | null;
  maxTentatives: number;
}

export interface ProgrammerChaineRappelResponse {
  sms: RappelResponse;
  appelPatiente: RappelResponse | null;
  appelAccompagnant: RappelResponse | null;
}

export interface ExecutionLotResponse {
  traites: number;
  envoyes: number;
  echoues: number;
  reportesHorsPlage: number;
  enAttenteParent: number;
}

export interface RetourAppelVocalRequest {
  referenceExterne: string | null;
  toucheDtmf: string | null;
  repondu: boolean;
}

export interface AlerteCritiqueAppelRequest {
  patienteId: number | null;
  cspsId: number | null;
  nomCsps: string | null;
  patienteNom: string | null;
  patienteTelephone: string;
  accompagnantNom: string | null;
  accompagnantTelephone: string | null;
  executerImmediatement: boolean;
}

export interface StatutFournisseurResponse {
  fournisseur: FournisseurCommunication;
  actif: boolean;
  secours: boolean;
  incidentOuvert: boolean;
  panneSimulee: boolean;
}

export interface IncidentFournisseurResponse {
  id: number;
  fournisseurPrincipal: FournisseurCommunication;
  fournisseurSecours: FournisseurCommunication | null;
  rappelId: number | null;
  basculementReussi: boolean;
  messageErreur: string;
  resolu: boolean;
  dateIncident: string;
  dateResolution: string | null;
}

export interface SuiviCommunicationsAdminResponse {
  modeExecution: string;
  programmes: number;
  enCours: number;
  envoyes: number;
  echecs: number;
  annules: number;
  total: number;
  envoisOrangeSms: number;
  envoisBbgSms: number;
  envoisPlivoVoice: number;
  basculementsSecours: number;
  incidentsNonResolus: number;
  alerteIncidentFournisseur: boolean;
  fournisseurs: StatutFournisseurResponse[];
  derniersIncidents: IncidentFournisseurResponse[];
}

export interface SimulerPanneFournisseurRequest {
  fournisseur: FournisseurCommunication;
  panneActive: boolean;
}

export const STATUT_RAPPEL_LABELS: Record<StatutExecutionRappel, string> = {
  PROGRAMME: 'Programmé',
  EN_COURS: 'En cours',
  ENVOYE: 'Envoyé',
  ECHEC: 'Échec',
  ANNULE: 'Annulé',
};

export const FOURNISSEUR_LABELS: Record<FournisseurCommunication, string> = {
  ORANGE_SMS: 'Orange SMS',
  BBG_SMS: 'BBG SMS (secours)',
  PLIVO_VOICE: 'Plivo Vocal',
  MOCK_SMS: 'Simulateur SMS',
  MOCK_VOICE: 'Simulateur Vocal',
};

export const RESULTAT_APPEL_LABELS: Record<ResultatAppel, string> = {
  EN_ATTENTE: 'En attente DTMF',
  CONFIRME: 'Confirmé (touche 1)',
  REFUSE: 'Indisponible (touche 2)',
  NON_REPONDU: 'Non répondu',
  ACCOMPAGNANT_INFORME: 'Accompagnant informé',
  ECHEC_TECHNIQUE: 'Échec technique',
};
