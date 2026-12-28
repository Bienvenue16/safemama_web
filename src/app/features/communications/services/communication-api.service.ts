import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PagedModel } from '../../../core/models/pagination.models';
import {
  AlerteCritiqueAppelRequest,
  ExecutionLotResponse,
  IncidentFournisseurResponse,
  ProgrammerChaineRappelRequest,
  ProgrammerChaineRappelResponse,
  RappelResponse,
  RetourAppelVocalRequest,
  SimulerPanneFournisseurRequest,
  StatutExecutionRappel,
  SuiviCommunicationsAdminResponse,
} from '../models/communication.models';

@Injectable({ providedIn: 'root' })
export class CommunicationApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/v1/communications`;
  private readonly adminBaseUrl = `${environment.apiBaseUrl}/api/v1/admin/communications`;

  listerRappels(options: {
    cspsId?: number | null;
    statut?: StatutExecutionRappel | null;
    rendezVousId?: number | null;
    page?: number;
    size?: number;
  }): Observable<PagedModel<RappelResponse>> {
    let params = new HttpParams()
      .set('page', options.page ?? 0)
      .set('size', options.size ?? 15);

    if (options.cspsId !== null && options.cspsId !== undefined) {
      params = params.set('cspsId', options.cspsId);
    }
    if (options.statut) {
      params = params.set('statut', options.statut);
    }
    if (options.rendezVousId !== null && options.rendezVousId !== undefined) {
      params = params.set('rendezVousId', options.rendezVousId);
    }

    return this.http.get<PagedModel<RappelResponse>>(`${this.baseUrl}/rappels`, { params });
  }

  programmerChaine(
    payload: ProgrammerChaineRappelRequest
  ): Observable<ProgrammerChaineRappelResponse> {
    return this.http.post<ProgrammerChaineRappelResponse>(
      `${this.baseUrl}/chaines-rappel`,
      payload
    );
  }

  executerFile(): Observable<ExecutionLotResponse> {
    return this.http.post<ExecutionLotResponse>(`${this.baseUrl}/executer-file`, {});
  }

  relancerRappel(id: number): Observable<RappelResponse> {
    return this.http.post<RappelResponse>(`${this.baseUrl}/rappels/${id}/relancer`, {});
  }

  enregistrerRetourAppel(
    id: number,
    payload: RetourAppelVocalRequest
  ): Observable<RappelResponse> {
    return this.http.post<RappelResponse>(
      `${this.baseUrl}/rappels/${id}/retour-appel`,
      payload
    );
  }

  annulerPourRendezVous(rendezVousId: number): Observable<{ rappelsAnnules: number }> {
    return this.http.patch<{ rappelsAnnules: number }>(
      `${this.baseUrl}/rendez-vous/${rendezVousId}/annuler`,
      {}
    );
  }

  declencherAlerteCritique(payload: AlerteCritiqueAppelRequest): Observable<RappelResponse> {
    return this.http.post<RappelResponse>(
      `${this.baseUrl}/alertes-critiques/appel`,
      payload
    );
  }

  // --- Supervision Admin (ADM-06) ---
  consulterSuiviAdmin(
    cspsId?: number | null,
    debutIso?: string | null,
    finIso?: string | null
  ): Observable<SuiviCommunicationsAdminResponse> {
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
    return this.http.get<SuiviCommunicationsAdminResponse>(`${this.adminBaseUrl}/suivi`, {
      params,
    });
  }

  resoudreIncident(id: number): Observable<IncidentFournisseurResponse> {
    return this.http.patch<IncidentFournisseurResponse>(
      `${this.adminBaseUrl}/incidents/${id}/resoudre`,
      {}
    );
  }

  simulerPanne(payload: SimulerPanneFournisseurRequest): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(
      `${this.adminBaseUrl}/simulation-panne`,
      payload
    );
  }
}
