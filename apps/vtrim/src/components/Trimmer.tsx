import { useEffect, useRef, useState } from "react";
import { Segmented } from "@devsam/ui/react/ui";
import { JobButton, Player, RangePicker, ResultCard, SoundNotice, useBlobUrl, useJob, useVideo, VideoDrop, VideoInfo, type Range } from "@devsam/ui/react/video";
import { baseName, downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { canCopy, cut, formatTime } from "@devsam/ui/lib/video";

export default function Trimmer() {
  const video = useVideo();
  const { media } = video;
  const [mode, setMode] = useState<"keep" | "remove">("keep");
  const [how, setHow] = useState<"exact" | "quick">("exact");
  const [range, setRange] = useState<Range>({ start: 0, end: 0 });
  const [time, setTime] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const job = useJob<Blob>();
  const out = useBlobUrl(job.result);

  useEffect(() => {
    if (!media) return;
    setRange({ start: 0, end: media.duration });
    setTime(0);
    job.reset();
  }, [media]);

  if (!media) return <VideoDrop video={video} makes="video" />;

  const seek = (t: number) => {
    player.current?.pause();
    setTime(t);
  };
  const picked = range.end - range.start;
  const left = mode === "keep" ? picked : media.duration - picked;
  const nothing = mode === "keep" ? picked >= media.duration - 0.05 : left < 0.05;
  const quick = mode === "keep" && how === "quick" && canCopy(media);
  const start = () =>
    void job.start((j) => {
      player.current?.pause();
      return cut(media, { ...j, ...range, mode, fast: quick });
    });

  return (
    <div className="space-y-5">
      <VideoInfo media={media} onClose={video.close} disabled={job.busy} />
      <SoundNotice media={media} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Player media={media} url={video.url} time={time} onTime={setTime} videoRef={player} />
        </div>
        <div className="min-w-0 space-y-4">
          <fieldset disabled={job.busy} className="min-w-0 space-y-4">
            <div>
              <span className="field-label">The part you choose</span>
              <Segmented label="The part you choose" value={mode} onChange={setMode} options={[{ value: "keep", label: "Keep it" }, { value: "remove", label: "Cut it out" }]} />
            </div>
            <RangePicker media={media} value={range} onChange={setRange} time={time} onSeek={seek} removing={mode === "remove"} />
            {mode === "keep" && canCopy(media) && (
              <div>
                <span className="field-label">How to cut</span>
                <Segmented label="How to cut" value={how} onChange={setHow} options={[{ value: "exact", label: "Clean" }, { value: "quick", label: "Quick" }]} />
                <p className="mt-2 text-xs text-subtle">
                  {how === "exact"
                    ? "Makes a new video with only the part you chose. Takes longer."
                    : "Takes seconds and keeps the full quality. A few seconds from before the start can stay hidden inside the file, so use Clean if you're cutting out something private."}
                </p>
              </div>
            )}
          </fieldset>
          <p className="text-sm font-semibold">{nothing ? (mode === "keep" ? "Move a handle to choose the part to keep." : "That would remove the whole video.") : `New length: ${formatTime(left)}`}</p>
          <JobButton job={job} onStart={start} disabled={nothing}>
            {mode === "keep" ? "Trim video" : "Cut it out"}
          </JobButton>
        </div>
      </div>
      {job.result && (
        <ResultCard title={`Your video is ready (${formatBytes(job.result.size)})`} label="Download video" onDownload={() => downloadBlob(job.result!, `${baseName(media.file.name)}-cut.mp4`)}>
          <video src={out || undefined} controls playsInline className="max-h-[50vh] w-full rounded-xl border-2 border-ink bg-[#111]" aria-label="The new video" />
        </ResultCard>
      )}
    </div>
  );
}
