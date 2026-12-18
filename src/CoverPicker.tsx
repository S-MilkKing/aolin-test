import { useRef, useState } from "react";
import { ImagePlus, RefreshCw } from "lucide-react";
import { useCreator } from "./creator";
import { covers } from "./model";
import { Cover } from "./Custom";

async function prepareCover(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("请选择 JPG、PNG 或 WebP 图片。");
  if (file.size > 5 * 1024 * 1024)
    throw new Error("图片超过 5 MB，请换一张较小的图片。");
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("图片无法读取，请重新选择。");
  });
  try {
    const canvas = document.createElement("canvas");
    const side = Math.min(image.width, image.height);
    canvas.width = canvas.height = Math.min(side, 720);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const url = canvas.toDataURL("image/jpeg", 0.86);
    if (!url.startsWith("data:image/jpeg;base64,") || url.length > 800000)
      throw new Error("封面处理失败，请换一张较小的图片。");
    return url;
  } finally {
    image.close();
  }
}

export function CoverPicker() {
  const {
    draft: { info, config },
    editInfo,
  } = useCreator();
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  async function select(file: File) {
    setError("");
    busy.current?.showModal();
    try {
      const cover = await prepareCover(file);
      if (busy.current) editInfo({ cover });
    } catch (e) {
      setError(e instanceof Error ? e.message : "请重新选择图片。");
    } finally {
      busy.current?.close();
    }
  }
  const label = info.cover ? "更换封面" : "上传封面";
  return (
    <div className="cover-picker">
      <input
        hidden
        type="file"
        ref={fileInput}
        aria-label="选择入口封面"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void select(file);
        }}
      />
      <button
        className="cover-edit"
        onClick={() => fileInput.current?.click()}
        aria-label={label}
        title="JPG、PNG 或 WebP，最大 5 MB，居中裁为正方形"
      >
        {info.cover || config.type !== "custom" ? (
          <img
            alt=""
            src={
              info.cover ??
              covers[config.type === "mood" ? "mood" : "food-wheel"]
            }
          />
        ) : (
          <Cover info={info} />
        )}
        <span>
          <ImagePlus size={15} />
          {label}
        </span>
      </button>
      {info.cover ? (
        <button
          className="cover-default"
          onClick={() => {
            editInfo({ cover: undefined });
            setError("");
          }}
        >
          <RefreshCw size={13} />
          恢复默认
        </button>
      ) : (
        <small>1:1 · 最大 5 MB</small>
      )}
      {error && <p role="alert">{error}</p>}
      <dialog ref={busy} onCancel={(e) => e.preventDefault()}>
        正在处理封面…
      </dialog>
    </div>
  );
}
