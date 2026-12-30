/**
 * Formatage des dates ISO (LocalDate / Instant) sans décalage de fuseau.
 * Les dates backend arrivent en 'YYYY-MM-DD' ou 'YYYY-MM-DDTHH:MM:SS.SSSZ'.
 */
export function formatIsoDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const datePart = iso.split('T')[0];
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return iso;
  const nf = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  return nf.format(new Date(y, m - 1, d));
}

export function formatTimestamp(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const nf = new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return nf.format(d);
}

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const TIPO_REFERENCE_LABELS: Record<string, string> = {
  DERNIERES_REGLES: 'Dernières règles',
  DATE_PREVUE_ACCOUCHEMENT: 'Date prévue d’accouchement',
  NAISSANCE_BEBE: 'Naissance du bébé',
};

export const STATUT_ECHEANCE_LABELS: Record<string, string> = {
  A_VENIR: 'À venir',
  EN_RETARD: 'En retard',
  REALISEE: 'Réalisée',
  ANNULEE: 'Annulée',
};

export const CATEGORIE_ECHEANCE_LABELS: Record<string, string> = {
  CPN: 'CPN',
  VAT: 'VAT (vaccination)',
  PEV: 'PEV (vaccination nourrisson)',
};

export const SEXE_LABELS: Record<string, string> = {
  FEMININ: 'Féminin',
  MASCULIN: 'Masculin',
};

export const TYPE_CONSULTATION_LABELS: Record<string, string> = {
  CPN: 'CPN',
  VACCINATION: 'Vaccination',
  POSTNATALE: 'Post-natale',
  AUTRE: 'Autre',
};
