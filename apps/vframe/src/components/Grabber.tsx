import { useEffect, useRef, useState } from "react";
import { Icon, icons, Segmented } from "@devsam/ui/react/ui";
import { Field } from "@devsam/ui/react/form";
import { JobButton, Player, TimeField, useJob, useVideo, VideoDrop, VideoInfo } from "@devsam/ui/react/video";
import { baseName, downloadBlob, zipBlobs } from "@devsam/ui/lib/files";
import { formatTime, frameImages, frameTime, IMAGE_EXT, timesEvery, type ImageType } from "@devsam/ui/lib/video";

/** More than this in one ZIP can run a phone out of memory. */
const MOST = 200;

export default function Grabber() {
  const video = useVideo();
  const { media } = video;
  const [time, setTime] = useState(0);
  const [type, setType] = useState<ImageType>("image/jpeg");
  const [gap, setGap] = useState("5");
  const [saved, setSaved] = useState("");
  const player = useRef<HTMLVideoElement>(null);
  const one = useJob<void>();
  const many = useJob<void>();

  useEffect(() => {
    if (!media) return;
    setTime(0);
    setSaved("");
    setGap(String(Math.max(1, Math.ceil(media.duration / 20))));
    one.reset();
    many.reset();
  }, [media]);

  if (!media) return <VideoDrop video={video} makes="pictures" />;

  const busy = one.busy || many.busy;
  const frame = 1 / media.fps;
  const last = Math.max(0, media.duration - frame);
  const go = async (t: number, move: -1 | 0 | 1 = 0) => {
    player.current?.pause();
    try {
      const to = await frameTime(media, Math.min(last, Math.max(0, t)), move);
      // Past the last frame there's nothing to show.
      if (to < media.duration) setTime(to);
    } catch {
      one.reset();
    }
  };
  const now = () => player.current?.currentTime ?? time;
  const nameAt = (t: number) => `${baseName(media.file.name)}-${formatTime(t, 2).replaceAll(":", "m").replace(".", "s")}.${IMAGE_EXT[type]}`;

  const saveOne = () =>
    void one.start(async (j) => {
      player.current?.pause();
      const at = now();
      for await (const f of frameImages(media, [at], type, j.signal)) {
        downloadBlob(f.blob, nameAt(at));
        setSaved(`Saved the picture at ${formatTime(at, 2)}.`);
      }
    });

  const step = Number(gap.replace(",", "."));
  const times = step > 0 ? timesEvery(0, media.duration, step, MOST + 1) : [];
  const saveMany = () =>
    void many.start(async (j) => {
      player.current?.pause();
      const files: { name: string; blob: Blob }[] = [];
      for await (const f of frameImages(media, times, type, j.signal)) {
        files.push({ name: nameAt(f.time), blob: f.blob });
        j.onProgress(files.length / times.length);
      }
      downloadBlob(await zipBlobs(files), `${baseName(media.file.name)}-frames.zip`);
      setSaved(`Saved ${files.length} pictures in a ZIP file.`);
    });

  return (
    <div className="space-y-5">
      <VideoInfo media={media} onClose={video.close} disabled={busy} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Player media={media} url={video.url} time={time} onTime={setTime} videoRef={player} />
          <div className="flex flex-wrap items-end gap-3">
            <button type="button" className="btn" disabled={busy || time <= 0} onClick={() => void go(now(), -1)}>
              <Icon d={icons.left} /> Frame
            </button>
            <button type="button" className="btn" disabled={busy || time >= last} onClick={() => void go(now(), 1)}>
              Frame <Icon d={icons.right} />
            </button>
            <div className="w-32">
              <TimeField label="Go to" value={time} max={last} digits={2} onChange={(t) => void go(t)} />
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-5">
          <div>
            <span className="field-label">Save as</span>
            <Segmented<ImageType> label="Save as" value={type} onChange={setType} options={[{ value: "image/jpeg", label: "JPG" }, { value: "image/png", label: "PNG" }]} />
          </div>
          <div className="space-y-2">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={saveOne}>
              <Icon d={icons.download} /> Save this frame
            </button>
            <p className="text-xs text-subtle">
              {media.width} × {media.height} pixels, the video's full size.
            </p>
            {one.error && <p className="text-sm font-semibold text-danger" role="alert">{one.error}</p>}
          </div>
          <div className="space-y-3 border-t-2 border-ink pt-4">
            <fieldset disabled={busy}>
              <Field label="Or save a picture every (seconds)" value={gap} onChange={setGap} inputMode="decimal" hint={times.length > MOST ? `That's more than ${MOST} pictures. Choose a longer gap.` : times.length ? `${times.length} ${times.length === 1 ? "picture" : "pictures"} in a ZIP file.` : "Type a number, like 2 or 0.5."} />
            </fieldset>
            <JobButton job={many} onStart={saveMany} disabled={busy || !times.length || times.length > MOST}>
              Save them all
            </JobButton>
          </div>
          {saved && <p className="text-sm font-semibold" role="status">{saved}</p>}
        </div>
      </div>
    </div>
  );
}
