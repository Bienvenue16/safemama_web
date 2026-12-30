import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ChatbotResponseDTO, HistoriqueItemDTO } from '../models/patiente.models';

/** Clé de stockage local de la session chatbot (pour l'historique 03-07). */
const SESSION_KEY = 'safemama_chat_session';

/**
 * Chatbot éducatif patiente — Module 5 (/api/v1/chatbot).
 * POST /messages            → réponse RAG + coupe-circuit CRITIQUE/MODEREE
 * GET /historique?sessionId → historique d'une session
 *
 * La session courante est persistée en sessionStorage pour que la
 * page Historique (03-07) puisse interroger le backend avec le même
 * identifiant.
 */
@Injectable({ providedIn: 'root' })
export class ChatbotService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/api/v1/chatbot`;

  getSessionId(): string {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  }

  resetSession(): string {
    const id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  }

  envoyerMessage(prompt: string): Observable<ChatbotResponseDTO> {
    const sessionId = this.getSessionId();
    return this.http.post<ChatbotResponseDTO>(`${this.apiUrl}/messages`, {
      prompt: prompt.trim(),
      sessionId,
    });
  }

  historique(sessionId?: string): Observable<HistoriqueItemDTO[]> {
    const id = sessionId ?? this.getSessionId();
    return this.http.get<HistoriqueItemDTO[]>(`${this.apiUrl}/historique`, {
      params: { sessionId: id },
    });
  }
}
