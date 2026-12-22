import { useEffect, useRef, useState } from "react";
import { Segmented } from "@devsam/ui/react/ui";
import { Select } from "@devsam/ui/react/form";
import { JobButton, Player, RangePicker, ResultCard, useBlobUrl, useJob, useVideo, VideoDrop, VideoInfo, type Range } from "@devsam/ui/react/video";
import { baseName, downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { formatTime, GIF_RATES, gifFrames, MAX_GIF_FRAMES, toGif } from "@devsam/ui/lib/video";

const WIDTHS = [240, 320, 480, 640];
const FIRST = 4;

export default function GifMaker() {
  const video = useVideo();
  const { media } = video;
  const [range, setRange] = useState<Range>({ start: 0, end: 0 });
  const [width, setWidth] = useState("320");
  const [rate, setRate] = useState("10");
  const [time, setTime] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const job = useJob<Blob>();
  const out = useBlobUrl(job.result);
  const fps = Number(rate);
  const longest = MAX_GIF_FRAMES / fps;

  useEffect(() => {
    if (!media) return;
    setRange({ start: 0, end: Math.min(FIRST, media.duration) });
    setWidth(media.width < 320 ? "own" : "320");
    setTime(0);
    job.reset();
  }, [media]);

  if (!media) return <VideoDrop video={video} makes="pictures" />;

  const w = width === "own" ? media.width : Number(width);
  const frames = gifFrames({ ...range, fps });
  const tooLong = frames > MAX_GIF_FRAMES;
  const start = () =>
    void job.start((j) => {
      player.current?.pause();
      return toGif(media, { ...j, ...range, fps, width: w });
    });

  return (
    <div className="space-y-5">
      <VideoInfo media={media} onClose={video.close} disabled={job.busy} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Player media={media} url={video.url} time={time} onTime={setTime} videoRef={player} />
        </div>
        <div className="min-w-0 space-y-4">
          <fieldset disabled={job.busy} className="min-w-0 space-y-4">
            <RangePicker
              media={media}
              value={range}
              onChange={setRange}
              time={time}
              longest={longest}
              onSeek={(t) => {
                player.current?.pause();
                setTime(t);
              }}
            />
            <Select
              label="Width"
              value={width}
              onChange={setWidth}
              options={[...WIDTHS.filter((x) => x < media.width).map((x) => ({ value: String(x), label: `${x} pixels` })), ...(media.width <= 800 ? [{ value: "own", label: `Same as the video (${media.width})` }] : [])]}
            />
            <div>
              <span className="field-label">Frames a second</span>
              <Segmented label="Frames a second" value={rate} onChange={setRate} options={GIF_RATES.map((r) => ({ value: String(r), label: String(r) }))} />
              <p className="mt-2 text-xs text-subtle">More frames look smoother and make a bigger file.</p>
            </div>
          </fieldset>
          <p className="text-sm font-semibold">
            {tooLong ? `Choose ${longest} seconds or less at ${fps} frames a second.` : `${formatTime(range.end - range.start)} long, ${frames} frames`}
          </p>
          <JobButton job={job} onStart={start} disabled={tooLong}>
            Make GIF
          </JobButton>
        </div>
      </div>
      {job.result && (
        <ResultCard title={`Your GIF is ready (${formatBytes(job.result.size)})`} label="Download GIF" onDownload={() => downloadBlob(job.result!, `${baseName(media.file.name)}.gif`)}>
          {out && <img src={out} alt="The finished GIF" className="max-h-[50vh] max-w-full rounded-xl border-2 border-ink" />}
          {job.result.size > 10_000_000 && <p className="text-sm">That's large for a GIF. For a smaller file, choose a shorter part, a smaller width or fewer frames a second.</p>}
        </ResultCard>
      )}
    </div>
  );
}
