export async function loadModel() {
  const vision = await import("/vendor/mediapipe/vision_bundle.mjs");
  const fileset = await vision.FilesetResolver.forVisionTasks("/vendor/mediapipe/wasm");
  const base = { modelAssetPath: "/vendor/mediapipe/pose_landmarker_lite.task" };
  const opts = { runningMode: "VIDEO", numPoses: 1 };
  try {
    return await vision.PoseLandmarker.createFromOptions(fileset,
      { ...opts, baseOptions: { ...base, delegate: "GPU" } });
  } catch {
    return vision.PoseLandmarker.createFromOptions(fileset, { ...opts, baseOptions: base });
  }
}

export async function openCamera(video) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480, facingMode: "user" }, audio: false });
  video.srcObject = stream;
  await video.play();
  return stream;
}

export function stopStream(stream) {
  stream?.getTracks().forEach(t => t.stop());
}
