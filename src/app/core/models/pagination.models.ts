/**
 * Contrat de pagination Spring Data Web (org.springframework.data.web.PagedModel).
 */
export interface PageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface PagedModel<T> {
  content: T[];
  page: PageMetadata;
}
