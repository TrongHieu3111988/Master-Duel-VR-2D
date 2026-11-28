#!/usr/bin/env bash
set -euo pipefail

: "${MDVR_QA_OUTPUT:?Set the output directory for the completed V9.4 recordings}"
: "${MDVR_V93_EVIDENCE:?Set the directory for same-timecode V9.3 runtime recordings}"

for camera in A B; do
  ffmpeg -y -hide_banner -loglevel error -threads 2 -i "$MDVR_V93_EVIDENCE/V93-$camera.mp4" \
    -threads 2 -i "$MDVR_QA_OUTPUT/Benchmark-$camera.mp4" -filter_complex_threads 1 \
    -filter_complex "[0:v]scale=640:360,pad=640:388:0:28:0x091628,drawtext=text='V9.3    CAMERA $camera':x=14:y=6:fontsize=16:fontcolor=white[left];[1:v]scale=640:360,pad=640:388:0:28:0x091628,drawtext=text='V9.4    CAMERA $camera':x=14:y=6:fontsize=16:fontcolor=white[right];[left][right]hstack=inputs=2:shortest=1[v]" \
    -map '[v]' -map '1:a?' -c:v libx264 -threads 2 -crf 29 -c:a copy -preset fast -pix_fmt yuv420p -movflags +faststart \
    "$MDVR_QA_OUTPUT/Compare-$camera.mp4"
done

ffmpeg -y -hide_banner -loglevel error \
  -threads 2 -i "$MDVR_V93_EVIDENCE/V93-I-A.mp4" -threads 2 -i "$MDVR_QA_OUTPUT/Benchmark-I-A.mp4" \
  -threads 2 -i "$MDVR_V93_EVIDENCE/V93-I-B.mp4" -threads 2 -i "$MDVR_QA_OUTPUT/Benchmark-I-B.mp4" \
  -filter_complex_threads 1 \
  -filter_complex "[0:v]scale=640:360,pad=640:386:0:26:0x091628,drawtext=text='V9.3    CAMERA A':x=14:y=5:fontsize=16:fontcolor=white[al];[1:v]scale=640:360,pad=640:386:0:26:0x091628,drawtext=text='V9.4    CAMERA A':x=14:y=5:fontsize=16:fontcolor=white[ar];[2:v]scale=640:360,pad=640:386:0:26:0x091628,drawtext=text='V9.3    CAMERA B':x=14:y=5:fontsize=16:fontcolor=white[bl];[3:v]scale=640:360,pad=640:386:0:26:0x091628,drawtext=text='V9.4    CAMERA B':x=14:y=5:fontsize=16:fontcolor=white[br];[al][ar]hstack=shortest=1[a];[bl][br]hstack=shortest=1[b];[a][b]vstack=shortest=1[v]" \
  -map '[v]' -map '1:a?' -c:v libx264 -threads 2 -crf 30 -c:a copy -preset fast -pix_fmt yuv420p -movflags +faststart \
  "$MDVR_QA_OUTPUT/Compare-Ogre.mp4"
