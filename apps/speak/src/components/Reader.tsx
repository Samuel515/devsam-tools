import { useEffect, useMemo, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { useStored } from "@devsam/ui/react/ui";
import { firstVoice, readingSeconds, sortVoices, splitSentences } from "@devsam/ui/lib/speech";
import { formatTime } from "@devsam/ui/lib/time";

const SPEEDS = ["0.6", "0.8", "0.9", "1", "1.1", "1.25", "1.5", "1.75", "2"];
/** Text files larger than this are more likely to be data than something to listen to. */
const MOST = 2_000_000;

const languageName = (tag: string) => {
  try {
    return new Intl.DisplayNames(undefined, { type: "language" }).of(tag.replace("_", "-")) ?? tag;
  } catch {
    return tag;
  }
};

export default function Reader() {
  const [text, setText] = useStored("speak-text", "");
  const [saved, setSaved] = useStored("speak-voice", "");
  const [rate, setRate] = useStored("speak-rate", "1");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null);
  const [state, setState] = useState<"edit" | "reading" | "paused">("edit");
  const [at, setAt] = useState(0);
  const [error, setError] = useState("");
  // Speech that's cancelled still reports back, sometimes late. Only the newest turn is listened to.
  const turn = useRef(0);
  const speaking = useRef<SpeechSynthesisUtterance | null>(null);
  const here = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return setVoices([]);
    const look = () => {
      const list = synth.getVoices();
      if (list.length) setVoices(sortVoices(list, navigator.languages));
    };
    look();
    synth.addEventListener?.("voiceschanged", look);
    const late = setTimeout(() => setVoices((v) => v ?? []), 4000);
    return () => {
      clearTimeout(late);
      synth.removeEventListener?.("voiceschanged", look);
      turn.current++;
      synth.cancel();
    };
  }, []);

  const voice = useMemo(() => voices?.find((v) => v.voiceURI === saved) ?? (voices ? firstVoice(voices, navigator.languages) : null), [voices, saved]);
  const sentences = useMemo(() => splitSentences(text, voice?.lang.replace("_", "-")), [text, voice]);

  const hush = () => {
    turn.current++;
    speaking.current = null;
    window.speechSynthesis.cancel();
  };

  const read = (from: number, using = voice, speed = rate) => {
    hush();
    const mine = turn.current;
    if (!using) return;
    if (from >= sentences.length) {
      setState("edit");
      return setAt(0);
    }
    setError("");
    setState("reading");
    setAt(from);
    const u = new SpeechSynthesisUtterance(sentences[from]!.text);
    u.voice = using;
    u.lang = using.lang;
    u.rate = Number(speed);
    let begun = false;
    const failed = (why: string) => {
      if (turn.current !== mine) return;
      hush();
      setState("paused");
      setError(why);
    };
    // Some voices are listed but never make a sound.
    const wait = setTimeout(() => !begun && failed("This voice didn't start. Choose another one, or check your connection if it's an online voice."), 8000);
    u.onstart = () => {
      begun = true;
      clearTimeout(wait);
    };
    u.onend = () => {
      clearTimeout(wait);
      if (turn.current === mine) read(from + 1, using, speed);
    };
    u.onerror = (e) => {
      clearTimeout(wait);
      if (e.error !== "canceled" && e.error !== "interrupted") failed(e.error === "network" ? "This voice needs a connection. Check yours, or choose a voice on this device." : "This voice stopped working. Choose another one.");
    };
    // Kept, because Chrome can drop an utterance nobody holds and then never say it ended.
    speaking.current = u;
    window.speechSynthesis.speak(u);
  };

  useEffect(() => {
    here.current?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const pause = () => {
    // The browser's own pause ends the speech on Android, so this stops and later repeats the sentence instead.
    hush();
    setState("paused");
  };
  const stop = () => {
    hush();
    setState("edit");
    setAt(0);
    setError("");
  };
  const openFile = async (f: File) => {
    setError("");
    if (f.size > MOST) return setError("That file is too long. Choose one smaller than 2 MB.");
    setText(await f.text());
  };

  if (voices && !voices.length)
    return (
      <p className="card p-4 font-semibold" role="alert">
        This browser has no voices to read with. Try Chrome, Edge or Safari, or add a voice in your device's language or accessibility settings.
      </p>
    );

  const groups = [...new Set(voices?.map((v) => v.lang) ?? [])];
  const left = readingSeconds(sentences.slice(state === "edit" ? 0 : at).map((s) => s.text).join(" "), Number(rate));
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <div className="min-w-0">
          <label className="field-label" htmlFor="speak-voice">
            Voice
          </label>
          <select
            id="speak-voice"
            className="select"
            disabled={!voices}
            value={voice?.voiceURI ?? ""}
            onChange={(e) => {
              setSaved(e.target.value);
              const v = voices!.find((x) => x.voiceURI === e.target.value)!;
              if (state === "reading") read(at, v);
            }}
          >
            {!voice && <option value="">{voices ? "Choose a voice" : "Looking for voices…"}</option>}
            {groups.map((g) => (
              <optgroup key={g} label={languageName(g)}>
                {voices!
                  .filter((v) => v.lang === g)
                  .map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name}
                      {v.localService ? "" : " (online, sends your text)"}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label className="field-label" htmlFor="speak-rate">
            Speed
          </label>
          <select
            id="speak-rate"
            className="select"
            value={rate}
            onChange={(e) => {
              setRate(e.target.value);
              if (state === "reading") read(at, voice, e.target.value);
            }}
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s === "1" ? "Normal" : `${s}×`}
              </option>
            ))}
          </select>
        </div>
      </div>
      {voice && !voice.localService && (
        <p className="card p-3 text-sm font-semibold" role="alert">
          This is an online voice. The text is sent to the company that runs it, usually the maker of your browser. For anything private, choose a voice without “online” beside it.
        </p>
      )}
      {state === "edit" ? (
        <div className="space-y-3">
          <label className="field-label" htmlFor="speak-text">
            Text to read
          </label>
          <textarea id="speak-text" className="textarea" rows={12} value={text} placeholder="Paste or type something here." onChange={(e) => setText(e.target.value)} />
          <Dropzone compact onFiles={(f) => void openFile(f[0]!)} accept=".txt,text/plain" multiple={false} title="Or open a text file" hint="TXT" />
        </div>
      ) : (
        <div>
          <p className="field-label">Press a sentence to read from there</p>
          <div className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap rounded-xl border-[2.5px] border-ink bg-elev p-4 text-lg leading-relaxed">
            {sentences.map((s, i) => (
              <span key={s.start}>
                {text.slice(i ? sentences[i - 1]!.end : 0, s.start)}
                <button ref={i === at ? here : undefined} type="button" aria-current={i === at || undefined} className="inline cursor-pointer whitespace-pre-wrap text-left hover:underline aria-[current]:bg-yellow aria-[current]:text-[#111]" style={{ display: "inline", font: "inherit" }} onClick={() => read(i)}>
                  {s.text}
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {state === "edit" ? (
          <button type="button" className="btn btn-primary" disabled={!sentences.length || !voice} onClick={() => read(0)}>
            Read aloud
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={() => (state === "reading" ? pause() : read(at))}>
              {state === "reading" ? "Pause" : "Carry on"}
            </button>
            <button type="button" className="btn" onClick={stop}>
              Stop and edit
            </button>
          </>
        )}
        {state === "edit" && text && (
          <button type="button" className="btn btn-ghost" onClick={() => setText("")}>
            Clear
          </button>
        )}
        {sentences.length > 0 && (
          <span className="text-sm text-subtle">
            {state === "edit" ? "Takes about" : "About"} {formatTime(left, 0)}
            {state === "edit" ? "" : " left"}
          </span>
        )}
      </div>
      {error && (
        <p className="text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
