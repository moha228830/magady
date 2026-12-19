import { Card, Empty, LinkButton } from "../_ui/kit";

export default function NotFound() {
  return (
    <Card>
      <Empty>هذه الصفحة غير موجودة.</Empty>
      <LinkButton href="/admin">العودة إلى النظرة العامة</LinkButton>
    </Card>
  );
}
