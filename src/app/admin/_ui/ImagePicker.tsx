"use client";

import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { CatalogImage } from "@/components/sites/shopivet/CatalogImage";
import { uploadImageAction } from "./image-action";
import { Message } from "./kit";
import s from "./fields.module.css";

const MAX_SIDE = 1600;

/** A phone photo is several MB; the store needs far less. Transparent parts become white, like the store's pages. */
async function shrink(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const encode = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
  const webp = await encode("image/webp");
  // Safari cannot write WebP and answers with a PNG, which is far bigger
  const blob = webp?.type === "image/webp" ? webp : await encode("image/jpeg");
  if (!blob) throw new Error("no picture");
  return blob;
}

/** Pictures of a product or collection, as hidden `images` fields in the shown order. Uploads at once; the form saves the choice. */
export function ImagePicker({ images, max }: { images: string[]; max: number }) {
  const [list, setList] = useState(images);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const add = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, max - list.length);
    e.target.value = "";
    setBusy(true);
    setError("");
    for (const file of files) {
      try {
        const form = new FormData();
        form.set("file", await shrink(file));
        const src = await uploadImageAction(form);
        if (!src) throw new Error("refused");
        setList((now) => (now.includes(src) ? now : [...now, src]));
      } catch {
        setError(`تعذّر رفع ${file.name}. استخدم صورة JPG أو PNG أو WebP.`);
      }
    }
    setBusy(false);
  };
  const move = (from: number, to: number) =>
    setList((now) => {
      const next = [...now];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  return (
    <fieldset className={s.block}>
      <legend>{max > 1 ? `الصور (${list.length} من ${max})` : "الصورة"}</legend>
      <ul className={s.pictures}>
        {list.map((src, i) => (
          <li key={src}>
            <input type="hidden" name="images" value={src} />
            <CatalogImage src={src} size={160} alt={`صورة ${i + 1}`} />
            {i === 0 && max > 1 && <small>الرئيسية</small>}
            <div className={s.tools}>
              {max > 1 && (
                <>
                  <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`تقديم الصورة ${i + 1}`}>
                    <ArrowRight />
                  </button>
                  <button type="button" disabled={i === list.length - 1} onClick={() => move(i, i + 1)} aria-label={`تأخير الصورة ${i + 1}`}>
                    <ArrowLeft />
                  </button>
                </>
              )}
              <button type="button" onClick={() => setList(list.filter((x) => x !== src))} aria-label={`حذف الصورة ${i + 1}`}>
                <Trash2 />
              </button>
            </div>
          </li>
        ))}
        {list.length < max && (
          <label className={s.add}>
            <ImagePlus aria-hidden="true" />
            {busy ? "جارٍ الرفع…" : "إضافة صور"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} disabled={busy} onChange={add} />
          </label>
        )}
      </ul>
      {error && <Message tone="bad">{error}</Message>}
    </fieldset>
  );
}
