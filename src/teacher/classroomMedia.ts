import type { ClassroomFrame } from "../core";

export const maxFrames = 8;
export const maxVideoBytes = 20 * 1024 * 1024;
const maxFrameBytes = 160 * 1024;

export async function validateLocalVideo(file: File, signal: AbortSignal) {
  if (!file.size || file.size > maxVideoBytes) throw new Error("Choose a video between 1 byte and 20 MiB.");
  const mime = file.type.split(";")[0].toLowerCase();
  if (!["video/webm", "video/mp4"].includes(mime)) throw new Error("Choose an MP4 or WebM video.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const hasSignature = mime === "video/webm"
    ? bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3
    : String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
  if (bytes.length < 12 || !hasSignature) throw new Error("The file contents do not match the selected video format.");
  signal.throwIfAborted();

  // Check that a real frame decodes before replacing a teacher's current recording.
  const preview = document.createElement("video");
  const url = URL.createObjectURL(file);
  const failure = new Error("This browser could not decode a frame from the selected video.");
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      cancel = () => reject(signal.reason);
      signal.addEventListener("abort", cancel, { once: true });
      preview.onloadeddata = () => preview.videoWidth && preview.videoHeight ? resolve() : reject(failure);
      preview.onerror = () => reject(failure);
      timer = setTimeout(() => reject(failure), 10000);
      preview.preload = "auto";
      preview.muted = true;
      preview.src = url;
      preview.load();
    });
  } finally {
    if (cancel) signal.removeEventListener("abort", cancel);
    clearTimeout(timer);
    preview.onloadeddata = preview.onerror = null;
    preview.removeAttribute("src");
    preview.load();
    URL.revokeObjectURL(url);
  }
}

export function captureBoardImage(video: HTMLVideoElement): Pick<ClassroomFrame, "imageUrl" | "width" | "height"> {
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight)
    throw new Error("Wait for the video image to appear, then try again.");
  const scale = Math.min(1, 960 / video.videoWidth, 540 / video.videoHeight);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("This browser cannot capture a board image.");
  for (const reduction of [1, 0.7, 0.5]) {
    canvas.width = Math.max(1, Math.floor(video.videoWidth * scale * reduction));
    canvas.height = Math.max(1, Math.floor(video.videoHeight * scale * reduction));
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.64, 0.46]) {
      const imageUrl = canvas.toDataURL("image/jpeg", quality);
      if (imageUrl.startsWith("data:image/jpeg;base64,") && (imageUrl.length - 23) * 0.75 <= maxFrameBytes)
        return { imageUrl, width: canvas.width, height: canvas.height };
    }
  }
  throw new Error("This image exceeds the 160 KiB frame limit. Choose another moment.");
}
