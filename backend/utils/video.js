import { createFile } from "mp4box";
import { check } from "./check.js";

export function validateVideo(file) {
  let valid = false;
  try {
    const parser = createFile(false);
    parser.onReady = ({ videoTracks }) => {
      const track = videoTracks[0];
      valid =
        videoTracks.length === 1 &&
        /^avc[13]\./.test(track.codec) &&
        track.nb_samples > 0 &&
        track.duration > 0 &&
        track.video.width > 0 &&
        track.video.height > 0 &&
        parser
          .getTrackSamplesInfo(track.id)
          .every((sample) => sample.offset + sample.size <= file.buffer.length);
    };
    parser.onError = () => {
      throw Error("Invalid container");
    };
    const bytes = Uint8Array.from(file.buffer).buffer;
    bytes.fileStart = 0;
    parser.appendBuffer(bytes);
    parser.flush();
  } catch {
    valid = false;
  }
  check(
    valid && file.mimetype === "video/mp4",
    "Choose a valid H.264 MP4 video up to 10 MB.",
  );
  return file.buffer;
}
