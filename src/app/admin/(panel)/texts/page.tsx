import { getText, isTextSlug, MAX_TEXT, TEXT_TITLES, type TextSlug } from "@/server/texts";
import { first, when, withQuery, type SearchParams } from "../../_lib/format";
import { requireAdmin } from "../../_lib/session";
import { ActionForm, Field, More } from "../../_ui/form";
import { Card, Hint, LinkButton, PageHeader, Stack, Tabs } from "../../_ui/kit";
import { restoreTextAction, saveTextAction } from "./actions";

export const metadata = { title: "نصوص الصفحات" };
const PATH = "/admin/texts";

export default async function TextsPage({ searchParams }: { searchParams: SearchParams }) {
  const { db } = await requireAdmin("settings");
  const raw = first((await searchParams).page);
  const slug: TextSlug = isTextSlug(raw) ? raw : "shipping-policy";
  const { body, changed } = await getText(db, slug);
  return (
    <Stack>
      <PageHeader title="نصوص الصفحات" sub={changed ? `آخر تعديل ${when(changed)}` : "يظهر النص الأصلي"}>
        <LinkButton href={slug === "faq" ? `/pages/${encodeURIComponent("الأسئلة-الشائعة")}` : `/policies/${slug}`} external>
          فتح في المتجر
        </LinkButton>
      </PageHeader>
      <Tabs
        label="الصفحة"
        items={(Object.keys(TEXT_TITLES) as TextSlug[]).map((k) => ({ title: TEXT_TITLES[k], href: withQuery(PATH, { page: k }), on: k === slug }))}
      />
      {/* the key empties the editor when another page is opened */}
      <Card key={slug} title={TEXT_TITLES[slug]}>
        <Stack>
          <ActionForm action={saveTextAction} hidden={{ slug }} submit="حفظ ونشر">
            <Field
              label="النص"
              hint={
                slug === "faq"
                  ? "كل سؤال في سطر يبدأ بـ ## وإجابته تحته."
                  : "كل سطر فقرة. السطر الذي يبدأ بـ ## يصبح عنواناً، والذي يبدأ بـ - يصبح نقطة في قائمة."
              }
            >
              <textarea key={String(changed)} name="body" rows={20} maxLength={MAX_TEXT} defaultValue={body} required />
            </Field>
          </ActionForm>
          {changed && (
            <More title="إرجاع النص الأصلي">
              <ActionForm action={restoreTextAction} hidden={{ slug }} submit="إرجاع النص الأصلي" look="danger">
                <Hint>يُحذف النص الذي كتبته ويعود النص الذي بدأ به المتجر.</Hint>
              </ActionForm>
            </More>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
