import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Role, UserProfile } from '../../../core/models/auth.models';
import { PagedModel } from '../../../core/models/pagination.models';
import {
  ChatbotStats,
  CreateCompteRequest,
  Csps,
  CspsRequest,
  JournalAcces,
  MessageEducatif,
  MessageEducatifRequest,
  RegleCalendrier,
  RegleCalendrierRequest,
  StatistiquesGenerales,
  UpdateCompteRequest,
} from '../models/admin.models';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly adminBase = `${environment.apiBaseUrl}/api/v1/admin`;
  private readonly chatbotBase = `${environment.apiBaseUrl}/api/v1/chatbot`;
  private readonly conseilsBase = `${environment.apiBaseUrl}/api/v1/conseils-educatifs`;

  // --- Statistiques (06-01) ---
  consulterStatistiques(
    cspsId?: number | null,
    debutIso?: string | null,
    finIso?: string | null
  ): Observable<StatistiquesGenerales> {
    let params = new HttpParams();
    if (cspsId !== null && cspsId !== undefined) {
      params = params.set('cspsId', cspsId);
    }
    if (debutIso) {
      params = params.set('debut', debutIso);
    }
    if (finIso) {
      params = params.set('fin', finIso);
    }
    return this.http.get<StatistiquesGenerales>(`${this.adminBase}/statistiques`, { params });
  }

  consulterChatbotStats(): Observable<ChatbotStats> {
    return this.http.get<ChatbotStats>(`${this.chatbotBase}/stats`);
  }

  // --- Comptes utilisateurs (06-02) ---
  listerComptes(role?: Role | null, cspsId?: number | null): Observable<UserProfile[]> {
    let params = new HttpParams();
    if (role) {
      params = params.set('role', role);
    }
    if (cspsId !== null && cspsId !== undefined) {
      params = params.set('cspsId', cspsId);
    }
    return this.http.get<UserProfile[]>(`${this.adminBase}/comptes`, { params });
  }

  creerCompte(payload: CreateCompteRequest): Observable<UserProfile> {
    return this.http.post<UserProfile>(`${this.adminBase}/comptes`, payload);
  }

  modifierCompte(id: number, payload: UpdateCompteRequest): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.adminBase}/comptes/${id}`, payload);
  }

  desactiverCompte(id: number): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.adminBase}/comptes/${id}/desactiver`, {});
  }

  reactiverCompte(id: number): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.adminBase}/comptes/${id}/reactiver`, {});
  }

  // --- CSPS (06-03) ---
  listerCsps(actifsUniquement = false): Observable<Csps[]> {
    const params = new HttpParams().set('actifsUniquement', actifsUniquement);
    return this.http.get<Csps[]>(`${this.adminBase}/csps`, { params });
  }

  creerCsps(payload: CspsRequest): Observable<Csps> {
    return this.http.post<Csps>(`${this.adminBase}/csps`, payload);
  }

  modifierCsps(id: number, payload: CspsRequest): Observable<Csps> {
    return this.http.put<Csps>(`${this.adminBase}/csps/${id}`, payload);
  }

  desactiverCsps(id: number): Observable<Csps> {
    return this.http.patch<Csps>(`${this.adminBase}/csps/${id}/desactiver`, {});
  }

  reactiverCsps(id: number): Observable<Csps> {
    return this.http.patch<Csps>(`${this.adminBase}/csps/${id}/reactiver`, {});
  }

  // --- Règles calendrier (06-04) ---
  consulterRegleActive(): Observable<RegleCalendrier> {
    return this.http.get<RegleCalendrier>(`${this.adminBase}/regles-calendrier/active`);
  }

  listerHistoriqueRegles(): Observable<RegleCalendrier[]> {
    return this.http.get<RegleCalendrier[]>(`${this.adminBase}/regles-calendrier/historique`);
  }

  mettreAJourRegles(payload: RegleCalendrierRequest): Observable<RegleCalendrier> {
    return this.http.put<RegleCalendrier>(`${this.adminBase}/regles-calendrier`, payload);
  }

  // --- Journal des accès (06-05) ---
  consulterJournaux(
    utilisateurId?: number | null,
    page = 0,
    size = 20
  ): Observable<PagedModel<JournalAcces>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (utilisateurId !== null && utilisateurId !== undefined) {
      params = params.set('utilisateurId', utilisateurId);
    }
    return this.http.get<PagedModel<JournalAcces>>(`${this.adminBase}/journaux-acces`, { params });
  }

  // --- Modération des conseils éducatifs (06-06) ---
  listerConseils(): Observable<MessageEducatif[]> {
    return this.http.get<MessageEducatif[]>(this.conseilsBase);
  }

  creerConseil(payload: MessageEducatifRequest): Observable<MessageEducatif> {
    return this.http.post<MessageEducatif>(this.conseilsBase, payload);
  }

  mettreAJourConseil(id: string, payload: MessageEducatifRequest): Observable<MessageEducatif> {
    return this.http.put<MessageEducatif>(`${this.conseilsBase}/${id}`, payload);
  }

  supprimerConseil(id: string): Observable<void> {
    return this.http.delete<void>(`${this.conseilsBase}/${id}`);
  }
}
