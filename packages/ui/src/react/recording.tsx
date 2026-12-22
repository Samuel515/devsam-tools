// Pieces shared by the recorders and the webcam test.
import { useEffect, useState } from "react";
import { devicesOf } from "../lib/capture";
import { Select } from "./form";

/** Asks before the page closes, so a recording isn't lost by accident. */
export function useLeaveWarning(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [on]);
}

/** The recorded time, updated a few times a second while `read` is set. */
export function useClock(read: (() => number) | null) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!read) return setSeconds(0);
    const show = () => setSeconds(read());
    show();
    const t = setInterval(show, 200);
    return () => clearInterval(t);
  }, [read]);
  return seconds;
}

/** Shows nothing until the browser gives the names, which is after a device has been allowed once. */
export function DevicePicker({ kind, label, value, onChange, refresh }: { kind: "audioinput" | "videoinput"; label: string; value: string; onChange: (id: string) => void; /** Change it to look again, for example after permission is given. */ refresh: unknown }) {
  const [list, setList] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    let gone = false;
    const look = () => void devicesOf(kind).then((l) => !gone && setList(l), () => {});
    look();
    navigator.mediaDevices?.addEventListener?.("devicechange", look);
    return () => {
      gone = true;
      navigator.mediaDevices?.removeEventListener?.("devicechange", look);
    };
  }, [kind, refresh]);
  if (list.length < 2) return null;
  return <Select label={label} value={list.some((d) => d.id === value) ? value : list[0]!.id} onChange={onChange} options={list.map((d) => ({ value: d.id, label: d.name }))} />;
}
