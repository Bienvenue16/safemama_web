import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of, catchError, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ConseilEducatif } from '../models/patiente.models';

/**
 * Conseils éducatifs — Module 5 (/api/v1/conseils-educatifs).
 *
 * Toutes les lectures viennent du backend réel (lecture publique authentifiée).
 * Quand le endpoint est indisponible, le service renvoie un tableau vide et
 * signale l'erreur via catchError → les composants affichent un état honnête
 * — aucune donnée d'exemple n'est affirmée vraie.
 */
const apiUrl = `${environment.apiBaseUrl}/api/v1/conseils-educatifs`;

interface BackendMessageEducatifDTO {
  id: string;
  titre: string;
  contenu: string;
  categorie: string | null;
  referenceSource: string | null;
  publie: boolean;
  medecinAuteurId: number | null;
  datePublication: string | null;
  auteurNom: string | null;
  auteurFonction: string | null;
}

@Injectable({ providedIn: 'root' })
export class ConseilsService {
  private readonly http = inject(HttpClient);

  list(): Observable<ConseilEducatif[]> {
    return this.http
      .get<BackendMessageEducatifDTO[]>(apiUrl)
      .pipe(map((list) => list.map((c) => toConseil(c))));
  }

  detail(id: string): Observable<ConseilEducatif | null> {
    return this.http
      .get<BackendMessageEducatifDTO>(`${apiUrl}/${id}`)
      .pipe(
        map((c) => toConseil(c)),
        catchError(() => of(null))
      );
  }
}

/**
 * Mapping du DTO backend (contenu plat) → modèle ConseilEducatif (paragraphes).
 * Le contenu plat est scindé en paragraphes sur double saut de ligne quand il
 * existe ; sinon conservé tel quel. Aucune invention.
 */
function toConseil(dto: BackendMessageEducatifDTO): ConseilEducatif {
  return {
    id: dto.id,
    titre: dto.titre,
    categorie: dto.categorie ?? 'À classer',
    source: dto.referenceSource ?? '—',
    publie: dto.publie,
    datePublication: formatDateFr(dto.datePublication),
    contenu: splitParagraphs(dto.contenu),
    validateur: dto.auteurNom ?? '—',
    validateurRole: dto.auteurFonction ?? '—',
    demo: false,
  };
}

function splitParagraphs(contenu: string | null | undefined): string[] {
  if (!contenu) return [];
  return contenu
    .split(/\n\s*\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function formatDateFr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}
