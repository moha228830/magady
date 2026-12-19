/** Texts written for this store because the old ones describe Shopify, customer accounts, the app and card payment. */
const h = (t: string) => ({ h: true, t });
const p = (t: string) => ({ h: false, t });

export const PRIVACY = {
  title: "سياسة الخصوصية",
  blocks: [
    p("توضّح هذه الصفحة البيانات التي يجمعها هذا الموقع عند استخدامه، ولماذا نجمعها."),
    h("ما البيانات التي نجمعها"),
    p("عند الطلب: الاسم ورقم الجوال والإمارة والعنوان وملاحظاتك، والمنتجات التي طلبتها. لا نطلب بيانات بطاقة لأن الدفع نقداً عند الاستلام."),
    p("عند تقييم منتج: عدد النجوم وتعليقك. ننشر معهما اسمك الأول فقط."),
    h("ما يبقى على جهازك"),
    p("سلة التسوق وقائمة الأمنيات محفوظتان في متصفحك، ويمكنك حذفهما بمسح بيانات الموقع من المتصفح."),
    h("لماذا نستخدم بياناتك"),
    p("لتأكيد طلبك وتوصيله والتواصل معك بشأنه."),
    h("مع من نشاركها"),
    p("نشارك اسمك ورقمك وعنوانك مع شركة الشحن لتوصيل الطلب. وإذا راسلتنا على واتساب فتنطبق سياسة واتساب أيضاً. صور المنتجات تُحمَّل من خوادم Shopify، التي يصلها عنوان الإنترنت (IP) الخاص بك كأي موقع تزوره."),
    h("طلبات تخص بياناتك"),
    p("لطلب نسخة من بياناتك أو تصحيحها أو حذفها، تواصل معنا من صفحة «اتصل بنا». قد نحتفظ بسجلات الطلبات للمدة التي يفرضها القانون."),
  ],
};

export const FAQ = [
  ["هل أحتاج إلى فتح حساب لكي أتسوق؟", "لا. أضف المنتجات إلى السلة واكتب بيانات التوصيل فقط."],
  ["كيف أطلب؟", "أضف المنتجات التي تريدها إلى السلة، ثم اضغط «إتمام الطلب» واكتب الاسم والجوال والعنوان. راجع بياناتك قبل الإرسال."],
  ["كيف أدفع؟", "نقداً عند الاستلام. لا يتوفر جهاز دفع بالبطاقة مع المندوب."],
  ["كيف أعرف أن طلبي تأكد؟", "بعد الإرسال تظهر لك صفحة برقم الطلب وحالته. احفظ رابطها، وسيتواصل معك فريقنا لتأكيد الطلب."],
  ["هل يمكنني تعديل أو إلغاء طلبي؟", "تواصل معنا من صفحة «اتصل بنا» في أسرع وقت قبل خروج الطلب للتوصيل."],
  ["كم تستغرق مدة التوصيل؟", "داخل الإمارات من 2 إلى 3 أيام عمل حسب مدينتك، وتتواصل معك شركة الشحن لتحديد الموعد."],
  ["هل تشحنون خارج الإمارات؟", "التوصيل من هذا الموقع داخل الإمارات فقط حالياً."],
  ["هل يمكنني إرجاع أو استبدال المنتج؟", "يمكنك طلب الإرجاع أو الاستبدال خلال يوم واحد من الاستلام بشرط أن يكون المنتج في عبوته الأصلية غير مفتوح. الأدوية واللقاحات لا يمكن إرجاعها إلا وقت التسليم أثناء وجود المندوب. التفاصيل في سياسة الإرجاع."],
  ["هل المنتجات أصلية؟", "نعم، متجرنا صيدلية بيطرية مرخصة، وجميع منتجاتنا أصلية ومستوردة عبر وكلاء وموزعين معتمدين."],
] as const;

export const PRIVACY_EN = {
  title: "Privacy Policy",
  blocks: [
    p("This page explains what data this site collects when you use it, and why."),
    h("What data we collect"),
    p("With an order: your name, mobile number, emirate, address, notes and the products you ordered. We do not ask for card details, because payment is in cash on delivery."),
    p("With a product review: the number of stars and your comment. Only your first name is published with them."),
    h("What stays on your device"),
    p("Your cart and wishlist are kept in your browser; you can delete them by clearing the site's data."),
    h("Why we use your data"),
    p("To confirm your order, deliver it and contact you about it."),
    h("Who we share it with"),
    p("We share your name, number and address with the shipping company to deliver the order. If you message us on WhatsApp, WhatsApp's policy also applies. Product pictures are loaded from Shopify's servers, which see your internet (IP) address as with any site you visit."),
    h("Requests about your data"),
    p("To ask for a copy of your data, or to correct or delete it, contact us from the Contact us page. We may keep order records for as long as the law requires."),
  ],
};

export const FAQ_EN = [
  ["Do I need an account to shop?", "No. Add products to the cart and enter your delivery details."],
  ["How do I order?", "Add the products you want to the cart, press “Checkout”, then enter your name, mobile number and address. Check your details before sending."],
  ["How do I pay?", "Cash on delivery. The courier does not carry a card machine."],
  ["How do I know my order is confirmed?", "After sending it you see a page with the order number and status. Keep its link; our team will contact you to confirm."],
  ["Can I change or cancel my order?", "Contact us from the Contact us page as soon as possible, before the order leaves for delivery."],
  ["How long does delivery take?", "Inside the UAE, 2 to 3 business days depending on your city. The shipping company will call you to agree on a time."],
  ["Do you ship outside the UAE?", "Delivery from this site is inside the UAE only for now."],
  ["Can I return or exchange a product?", "You can ask for a return or exchange within one day of receiving it, if the product is unopened in its original packaging. Medicines and vaccines can only be returned at the moment of delivery, while the courier is there. See the return policy."],
  ["Are the products genuine?", "Yes. We are a licensed veterinary pharmacy, and all our products are genuine and imported through approved agents and distributors."],
] as const;
