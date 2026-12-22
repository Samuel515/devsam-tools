import { useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { SoundEditor } from "@devsam/ui/react/sound";
import { SOUND_ACCEPT, SOUND_HINT } from "@devsam/ui/lib/sound";

export default function AudioTrimmer() {
  const [file, setFile] = useState<File | null>(null);
  if (file)
    return (
      <SoundEditor
        file={file}
        closeLabel="Another file"
        onClose={() => setFile(null)}
        onBroken={
          <p className="text-sm">
            Is it a video? Use <a className="font-semibold underline" href="/video-to-mp3/">Video to MP3</a> to save its sound first.
          </p>
        }
      />
    );
  return <Dropzone onFiles={(f) => setFile(f[0]!)} accept={SOUND_ACCEPT} multiple={false} title="Add an audio file" hint={SOUND_HINT} />;
}
