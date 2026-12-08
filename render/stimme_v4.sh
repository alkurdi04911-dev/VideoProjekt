#!/usr/bin/env bash
# Sprecherspur v4 zusammensetzen: Bastian (Deutsch, ElevenLabs Take 1) + echte Rezitation von
# Scheich Yasser ad-Dosari (Fuṣṣilat 41:30, al-Ḥadīd 57:12 – audio/quran/, von everyayah.com).
#
#   render/stimme_v4.sh <bastian_take1.mp3> build/stimme_v4.wav
#
# Schnittpunkte (Sekunden in Bastians Aufnahme) liegen in den [long pause]-Stellen nach
# „Allah, der Erhabene, sagt:“ (110,0 / 110,3) und „Allah sagt:“ (137,5 / 137,8).
# Ergebnis-Zeitleiste (passt zu src/timeline.js):
#   0 – 110,0 Bastian | 110,4 Yasser 41:30 | 139,21 Bastian | 166,81 Yasser 57:12 | 199,05 Bastian … 239,5
set -euo pipefail
BASTIAN=${1:?Bastian-MP3 fehlt}
OUT=${2:?Ausgabedatei fehlt}
DIR=$(cd "$(dirname "$0")/.." && pwd)
Y1="$DIR/audio/quran/yasser_ad-dosari_041030.mp3"
Y2="$DIR/audio/quran/yasser_ad-dosari_057012.mp3"
FMT="aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"
NORM_B="loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000"
NORM_Y="loudnorm=I=-17:TP=-1.5:LRA=11,aresample=48000"

ffmpeg -y -hide_banner -loglevel error -i "$BASTIAN" -i "$Y1" -i "$Y2" -filter_complex "\
[0:a]$FMT,asplit=3[b1][b2][b3];\
[b1]atrim=0:110.0,asetpts=PTS-STARTPTS,afade=t=out:st=109.9:d=0.1,$NORM_B[p1];\
[b2]atrim=110.3:137.5,asetpts=PTS-STARTPTS,afade=t=in:d=0.05,afade=t=out:st=27.1:d=0.1,$NORM_B[p2];\
[b3]atrim=start=137.8,asetpts=PTS-STARTPTS,afade=t=in:d=0.05,$NORM_B[p3];\
[1:a]$FMT,afade=t=in:d=0.05,afade=t=out:st=27.6:d=0.5,$NORM_Y[y1];\
[2:a]$FMT,afade=t=in:d=0.05,afade=t=out:st=31.0:d=0.5,$NORM_Y[y2];\
anullsrc=r=48000:cl=stereo,atrim=0:0.4,$FMT[s1];\
anullsrc=r=48000:cl=stereo,atrim=0:0.7,$FMT[s2];\
anullsrc=r=48000:cl=stereo,atrim=0:0.4,$FMT[s3];\
anullsrc=r=48000:cl=stereo,atrim=0:0.7,$FMT[s4];\
[p1][s1][y1][s2][p2][s3][y2][s4][p3]concat=n=9:v=0:a=1,$FMT[a]" \
  -map "[a]" -c:a pcm_s16le "$OUT"
echo "fertig: $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
