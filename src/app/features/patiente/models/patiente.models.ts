/**
 * Modèles du module Patiente (03-01 à 03-09) — couches Feature.
 *
 * Alignés sur le backend `safemama-api` (Module 5 - Chatbot RAG & Conseils),
 * DTOs réels : /api/v1/chatbot/messages, /api/v1/chatbot/historique.
 */

/** Énumération miroir du DTO `NiveauGravite` du backend. */
export type NiveauGravite = 'AUCUN' | 'FAIBLE' | 'MODEREE' | 'CRITIQUE';

export interface ChatbotResponseDTO {
  messageId: string;
  sessionId: string;
  reponse: string;
  graviteDetectee: NiveauGravite;
  orientationProfessionnel: boolean;
  informationDisponible: boolean;
  references: string[];
  dateCreation: string;
}

/** DTO miroir de `HistoriqueItemDTO` du backend (historique d'une session). */
export interface HistoriqueItemDTO {
  messageId: string;
  prompt: string;
  reponse: string;
  graviteDetectee: NiveauGravite;
  orientationProfessionnel: boolean;
  dateCreation: string;
}

export interface ChatTurn {
  prompt: string;
  reponse: string;
  graviteDetectee: NiveauGravite;
  orientationProfessionnel: boolean;
  informationDisponible: boolean;
  references: string[];
  dateCreation: string;
  messageId?: string;
}

export interface ConseilEducatif {
  id: string;
  titre: string;
  categorie: 'Allaitement' | 'Grossesse' | 'Nutrition' | 'Vaccination' | string;
  source: string;
  publie: boolean;
  datePublication: string;
  contenu: string[];
  validateur: string;
  validateurRole: string;
  /** true quand la réponse vient d'un fallback — jamais pour les données réelles. */
  demo: boolean;
}

export interface SessionHistoriqueItem {
  titre: string;
  resume: string;
  datetime: string;
  alerteCsps: boolean;
  demo?: boolean;
}
