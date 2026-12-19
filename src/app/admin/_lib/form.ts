/** What a form shows after it was sent. */
export interface FormState {
  ok?: string;
  error?: string;
  /** One line per row that was refused. */
  details?: string[];
}
export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

export const text = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};
export const checked = (form: FormData, name: string) => form.get(name) === "on";
