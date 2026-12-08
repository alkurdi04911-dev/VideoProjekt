#!/usr/bin/env bash
# Video + Geräuschkulisse (+ optional Stimme) zusammenführen.
#
#   render/mux.sh build/video_noaudio.mp4 build/ambient.wav out.mp4               # ohne Stimme
#   render/mux.sh build/video_noaudio.mp4 build/ambient.wav out.mp4 stimme.mp3    # mit Stimme
#   render/mux.sh ... out.mp4 stimme.mp3 0.25    # Stimme um 0,25 s verschieben (falls nötig)
#
# Die Stimme (v4: render/stimme_v4.sh) beginnt bei t = 0 – alle Einblendungen sind auf ihre Zeitstempel abgestimmt.
# Die Geräuschkulisse wird unter der Stimme automatisch abgesenkt (Sidechain-Ducking).
set -euo pipefail
VIDEO=${1:?Video fehlt}
AMB=${2:?Geräuschkulisse fehlt}
OUT=${3:?Ausgabedatei fehlt}
VOICE=${4:-}
OFFSET=${5:-0}

if [[ -z "$VOICE" ]]; then
  ffmpeg -y -hide_banner -loglevel error -i "$VIDEO" -i "$AMB" \
    -filter_complex "[1:a]loudnorm=I=-22:TP=-2:LRA=14,aresample=48000[a]" \
    -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest "$OUT"
else
  DELAY_MS=$(python3 -c "print(max(0, round(float('$OFFSET') * 1000)))")
  # Beide Tonspuren bis zur Videolänge auffüllen, sonst endet der Mix mit der kürzeren Spur.
  # (Aufgefüllt wird hinter loudnorm; die Stimme läuft 3 s länger, weil sidechaincompress mit der
  #  Seitenkette endet und loudnorm seinen 3-s-Puffer erst am Ende ausgibt.)
  VDUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VIDEO")
  VPAD=$(python3 -c "print(float('$VDUR') + 3)")
  ffmpeg -y -hide_banner -loglevel error -i "$VIDEO" -i "$AMB" -i "$VOICE" \
    -filter_complex "\
[2:a]aresample=48000,adelay=${DELAY_MS}:all=1,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,apad=whole_dur=${VPAD},asplit=2[v][sc];\
[1:a]aresample=48000,loudnorm=I=-22:TP=-2:LRA=14,aresample=48000,volume=0.45,apad=whole_dur=${VDUR}[amb];\
[amb][sc]sidechaincompress=threshold=0.02:ratio=5:attack=30:release=600:makeup=1[duck];\
[duck][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.94[a]" \
    -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest "$OUT"
fi
echo "fertig: $OUT"
