/** What a form shows after it was sent. */
export interface FormState {
  ok?: string;
  error?: string;
  /** Something to hand on, such as a first password. Shown apart so it can be copied whole. */
  copy?: string;
  /** One line per row that was refused. */
  details?: string[];
}
export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

export const text = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};
/** Every value of a repeated field. */
export const texts = (form: FormData, name: string) => form.getAll(name).filter((v): v is string => typeof v === "string");
export const checked = (form: FormData, name: string) => form.get(name) === "on";
