import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  BilanAscRequest,
  BilanVisiteAsc,
  ConseilEducatifPublic,
  RendezVousAsc,
} from '../models/asc.models';

@Injectable({ providedIn: 'root' })
export class AscApiService {
  private readonly http = inject(HttpClient);
  private readonly rendezvousBase = `${environment.apiBaseUrl}/api/v1/rendezvous`;
  private readonly conseilsBase = `${environment.apiBaseUrl}/api/v1/conseils-educatifs`;

  listerNonJointes(cspsId: number): Observable<RendezVousAsc[]> {
    const params = new HttpParams().set('cspsId', cspsId);
    return this.http.get<RendezVousAsc[]>(`${this.rendezvousBase}/asc/non-jointes`, { params });
  }

  transmettreNonJointes(
    cspsId: number
  ): Observable<{ cspsId: number; dossiersTransmis: number }> {
    const params = new HttpParams().set('cspsId', cspsId);
    return this.http.post<{ cspsId: number; dossiersTransmis: number }>(
      `${this.rendezvousBase}/asc/transmettre`,
      {},
      { params }
    );
  }

  enregistrerBilan(rendezVousId: number, payload: BilanAscRequest): Observable<BilanVisiteAsc> {
    return this.http.post<BilanVisiteAsc>(
      `${this.rendezvousBase}/${rendezVousId}/bilan`,
      payload
    );
  }

  /**
   * Lecture seule stricte : ne retourne que les conseils publiés et validés.
   */
  listerConseilsPublies(): Observable<ConseilEducatifPublic[]> {
    return this.http
      .get<ConseilEducatifPublic[]>(this.conseilsBase)
      .pipe(map((items) => items.filter((item) => item.publie)));
  }
}
