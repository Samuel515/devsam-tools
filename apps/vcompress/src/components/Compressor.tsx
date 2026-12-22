import { useEffect, useRef, useState } from "react";
import { Segmented } from "@devsam/ui/react/ui";
import { Field, Select } from "@devsam/ui/react/form";
import { JobButton, Player, ResultCard, SoundNotice, useBlobUrl, useJob, useVideo, VideoDrop, VideoInfo } from "@devsam/ui/react/video";
import { baseName, downloadBlob, pctChange } from "@devsam/ui/lib/files";
import { compress, RESOLUTIONS, type Compressed, type QualityLevel } from "@devsam/ui/lib/video";

const MB = 1_000_000;
/** Limits are given in MB of a million bytes, so every size here is too. */
const inMB = (bytes: number) => (bytes < MB ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / MB).toFixed(1)} MB`);
/** Limits people run into, in MB. Checked in December 2026. */
const SIZES = [
  { mb: 10, label: "10 MB" },
  { mb: 20, label: "20 MB (Discord, free)" },
  { mb: 25, label: "25 MB (Gmail)" },
  { mb: 64, label: "64 MB (WhatsApp, slow connection)" },
  { mb: 100, label: "100 MB (WhatsApp)" },
];

export default function Compressor() {
  const video = useVideo();
  const { media } = video;
  const [goal, setGoal] = useState<"size" | "quality">("size");
  const [size, setSize] = useState("other");
  const [other, setOther] = useState("");
  const [level, setLevel] = useState<QualityLevel>("balanced");
  const [short, setShort] = useState("own");
  const [sound, setSound] = useState(true);
  const [time, setTime] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const job = useJob<Compressed>();
  const out = useBlobUrl(job.result?.blob);

  const mb = (media?.file.size ?? 0) / MB;
  const sizes = SIZES.filter((s) => s.mb < mb);
  const own = media ? Math.min(media.width, media.height) : 0;

  useEffect(() => {
    if (!media) return;
    // The largest limit the video doesn't already meet, or half its size for a small video.
    const fits = SIZES.filter((s) => s.mb < media.file.size / MB);
    setSize(fits.length ? String(fits.at(-1)!.mb) : "other");
    setOther(String(Math.max(0.1, Math.round(((media.file.size / MB) * 5)) / 10)));
    setShort("own");
    setTime(0);
    job.reset();
  }, [media]);

  if (!media) return <VideoDrop video={video} makes="video" />;

  const target = size === "other" ? Number(other.replace(",", ".")) : Number(size);
  const badSize = goal === "size" && !(target > 0);
  const start = () =>
    void job.start((j) => {
      player.current?.pause();
      setAttempt(0);
      return compress(media, { ...j, short: short === "own" ? null : Number(short), targetBytes: goal === "size" ? target * MB : null, level, keepSound: sound, onRetry: setAttempt });
    });
  const r = job.result;

  return (
    <div className="space-y-5">
      <VideoInfo media={media} onClose={video.close} disabled={job.busy} size={inMB} />
      <SoundNotice media={media} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Player media={media} url={video.url} time={time} onTime={setTime} videoRef={player} />
        </div>
        <div className="min-w-0 space-y-4">
          <fieldset disabled={job.busy} className="min-w-0 space-y-4">
            <div>
              <span className="field-label">Aim for</span>
              <Segmented label="Aim for" value={goal} onChange={setGoal} options={[{ value: "size", label: "A file size" }, { value: "quality", label: "A quality" }]} />
            </div>
            {goal === "size" ? (
              <>
                {sizes.length > 0 && <Select label="Largest size" value={size} onChange={setSize} options={[...sizes.map((s) => ({ value: String(s.mb), label: s.label })), { value: "other", label: "Another size" }]} />}
                {size === "other" && <Field label="Size in MB" value={other} onChange={setOther} inputMode="decimal" hint={`Your video is ${inMB(media.file.size)}.`} />}
              </>
            ) : (
              <div>
                <span className="field-label">Quality</span>
                <Segmented<QualityLevel> label="Quality" value={level} onChange={setLevel} options={[{ value: "smaller", label: "Smaller" }, { value: "balanced", label: "Balanced" }, { value: "better", label: "Better" }]} />
              </div>
            )}
            <Select
              label={goal === "size" ? "Largest picture" : "Picture size"}
              value={short}
              onChange={setShort}
              options={[{ value: "own", label: `Same as now (${own}p)` }, ...RESOLUTIONS.filter((x) => x < own).map((x) => ({ value: String(x), label: `${x}p` }))]}
            />
            {goal === "size" && <p className="text-xs text-subtle">The picture may be made smaller than this if the size you chose needs it.</p>}
            {media.audio && (
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Keep the sound
              </label>
            )}
          </fieldset>
          <JobButton job={job} onStart={start} disabled={badSize} note={attempt ? `still too big, trying smaller (${attempt + 1} of 3)` : ""}>
            Compress video
          </JobButton>
        </div>
      </div>
      {r &&
        (r.smaller ? (
          <ResultCard
            title={r.fits ? `Done: ${inMB(media.file.size)} is now ${inMB(r.blob.size)} (${pctChange(media.file.size, r.blob.size)}%)` : `This is as small as it gets: ${inMB(r.blob.size)}`}
            label="Download video"
            onDownload={() => downloadBlob(r.blob, `${baseName(media.file.name)}-small.mp4`)}
          >
            {!r.fits && <p className="text-sm">That's still over the size you chose. Cut the video shorter, or choose a larger size.</p>}
            <p className="font-mono text-xs text-subtle">
              {r.width} × {r.height} · MP4
            </p>
            <video src={out || undefined} controls playsInline className="max-h-[50vh] w-full rounded-xl border-2 border-ink bg-[#111]" aria-label="The smaller video" />
          </ResultCard>
        ) : (
          <p className="card p-4 text-sm font-semibold" role="status">
            Your video is already well compressed. The new file came out no smaller, so keep the original, or choose a lower quality or picture size.
          </p>
        ))}
    </div>
  );
}
