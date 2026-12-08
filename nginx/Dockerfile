# Этап 1: скачиваем MediaPipe Pose (JS, WASM и модель) и отдаём их со своего домена.
# Нужен доступ в интернет при сборке (docker compose build).
FROM node:20-alpine AS vendor
WORKDIR /build
ARG MEDIAPIPE_VERSION=0.10.14
RUN npm init -y >/dev/null \
 && npm install --no-audit --no-fund @mediapipe/tasks-vision@${MEDIAPIPE_VERSION} \
 && mkdir -p /out/vendor/mediapipe/wasm \
 && cp node_modules/@mediapipe/tasks-vision/vision_bundle.mjs /out/vendor/mediapipe/ \
 && cp node_modules/@mediapipe/tasks-vision/wasm/* /out/vendor/mediapipe/wasm/ \
 && wget -q -O /out/vendor/mediapipe/pose_landmarker_lite.task \
      https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task

# Этап 2: nginx
FROM nginx:1.25-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx/snippets/ /etc/nginx/snippets/
COPY frontend/ /usr/share/nginx/html/
COPY --from=vendor /out/vendor/ /usr/share/nginx/html/vendor/
