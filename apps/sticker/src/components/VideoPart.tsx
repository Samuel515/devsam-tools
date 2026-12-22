// Choosing a short part of a video. Loaded only for videos, because the video library is large.
import { useEffect, useRef, useState } from "react";
import { JobButton, Player, RangePicker, useJob, useVideo, VideoInfo, type Range } from "@devsam/ui/react/video";
import { Spinner } from "@devsam/ui/react/ui";
import { formatTime, takeFrames, unsupportedReason } from "@devsam/ui/lib/video";
import { LONGEST } from "../lib/plan";

const FPS = 12;
const SECONDS = LONGEST / 1000;

export default function VideoPart({ file, onFrames, onClose }: { file: File; onFrames: (frames: ImageData[], ms: number) => void; onClose: () => void }) {
  const video = useVideo();
  const { media } = video;
  const [range, setRange] = useState<Range>({ start: 0, end: 0 });
  const [time, setTime] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const job = useJob<true>();
  const reason = unsupportedReason("pictures");

  useEffect(() => {
    if (!reason) void video.open(file);
  }, [file]);
  useEffect(() => {
    if (media) setRange({ start: 0, end: Math.min(3, media.duration) });
  }, [media]);

  if (reason || video.error)
    return (
      <div className="space-y-3">
        <p className="text-sm font-semibold text-danger" role="alert">{reason || video.error}</p>
        <button type="button" className="btn btn-sm" onClick={onClose}>Another file</button>
      </div>
    );
  if (!media) return <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>;

  const start = () =>
    void job.start(async (j) => {
      player.current?.pause();
      const frames = await takeFrames(media, { ...j, ...range, fps: FPS, max: 512 });
      if (!frames.length) throw new Error("There are no pictures in this part of the video.");
      onFrames(frames, 1000 / FPS);
      return true;
    });
  return (
    <div className="space-y-5">
      <VideoInfo media={media} onClose={onClose} disabled={job.busy} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Player media={media} url={video.url} time={time} onTime={setTime} videoRef={player} />
        </div>
        <div className="min-w-0 space-y-4">
          <fieldset disabled={job.busy} className="min-w-0">
            <RangePicker media={media} value={range} onChange={setRange} time={time} longest={SECONDS} onSeek={(t) => { player.current?.pause(); setTime(t); }} />
          </fieldset>
          <p className="text-sm font-semibold">{formatTime(range.end - range.start)} long. Two or three seconds look best, and {SECONDS} is the most a sticker can have.</p>
          <JobButton job={job} onStart={start}>Use this part</JobButton>
        </div>
      </div>
    </div>
  );
}
