import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of, catchError, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  PatienteSummary,
  PatienteDetail,
  Conseil,
  RendezVous,
  DossierSuiviDTO,
  ConsultationDTO,
  EcheanceSuiviResponse,
  VaccinationResponse,
  NourrissonRapportResponse,
  NourrissonResponse,
  RapportDossierSuiviResponse,
  GroupeVaccinalResume,
  PatienteResponse,
  PatienteListeResponse,
  RendezVousListItemDTO,
  MessageEducatifDTO,
  DashboardData,
  CreatePatientePayload,
  CreateNourrissonPayload,
  EnregistrerVaccinationPayload,
  RecordConsultationPayload,
  AddCpnSupplementairePayload,
  CreateDossierSuiviPayload,
  RendezVousNonJointe,
} from '../models/agent.models';

/**
 * Service Agent — Module 2 réaligné sur le backend `safemama-api` (routes /api/v1/...).
 *
 * Inventaire backend vérifié (safemama-api-main, inspecté 2026-12-30) :
 *
 *   Réel (POST/GET/PUT/PATCH) :
 *     POST /api/v1/patientes                              créer patiente (+ accompagnant)
 *     GET  /api/v1/patientes                              liste patientes du CSPS
 *     GET  /api/v1/patientes/{id}                         détail patiente
 *     POST/GET/PUT /api/v1/patientes/{id}/dossier-suivi  dossier (création, consultation, modification)
 *     GET  /api/v1/patientes/{id}/dossier-suivi/rapport  rapport consolidé
 *     GET  /api/v1/patientes/{id}/dossier-suivi/export/{pdf,excel}
 *     POST /api/v1/suivi/dossiers/{id}/calendrier-cpn/generer|supplementaires
 *     POST/GET /api/v1/suivi/dossiers/{id}/consultations
 *     GET  /api/v1/suivi/echeances/dossiers/{id}/vaccinations
 *     POST /api/v1/suivi/echeances/{echeanceId}/vaccination
 *     POST /api/v1/patientes/{mereId}/nourrissons
 *     GET  /api/v1/suivi/echeances/nourrissons/{id}/vaccinations
 *     GET  /api/v1/conseils-educatifs                    conseils publiés
 *     GET  /api/v1/rendezvous                             liste rendez-vous CSPS
 *     GET  /api/v1/rendezvous/vaccination/groupe         (seuil 8 confirmées / flacon 10)
 *     POST /api/v1/rendezvous/{id}/confirmer?jointe=
 *     POST /api/v1/rendezvous/{id}/rattrapage
 *     GET  /api/v1/rendezvous/asc/non-jointes?cspsId=  liste ASC
 *     GET  /api/v1/agent/dashboard                       KPI + consultations du jour + alertes
 *
 * Méthodes de lecture/écriture : **réelles**, sans données d'exemple.
 */
@Injectable({ providedIn: 'root' })
export class AgentService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = `${environment.apiBaseUrl}/api/v1`;

  /* ----------------------------------------------------------------
   * Lecture réelle des patientes / conseils / rendez-vous / tableau de bord
   * ---------------------------------------------------------------- */

  /** GET /api/v1/patientes — liste des patientes du CSPS (réel). */
  listPatientes(): Observable<PatienteSummary[]> {
    return this.http
      .get<PatienteListeResponse[]>(`${this.apiBase}/patientes`)
      .pipe(map((list) => list.map((p) => toSummary(p))));
  }

  /** GET /api/v1/patientes/{id} — détail d'une patiente (réel). */
  detailPatiente(id: number): Observable<PatienteDetail | null> {
    return this.http
      .get<PatienteResponse>(`${this.apiBase}/patientes/${id}`)
      .pipe(
        catchError(() => of(null as PatienteResponse | null)),
        map((p) => (p ? toDetail(p) : null))
      );
  }

  /** GET /api/v1/conseils-educatifs — conseils publiés (réel). */
  listConseils(): Observable<Conseil[]> {
    return this.http
      .get<MessageEducatifDTO[]>(`${this.apiBase}/conseils-educatifs`)
      .pipe(map((list) => list.map((c) => toConseil(c))));
  }

  /** GET /api/v1/rendezvous — rendez-vous du CSPS (réel). */
  listRendezVous(): Observable<RendezVous[]> {
    return this.http
      .get<RendezVousListItemDTO[]>(`${this.apiBase}/rendezvous`)
      .pipe(map((list) => list.map((r) => toRendezVous(r))));
  }

  /** GET /api/v1/agent/dashboard — KPI réels du CSPS (réel). */
  dashboard(): Observable<DashboardData> {
    return this.http.get<DashboardData>(`${this.apiBase}/agent/dashboard`);
  }

  /* ----------------------------------------------------------------
   * Lecture du dossier / rapport (réel)
   * ---------------------------------------------------------------- */

  consultationsDossier(dossierId: number): Observable<ConsultationDTO[]> {
    return this.http
      .get<ConsultationDTO[]>(`${this.apiBase}/suivi/dossiers/${dossierId}/consultations`)
      .pipe(catchError(() => of([] as ConsultationDTO[])));
  }

  listConsultations(dossierId: number): Observable<ConsultationDTO[]> {
    return this.http.get<ConsultationDTO[]>(`${this.apiBase}/suivi/dossiers/${dossierId}/consultations`);
  }

  /** GET /api/v1/patientes/{id}/dossier-suivi/rapport — rapport consolidé (réel). */
  rapportPatiente(id: number): Observable<RapportDossierSuiviResponse> {
    return this.http.get<RapportDossierSuiviResponse>(
      `${this.apiBase}/patientes/${id}/dossier-suivi/rapport`
    );
  }

  /** GET /api/v1/patientes/{id}/dossier-suivi/export/pdf — téléchargement réel PDF. */
  exportPdf(id: number): Observable<{ blob: Blob; filename: string }> {
    return this.http
      .get(`${this.apiBase}/patientes/${id}/dossier-suivi/export/pdf`, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((res) => ({
          blob: res.body as Blob,
          filename: this.filenameFromDisposition(res.headers.get('Content-Disposition'), `dossier-suivi-${id}.pdf`),
        }))
      );
  }

  /** GET /api/v1/patientes/{id}/dossier-suivi/export/excel — téléchargement réel XLSX. */
  exportExcel(id: number): Observable<{ blob: Blob; filename: string }> {
    return this.http
      .get(`${this.apiBase}/patientes/${id}/dossier-suivi/export/excel`, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((res) => ({
          blob: res.body as Blob,
          filename: this.filenameFromDisposition(res.headers.get('Content-Disposition'), `dossier-suivi-${id}.xlsx`),
        }))
      );
  }

  private filenameFromDisposition(disposition: string | null, fallback: string): string {
    if (!disposition) return fallback;
    const quoted = /filename="([^"]+)"/.exec(disposition);
    if (quoted) return quoted[1];
    const bare = /filename=([^;]+)/.exec(disposition);
    return bare ? bare[1].trim() : fallback;
  }

  /* ----------------------------------------------------------------
   * Écritures (réel backend — pas de fallback)
   * ---------------------------------------------------------------- */

  /** POST /api/v1/patientes — créer une patiente (+ accompagnant éventuel). */
  createPatiente(payload: CreatePatientePayload): Observable<PatienteResponse> {
    return this.http.post<PatienteResponse>(`${this.apiBase}/patientes`, payload);
  }

  /** POST /api/v1/patientes/{id}/dossier-suivi — créer le dossier de suivi d'une patiente. */
  createDossierSuivi(
    patienteId: number,
    payload: CreateDossierSuiviPayload
  ): Observable<DossierSuiviDTO> {
    return this.http.post<DossierSuiviDTO>(
      `${this.apiBase}/patientes/${patienteId}/dossier-suivi`,
      payload
    );
  }

  /** POST /api/v1/suivi/dossiers/{id}/calendrier-cpn/generer — génère les échéances CPN1–4. */
  genererCalendrierCpn(dossierId: number): Observable<EcheanceSuiviResponse[]> {
    return this.http.post<EcheanceSuiviResponse[]>(
      `${this.apiBase}/suivi/dossiers/${dossierId}/calendrier-cpn/generer`,
      {}
    );
  }

  /** POST /api/v1/suivi/dossiers/{id}/calendrier-cpn/supplementaires — CPN 5–8. */
  ajouterCpnSupplementaire(
    dossierId: number,
    payload: AddCpnSupplementairePayload
  ): Observable<EcheanceSuiviResponse> {
    return this.http.post<EcheanceSuiviResponse>(
      `${this.apiBase}/suivi/dossiers/${dossierId}/calendrier-cpn/supplementaires`,
      payload
    );
  }

  /** POST /api/v1/suivi/dossiers/{id}/consultations — enregistre une consultation. */
  recordConsultation(
    dossierId: number,
    payload: RecordConsultationPayload
  ): Observable<ConsultationDTO> {
    return this.http.post<ConsultationDTO>(
      `${this.apiBase}/suivi/dossiers/${dossierId}/consultations`,
      payload
    );
  }

  /** GET /api/v1/suivi/echeances/dossiers/{id}/vaccinations — historique VAT du dossier. */
  vaccinationsDossier(dossierId: number): Observable<VaccinationResponse[]> {
    return this.http.get<VaccinationResponse[]>(
      `${this.apiBase}/suivi/echeances/dossiers/${dossierId}/vaccinations`
    );
  }

  /** POST /api/v1/suivi/echeances/{echeanceId}/vaccination — enregistre une vaccination. */
  enregistrerVaccination(
    echeanceId: number,
    payload: EnregistrerVaccinationPayload
  ): Observable<VaccinationResponse> {
    return this.http.post<VaccinationResponse>(
      `${this.apiBase}/suivi/echeances/${echeanceId}/vaccination`,
      payload
    );
  }

  /** POST /api/v1/patientes/{mereId}/nourrissons — crée un nourrisson. */
  createNourrisson(mereId: number, payload: CreateNourrissonPayload): Observable<NourrissonResponse> {
    return this.http.post<NourrissonResponse>(
      `${this.apiBase}/patientes/${mereId}/nourrissons`,
      payload
    );
  }

  /** GET /api/v1/suivi/echeances/nourrissons/{nourrissonId}/vaccinations — historique PEV. */
  vaccinationsNourrisson(nourrissonId: number): Observable<VaccinationResponse[]> {
    return this.http.get<VaccinationResponse[]>(
      `${this.apiBase}/suivi/echeances/nourrissons/${nourrissonId}/vaccinations`
    );
  }

  /** GET /api/v1/rendezvous/vaccination/groupe — groupe vaccinal du CSPS (8 min. / flacon 10). */
  groupeVaccinal(query: {
    cspsId: number;
    typeVaccin?: string | null;
    dateDebut: string;
    dateFin: string;
  }): Observable<GroupeVaccinalResume> {
    const params: Record<string, string> = {
      cspsId: String(query.cspsId),
      dateDebut: query.dateDebut,
      dateFin: query.dateFin,
    };
    if (query.typeVaccin) params['typeVaccin'] = query.typeVaccin;
    return this.http.get<GroupeVaccinalResume>(`${this.apiBase}/rendezvous/vaccination/groupe`, { params });
  }

  /** GET /api/v1/rendezvous/asc/non-jointes?cspsId= — non jointes ASC du CSPS. */
  listNonJointesAsc(cspsId: number): Observable<RendezVousNonJointe[]> {
    return this.http.get<RendezVousNonJointe[]>(`${this.apiBase}/rendezvous/asc/non-jointes`, {
      params: { cspsId: String(cspsId) },
    });
  }

  /** POST /api/v1/rendezvous/{id}/confirmer?jointe=true — confirme la présence (AGENT_SANTE). */
  confirmerRendezVous(id: number, jointe = true): Observable<unknown> {
    return this.http.post(`${this.apiBase}/rendezvous/${id}/confirmer?jointe=${jointe}`, {});
  }

  /** POST /api/v1/rendezvous/{id}/rattrapage — planifie un rattrapage vaccinal. */
  planifierRattrapage(id: number): Observable<unknown> {
    return this.http.post(`${this.apiBase}/rendezvous/${id}/rattrapage`, {});
  }
}

/* ----------------------------------------------------------------------
 * Mapping données backend → modèles Feature (réel).
 * ---------------------------------------------------------------------- */

function toSummary(p: PatienteListeResponse): PatienteSummary {
  return {
    id: p.id,
    prenom: p.prenom,
    nom: p.nom,
    age: p.age ?? 0,
    village: p.village,
    tel: p.numeroTelephone,
    cspsNom: p.nomCsps ?? '',
    statutMaternite: p.statutMaternite ?? null,
    derniereConsultationDate: p.derniereConsultationDate ?? null,
    nombreConsultations: p.nombreConsultations ?? 0,
    demo: false,
  };
}

function toDetail(p: PatienteResponse): PatienteDetail {
  return {
    id: p.id,
    prenom: p.prenom,
    nom: p.nom,
    age: p.age ?? 0,
    village: p.village,
    tel: p.numeroTelephone,
    cspsNom: p.nomCsps ?? '',
    statutMaternite: p.statutMaternite ?? null,
    derniereConsultationDate: null,
    nombreConsultations: 0,
    dossier: null,
    semaines: null,
    typeGrossesse: null,
    dateDebut: null,
    semainesAlerte: false,
    consultationsRecentes: [],
    demo: false,
  };
}

function toConseil(dto: MessageEducatifDTO): Conseil {
  return {
    id: dto.id,
    titre: dto.titre,
    categorie: dto.categorie,
    source: dto.referenceSource ?? '—',
    publie: dto.publie,
    medecinAuteur: dto.auteurNom ?? '—',
    auteurFonction: dto.auteurFonction ?? null,
    datePublication: formatDateFr(dto.datePublication),
    demo: false,
  };
}

function toRendezVous(dto: RendezVousListItemDTO): RendezVous {
  return {
    id: String(dto.id),
    patiente: {
      prenom: dto.patientePrenom ?? '—',
      nom: dto.patienteNom ?? '—',
      semaines: null,
    },
    type: dto.typeRendezVous,
    typeVaccin: dto.typeVaccin ?? null,
    dateHeure: formatDateHeure(dto.dateHeurePrevue),
    statut: mapStatut(dto),
    notes: null,
    demo: false,
  };
}

/** Mapping honnête statuts backend → statuts UI (aucune invention). */
function mapStatut(dto: RendezVousListItemDTO): RendezVous['statut'] {
  if (dto.typeRendezVous === 'RATTRAPAGE' || dto.statutConfirmation === 'MANQUE') {
    return 'rattrapage';
  }
  if (dto.statutContact === 'JOINTE') {
    return 'present';
  }
  const prevue = new Date(dto.dateHeurePrevue);
  if (!isNaN(prevue.getTime()) && prevue.getTime() < Date.now() && dto.statutContact === 'NON_JOINTE') {
    return 'absent';
  }
  if (dto.statutConfirmation === 'CONFIRMEE') {
    return 'confirme';
  }
  return 'en-attente';
}

/** Format ISO → « JJ MMM AAAA » (local, sans invention). */
function formatDateFr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Format local « JJ/MM/AAAA HH:mm ». */
function formatDateHeure(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
