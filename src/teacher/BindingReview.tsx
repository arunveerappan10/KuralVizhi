import { useState } from "react";
import { Check, ChevronRight, CircleHelp, Link2, MessageSquareText, PencilLine } from "lucide-react";
import { formatTime, type Lesson, type SemanticBinding } from "../core";
import StudioDialog from "./StudioDialog";

export default function BindingReview({ lesson, onShow, onConfirm }: {
  lesson: Lesson; onShow: (snapshotId: string, objectId?: string) => void;
  onConfirm: (bindingId: string, objectId: string) => void;
}) {
  const [editing, setEditing] = useState<SemanticBinding | null>(null);
  const [target, setTarget] = useState("");
  const [filter, setFilter] = useState<"all" | "unresolved">("all");
  const unresolved = lesson.bindings.filter(b => b.status === "unresolved").length;
  const reviewState = lesson.snapshots.find(s => s.id === editing?.snapshotId);
  const askedSegment = lesson.segments.find(s => s.id === editing?.segmentId);
  const visible = [...lesson.segments].reverse().filter(s => filter === "all" || lesson.bindings.some(b => b.segmentId === s.id && b.status === "unresolved"));
  return <section className="ts-card ts-review">
    <div className="ts-card-head ts-review-head"><div className="ts-heading-group"><span className="ts-card-icon"><Link2 size={19}/></span>
      <div><h2>Explanation bindings</h2><p>Review the board evidence behind each explanation.</p></div></div>
      <label className="ts-filter"><span className="ts-sr">Filter explanations</span><select value={filter} onChange={e => setFilter(e.target.value as typeof filter)}>
        <option value="all">All explanations ({lesson.segments.length})</option><option value="unresolved">Needs review ({unresolved})</option>
      </select></label>
    </div>
    {!visible.length ? <div className="ts-review-empty"><MessageSquareText size={18}/>
      <span>{filter === "unresolved" ? "No explanations need review." : "Your first explanation and its board reference will appear here."}</span></div> :
      <ol className="ts-records">{visible.map(segment => {
        const binding = lesson.bindings.find(b => b.segmentId === segment.id);
        const snapshot = lesson.snapshots.find(s => s.id === binding?.snapshotId);
        const object = snapshot?.objects.find(o => o.id === binding?.objectId);
        return <li key={segment.id}>
          <time>{formatTime(segment.start)}</time>
          <div className="ts-record-body">
            <div className="ts-record-quote" lang={segment.language}>“{segment.text}”</div>
            {binding && <div className="ts-record-evidence">
              <span className={binding.status === "confirmed" ? "ts-matched" : "ts-unresolved"}>{binding.status === "confirmed" ? <Check size={13}/> : <CircleHelp size={13}/>}
                {binding.status === "confirmed" ? "Bound" : "Needs review"}</span>
              {snapshot && <button type="button" className="ts-text-btn" onClick={() => onShow(snapshot.id, object?.id)}>
                {object?.label ?? snapshot.label}<ChevronRight size={13}/></button>}
              {snapshot && snapshot.objects.length > 0 && <button className="ts-text-btn" onClick={() => {
                setEditing(binding); setTarget(binding.objectId ?? "");
              }}><PencilLine size={13}/>{binding.status === "confirmed" ? "Edit binding" : "Review binding"}</button>}
            </div>}
            {binding && <p className="ts-reason">{binding.reason}</p>}
            {segment.audioUrl && <audio controls preload="none" src={segment.audioUrl} aria-label="Original teacher recording"/>}
          </div>
        </li>;
      })}</ol>}
    {editing && reviewState && <StudioDialog title="Review board reference" close={() => setEditing(null)}>
      <form className="ts-form" onSubmit={e => { e.preventDefault(); if (target) { onConfirm(editing.id, target); setEditing(null); } }}>
        <p className="ts-review-quote">“{askedSegment?.text}”</p>
        <p className="ts-hint">Choose the object from “{reviewState.label}” at {formatTime(reviewState.at)}.</p>
        <label>Referenced object<select required value={target} onChange={e => setTarget(e.target.value)}>
          <option value="">Choose an object</option>{reviewState.objects.map(obj => <option key={obj.id} value={obj.id}>{obj.label} · {obj.type} ({obj.x}, {obj.y})</option>)}</select></label>
        <footer><button type="button" className="ts-btn" onClick={() => setEditing(null)}>Cancel</button><button className="ts-btn ts-primary" disabled={!target}>Confirm binding</button></footer>
      </form>
    </StudioDialog>}
  </section>;
}
