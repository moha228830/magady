/** A customer's opinion of a product they received. */
export type ReviewStatus = "pending" | "published" | "hidden";
export const MAX_REVIEW = 1000;

export interface PublicReview {
  id: string;
  rating: number;
  body: string;
  /** First name only. */
  name: string;
  created_at: Date;
}
