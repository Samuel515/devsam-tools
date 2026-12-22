import { useEffect, useRef, useState } from "react";
import { Select } from "@devsam/ui/react/form";
import { JobButton, Player, RangePicker, ResultCard, useBlobUrl, useJob, useVideo, VideoDrop, VideoInfo, type Range } from "@devsam/ui/react/video";
import { baseName, downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { formatTime, MP3_BITRATES, toMp3 } from "@devsam/ui/lib/video";

const NAMES: Record<(typeof MP3_BITRATES)[number], string> = { 128: "128 kbps, fine for speech", 192: "192 kbps, good for music", 256: "256 kbps, high", 320: "320 kbps, highest" };

export default function Mp3Maker() {
  const video = useVideo(false);
  const { media } = video;
  const [kbps, setKbps] = useState("192");
  const [part, setPart] = useState(false);
  const [range, setRange] = useState<Range>({ start: 0, end: 0 });
  const [time, setTime] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const job = useJob<Blob>();
  const out = useBlobUrl(job.result);

  useEffect(() => {
    if (!media) return;
    setRange({ start: 0, end: media.duration });
    setPart(false);
    setTime(0);
    job.reset();
  }, [media]);

  if (!media) return <VideoDrop video={video} makes="sound" />;

  const seconds = part ? range.end - range.start : media.duration;
  const start = () =>
    void job.start((j) => {
      player.current?.pause();
      return toMp3(media, { ...j, kbps: Number(kbps), ...(part ? range : {}) });
    });

  return (
    <div className="space-y-5">
      <VideoInfo media={media} onClose={video.close} disabled={job.busy} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Player media={media} url={video.url} time={time} onTime={setTime} videoRef={player} />
        </div>
        <div className="min-w-0 space-y-4">
          {media.audio ? (
            <>
              <fieldset disabled={job.busy} className="min-w-0 space-y-4">
                <Select label="Quality" value={kbps} onChange={setKbps} options={MP3_BITRATES.map((b) => ({ value: String(b), label: NAMES[b] }))} />
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={part} onChange={(e) => setPart(e.target.checked)} /> Only save a part of it
                </label>
                {part && (
                  <RangePicker
                    media={media}
                    value={range}
                    onChange={setRange}
                    time={time}
                    onSeek={(t) => {
                      player.current?.pause();
                      setTime(t);
                    }}
                  />
                )}
              </fieldset>
              <p className="text-sm font-semibold">
                {formatTime(seconds, 0)} of sound, about {formatBytes((seconds * Number(kbps) * 1000) / 8)}
              </p>
              <JobButton job={job} onStart={start}>
                Make MP3
              </JobButton>
            </>
          ) : (
            <p className="font-semibold" role="alert">
              This video has no sound to save, or the sound is in a format this browser can't read.
            </p>
          )}
        </div>
      </div>
      {job.result && (
        <ResultCard title={`Your MP3 is ready (${formatBytes(job.result.size)})`} label="Download MP3" onDownload={() => downloadBlob(job.result!, `${baseName(media.file.name)}.mp3`)}>
          <audio src={out || undefined} controls className="w-full" aria-label="The MP3" />
        </ResultCard>
      )}
    </div>
  );
}
