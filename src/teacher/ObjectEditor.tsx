import { useState, type FormEvent } from "react";
import { newId, type BoardObject } from "../core";
import StudioDialog from "./StudioDialog";

export const objectTypes: Record<BoardObject["type"], string> = {
  text: "Text", equation: "Equation", number: "Number", rectangle: "Rectangle",
  triangle: "Right triangle", angle: "Angle", line: "Line", ellipse: "Ellipse",
};

const defaultSizes: Record<BoardObject["type"], [number, number]> = {
  text: [170, 40], equation: [190, 48], number: [52, 46], rectangle: [120, 70],
  triangle: [160, 104], angle: [60, 56], line: [120, 70], ellipse: [100, 70],
};

export default function ObjectEditor({ initial, initialType, count, close, onSave }: {
  initial?: BoardObject; initialType: BoardObject["type"]; count: number; close: () => void; onSave: (object: BoardObject) => void;
}) {
  const [type, setType] = useState(initial?.type ?? initialType);
  const [label, setLabel] = useState(initial?.label ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [width, setWidth] = useState(initial?.width ?? defaultSizes[type][0]);
  const [height, setHeight] = useState(initial?.height ?? defaultSizes[type][1]);
  const [x, setX] = useState(initial?.x ?? 70 + (count % 3) * 210);
  const [y, setY] = useState(initial?.y ?? 54 + (Math.floor(count / 3) % 3) * 95);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!label.trim()) return;
    const object: BoardObject = {
      ...initial, id: initial?.id ?? newId(), type, label: label.trim(), x, y, width, height,
      description: description.trim() || undefined,
    };
    onSave(object);
  }

  return <StudioDialog title={initial ? "Edit board object" : "Add a board object"} close={close}>
    <form className="ts-form" onSubmit={submit}>
      <label>Object type<select value={type} onChange={event => {
        const value = event.target.value as BoardObject["type"];
        const [nextWidth, nextHeight] = defaultSizes[value];
        setType(value); setWidth(nextWidth); setHeight(nextHeight);
        setX(left => Math.min(left, 760 - nextWidth)); setY(top => Math.min(top, 360 - nextHeight));
      }}>{Object.entries(objectTypes).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
      <label>Board label<input required autoFocus maxLength={120} value={label}
        placeholder={type === "equation" ? "3x + 7 = 22" : type === "number" ? "7" : "Enter a label"}
        onChange={event => setLabel(event.target.value)}/></label>
      <label>Spoken description <span className="ts-optional">(optional)</span><input maxLength={300} value={description}
        placeholder="What should students hear when exploring this object?" onChange={event => setDescription(event.target.value)}/></label>
      <details className="ts-geometry"><summary>Position and size</summary>
        <div className="ts-coordinate-fields">
          {([
            ["Left", x, setX, 0, 760 - width], ["Top", y, setY, 0, 360 - height],
            ["Width", width, setWidth, 8, 760 - x], ["Height", height, setHeight, 8, 360 - y],
          ] as const).map(([name, value, setter, min, max]) => <label key={name}>{name}<input type="number"
            required min={min} max={max} value={value} onChange={event => setter(Number(event.target.value))}/></label>)}
        </div>
      </details>
      <footer><button type="button" className="ts-btn" onClick={close}>Cancel</button>
        <button type="submit" className="ts-btn ts-primary" disabled={!label.trim()}>{initial ? "Save changes" : "Add to board"}</button></footer>
    </form>
  </StudioDialog>;
}
