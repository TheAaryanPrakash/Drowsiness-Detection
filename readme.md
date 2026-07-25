# Drowsiness Detection 😴 🚫 🚗

[![License: MIT](https://img.shields.io/badge/License-MIT-red.svg)](LICENSE.txt)

A computer vision system that watches a live webcam feed, tracks the
driver's eyes in real time, and raises an alert the moment it detects
sustained eye closure (drowsiness). It ships with a white-and-red themed
**web front end**: a live dashboard showing the webcam feed with real-time
stats, a full-screen flashing alert and alarm sound when drowsiness is
detected, and a "How It Works" page that walks through the eye-aspect-ratio
algorithm.

## Applications 🎯
This can be used by drivers or riders who tend to drive for long periods of
time, where fatigue can lead to accidents.

## Web App 🖥️

### Setup

```bash
python3 -m venv venv
source venv/bin/activate        # venv\Scripts\activate on Windows
pip install -r requirements.txt
```

> `dlib` needs CMake and a C++ compiler to build if no prebuilt wheel is
> available for your platform. On macOS: `brew install cmake`. On Ubuntu/Debian:
> `sudo apt install cmake build-essential`.

The 68-point facial landmark model (`models/shape_predictor_68_face_landmarks.dat`,
~95&nbsp;MB) is not tracked in this repo. Download and unpack it into `models/`:

```bash
curl -L -o models/shape_predictor_68_face_landmarks.dat.bz2 \
  http://dlib.net/files/shape_predictor_68_face_landmarks.dat.bz2
bzip2 -d models/shape_predictor_68_face_landmarks.dat.bz2
```

### Run

```bash
python3 app.py
```

Then open **http://localhost:5000** in your browser. Grant the browser tab
camera permission if the OS prompts for it.

- **Dashboard** (`/`) — live video feed, EAR readout, and a flashing
  red/white full-screen alert with an alarm tone when drowsiness is detected.
- **How It Works** (`/how-it-works`) — a full breakdown of the detection
  pipeline: face detection, 68-point facial landmarks, the EAR formula, and
  the tuning parameters.

A standalone desktop version (`Drowsiness_Detection.py`, OpenCV window +
Windows `winsound` beep) is also included and works without the web server.

### Dependencies

- `flask` — web server and front end
- `opencv-python` — video capture and image processing
- `dlib` — face detection and 68-point facial landmarks
- `imutils` — convenience helpers around OpenCV
- `scipy` — Euclidean distance for the EAR calculation

## Algorithm 👨‍🔬

Each eye is represented by 6 (x, y)-coordinates, starting at the left corner
of the eye and working clockwise around it.

<img src="assets/eye1.jpg" width="420">

The Eye Aspect Ratio (EAR) compares the vertical distance between the
eyelids to the horizontal width of the eye. It stays roughly constant while
the eyes are open and collapses toward zero as they close:

<img src="assets/eye2.png" width="420">

The app checks 20 consecutive frames; if the EAR stays below 0.25 for all of
them, an alert is triggered (a single blink isn't enough to trigger it):

<img src="assets/eye3.jpg" width="420">

See the in-app [How It Works](/how-it-works) page for the full formula and
pipeline breakdown, or the original technique write-up by Adrian Rosebrock:
[PyImageSearch — Drowsiness detection with OpenCV](https://www.pyimagesearch.com/2017/05/08/drowsiness-detection-opencv/).

## License

MIT — see [LICENSE.txt](LICENSE.txt).
