import { useEffect, useRef, useState } from "react";
import { Camera, Download, ImagePlus, Square, Trash2, Video } from "lucide-react";
import { formatTime, newId, type ClassroomFrame } from "../core";
import { captureBoardImage, maxFrames, maxVideoBytes, validateLocalVideo } from "./classroomMedia";
import StudioDialog from "./StudioDialog";
import "./classroom.css";

type Mode = "idle" | "requesting" | "camera" | "recording" | "finishing" | "clip";
interface Props {
  frames: ClassroomFrame[];
  now: () => number;
  onSave: (frame: ClassroomFrame) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  close: () => void;
}

export default function ClassroomCapture({ frames, now, onSave, onRemove, close }: Props) {
  const [mode, setMode] = useState<Mode>("idle");
  const [cameraConsent, setCameraConsent] = useState(false);
  const [microphone, setMicrophone] = useState(false);
  const [ready, setReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [download, setDownload] = useState<{ url: string; name: string } | null>(null);
  const [viewId, setViewId] = useState("");
  const [removeId, setRemoveId] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const objectUrl = useRef("");
  const generation = useRef(0);
  const pendingFile = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const deadline = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const alive = useRef(true);
  const hasCamera = Boolean(navigator.mediaDevices?.getUserMedia);
  const isLive = mode === "camera" || mode === "recording" || mode === "finishing";
  const busy = mode === "requesting" || mode === "finishing" || mode === "recording";
  const selectedFrame = frames.find(frame => frame.id === viewId);

  function release() {
    generation.current++;
    pendingFile.current?.abort();
    clearInterval(timer.current);
    clearTimeout(deadline.current);
    const recording = recorder.current;
    if (recording) {
      recording.ondataavailable = recording.onstop = recording.onerror = null;
      if (recording.state !== "inactive") recording.stop();
    }
    recorder.current = null;
    stream.current?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    stream.current = null;
    if (video.current) {
      video.current.pause();
      video.current.srcObject = null;
      video.current.removeAttribute("src");
      video.current.load();
    }
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = "";
  }

  function clearSource() {
    release();
    setReady(false);
    setDownload(null);
    setMode("idle");
  }

  function finishRecording() {
    const current = recorder.current;
    if (!current || current.state === "inactive") return;
    clearInterval(timer.current);
    clearTimeout(deadline.current);
    setMode("finishing");
    current.stop();
    stream.current?.getTracks().forEach(track => track.stop());
  }

  useEffect(() => {
    alive.current = true;
    function stopHiddenCamera() {
      if (!document.hidden) return;
      if (recorder.current?.state === "recording") finishRecording();
      else if (stream.current) { clearSource(); setNotice("Camera stopped while this tab was hidden."); }
    }
    document.addEventListener("visibilitychange", stopHiddenCamera);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", stopHiddenCamera);
      release();
    };
  }, []);

  function showClip(blob: Blob, isRecording: boolean) {
    clearSource();
    const url = URL.createObjectURL(blob);
    objectUrl.current = url;
    if (video.current) {
      video.current.muted = false;
      video.current.src = url;
      video.current.load();
    }
    if (isRecording) setDownload({ url, name: "classroom-recording." + (blob.type.startsWith("video/mp4") ? "mp4" : "webm") });
    setMode("clip");
    setViewId("");
  }

  async function enableCamera() {
    if (!cameraConsent || !hasCamera) return;
    clearSource();
    setMode("requesting"); setNotice(""); setViewId("");
    const ticket = generation.current;
    try {
      const input = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: { ideal: "environment" } },
        audio: microphone,
      });
      if (generation.current !== ticket || !alive.current || document.hidden) {
        input.getTracks().forEach(track => track.stop());
        if (generation.current === ticket && alive.current) { setMode("idle"); setNotice("Reopen the camera when this tab is visible."); }
        return;
      }
      stream.current = input;
      const element = video.current;
      if (!element) { release(); return; }
      input.getVideoTracks().forEach(track => {
        track.onended = () => {
          if (recorder.current?.state === "recording") finishRecording();
          else { clearSource(); setNotice("The camera disconnected. You can reconnect or choose a video."); }
        };
      });
      element.muted = true;
      element.srcObject = input;
      setMode("camera");
      await element.play();
    } catch (error) {
      if (generation.current !== ticket || !alive.current) return;
      clearSource();
      setNotice(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Camera or microphone access was declined. You can choose a local video."
        : "Could not open the camera with these settings. Check the device or choose a local video.");
    }
  }

  function record() {
    if (!stream.current || typeof MediaRecorder === "undefined") return;
    pendingFile.current?.abort();
    const ticket = generation.current;
    try {
      const mime = ["video/webm", "video/mp4"].find(kind => MediaRecorder.isTypeSupported(kind));
      if (!mime) throw new Error("This browser cannot record WebM or MP4. You can still capture camera images.");
      const session = new MediaRecorder(stream.current, { mimeType: mime, videoBitsPerSecond: 1200000, audioBitsPerSecond: 64000 });
      const parts: Blob[] = [];
      let size = 0;
      session.ondataavailable = event => {
        size += event.data.size;
        if (size <= maxVideoBytes && event.data.size) parts.push(event.data);
        if (size > maxVideoBytes) finishRecording();
      };
      session.onerror = () => {
        if (ticket !== generation.current) return;
        clearSource(); setNotice("Recording failed. Reopen the camera or choose a local video.");
      };
      session.onstop = () => {
        if (ticket !== generation.current || !alive.current) return;
        if (!parts.length || size > maxVideoBytes) {
          clearSource(); setNotice("The clip could not be saved within the 20 MiB limit."); return;
        }
        showClip(new Blob(parts, { type: mime }), true);
        setNotice("Recording ready. Play the clip, save a board image, or download the video before closing.");
      };
      recorder.current = session;
      session.start(250);
      const started = performance.now();
      setElapsed(0); setMode("recording"); setNotice("");
      timer.current = setInterval(() => setElapsed(Math.min(30000, performance.now() - started)), 250);
      deadline.current = setTimeout(finishRecording, 30000);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "This browser could not start the recording.");
    }
  }

  async function chooseVideo(file: File) {
    pendingFile.current?.abort();
    const request = new AbortController();
    pendingFile.current = request;
    setNotice("");
    try {
      await validateLocalVideo(file, request.signal);
      if (!request.signal.aborted && alive.current) showClip(file, false);
    } catch (error) {
      if (!request.signal.aborted && alive.current) setNotice(error instanceof Error ? error.message : "Could not read the selected file.");
    } finally {
      if (pendingFile.current === request) pendingFile.current = null;
    }
  }

  async function saveFrame() {
    if (!video.current || !ready || saving || frames.length >= maxFrames) return;
    setSaving(true);
    try {
      const at = now();
      const frame: ClassroomFrame = {
        id: newId(), at, source: mode === "clip" ? "video" : "camera", ...captureBoardImage(video.current),
        ...(mode === "clip" ? { sourceTimeMs: Math.round(video.current.currentTime * 1000) } : {}),
      };
      await onSave(frame);
      if (alive.current) setNotice("Board image saved at " + formatTime(at) + ".");
    } catch (error) {
      if (alive.current) setNotice(error instanceof Error ? error.message : "Could not save this image.");
    } finally { if (alive.current) setSaving(false); }
  }

  async function removeFrame(id: string) {
    setSaving(true);
    try {
      await onRemove(id);
      if (alive.current) { setRemoveId(""); setViewId(""); setNotice("Board image removed."); }
    } catch (error) {
      if (alive.current) setNotice(error instanceof Error ? error.message : "Could not remove this image.");
    } finally { if (alive.current) setSaving(false); }
  }

  return <StudioDialog title="Classroom capture" close={close}>
    <div className="cc-body">
      <p>Review a camera or video on this device. Save selected images to the lesson and publish to share them with students. Source videos stay in your browser. Handwriting and gestures require teacher interpretation.</p>
      <div className="cc-sources">
        {hasCamera ? <>
          <label className="ts-consent"><input type="checkbox" checked={cameraConsent} disabled={busy || isLive}
            onChange={e => setCameraConsent(e.target.checked)}/><span>I consent to camera use for this lesson.</span></label>
          <label className="ts-consent"><input type="checkbox" checked={microphone} disabled={busy || isLive}
            onChange={e => setMicrophone(e.target.checked)}/><span>Include microphone audio. I consent to recording speech.</span></label>
          {!isLive && <button className="ts-btn" onClick={mode === "requesting" ? clearSource : enableCamera}
            disabled={mode !== "requesting" && !cameraConsent}><Camera size={15}/>{mode === "requesting" ? "Cancel camera request" : "Enable camera"}</button>}
        </> : <p>Camera access is unavailable here. Choose a local video for board capture.</p>}
        <label className="cc-file">Choose local video <span>MP4 or WebM, up to 20 MiB</span>
          <input type="file" accept="video/webm,video/mp4" disabled={busy} onChange={e => {
            const file = e.target.files?.[0]; e.target.value = ""; if (file) void chooseVideo(file);
          }}/></label>
      </div>
      <video ref={video} className="cc-video" hidden={!isLive && mode !== "clip"} controls={mode === "clip"} playsInline
        aria-label={isLive ? "Live classroom camera" : "Local classroom video"}
        onLoadedData={() => {
          const element = video.current;
          if (element?.videoWidth && element?.videoHeight) setReady(true);
          else { clearSource(); setNotice("This file has no playable video image."); }
        }}
        onError={() => { if (video.current?.error) { clearSource(); setNotice("This browser could not decode the video."); } }}/>
      {isLive && <div className="cc-live" role="status"><i/>{mode === "recording" ? "Recording " + formatTime(elapsed) + " / 00:30" : mode === "finishing" ? "Finishing recording…" : "Camera active"}
        {microphone && " · Microphone active"}</div>}
      <div className="cc-actions">
        {mode === "camera" && <>
          {typeof MediaRecorder !== "undefined" && <button className="ts-btn" disabled={!ready} onClick={record}><Video size={15}/>Record video</button>}
          <button className="ts-btn" onClick={clearSource}>Turn camera off</button>
        </>}
        {mode === "recording" && <button className="ts-btn" onClick={finishRecording}><Square size={13}/>Stop recording</button>}
        {(isLive || mode === "clip") && <button className="ts-btn ts-primary" disabled={!ready || saving || mode === "finishing" || frames.length >= maxFrames}
          onClick={saveFrame}><ImagePlus size={15}/>{saving ? "Saving…" : "Save board image"}</button>}
        {download && <a className="ts-btn" href={download.url} download={download.name}><Download size={15}/>Download recording</a>}
      </div>
      {mode === "camera" && <p className="ts-hint">{typeof MediaRecorder !== "undefined" ? "Record up to 30 seconds. The camera switches off when the recording ends." : "Video recording is unavailable in this browser. You can save board images."}</p>}
      {notice && <p className="ts-inline-notice" role="status">{notice}</p>}
      <div className="cc-frame-head"><h3>Saved board images</h3><small>{frames.length} / {maxFrames}</small></div>
      {frames.length === maxFrames && <p>Remove an image to save another.</p>}
      {frames.length ? <ul className="cc-frames" aria-label="Saved board images">{frames.map((frame, i) =>
        <li key={frame.id}><button className="cc-thumb" aria-label={"View board image " + (i + 1) + " at " + formatTime(frame.at)}
          aria-pressed={viewId === frame.id} onClick={() => { setViewId(viewId === frame.id ? "" : frame.id); setRemoveId(""); }}>
          <img src={frame.imageUrl} alt=""/><span>Lesson {formatTime(frame.at)}</span></button></li>)}</ul> :
        <p>Your saved board images will appear here with lesson timestamps.</p>}
      {selectedFrame && <figure className="cc-frame-view"><img src={selectedFrame.imageUrl} alt={"Teacher-selected classroom board at lesson time " + formatTime(selectedFrame.at)}/>
        <figcaption>Lesson {formatTime(selectedFrame.at)} · {selectedFrame.source === "camera" ? "Live camera" : "Video " + formatTime(selectedFrame.sourceTimeMs ?? 0)}</figcaption>
        {removeId === selectedFrame.id ? <div className="cc-actions"><button className="ts-btn" onClick={() => setRemoveId("")}>Keep image</button>
          <button className="ts-btn ts-danger" disabled={saving} onClick={() => void removeFrame(selectedFrame.id)}>Confirm removal</button></div> :
          <button className="ts-text-btn" disabled={saving} onClick={() => setRemoveId(selectedFrame.id)}><Trash2 size={13}/>Remove image</button>}
      </figure>}
    </div>
  </StudioDialog>;
}
