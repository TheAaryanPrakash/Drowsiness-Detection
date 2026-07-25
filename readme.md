# Drowsiness Detection 😴 🚫 🚗

[![](https://img.shields.io/github/license/sourcerer-io/hall-of-fame.svg?colorB=ff0000)](https://github.com/akshaybahadur21/Drowsiness_Detection/blob/master/LICENSE.txt)  [![](https://img.shields.io/badge/Akshay-Bahadur-brightgreen.svg?colorB=ff0000)](https://akshaybahadur.com)

This code can detect your eyes and alert when the user is drowsy. It now
ships with a white-and-red themed **web front end**: a live dashboard that
shows your webcam feed with real-time stats, flashes a full-screen alert and
plays an alarm the moment drowsiness is detected, plus a "How It Works" page
that walks through the eye-aspect-ratio algorithm.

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

The original desktop script (`Drowsiness_Detection.py`, OpenCV window +
Windows `winsound` beep) is still included and works standalone.

## Applications 🎯
This can be used by riders who tend to drive for a longer period of time that may lead to accidents

### Code Requirements 🦄
The example code is in Python ([version 2.7](https://www.python.org/download/releases/2.7/) or higher will work). 

### Dependencies

1) import cv2
2) import imutils
3) import dlib
4) import scipy
5) import flask (for the web front end)


### Description 📌

A computer vision system that can automatically detect driver drowsiness in a real-time video stream and then play an alarm if the driver appears to be drowsy.

### Algorithm 👨‍🔬

Each eye is represented by 6 (x, y)-coordinates, starting at the left-corner of the eye (as if you were looking at the person), and then working clockwise around the eye.

It checks 20 consecutive frames and if the Eye Aspect ratio is less than 0.25, Alert is generated.

<img src="https://github.com/akshaybahadur21/Drowsiness_Detection/blob/master/assets/eye1.jpg">


#### Relationship

<img src="https://github.com/akshaybahadur21/Drowsiness_Detection/blob/master/assets/eye2.png">

#### Summing up

<img src="https://github.com/akshaybahadur21/Drowsiness_Detection/blob/master/assets/eye3.jpg">


For more information, [see](https://www.pyimagesearch.com/2017/05/08/drowsiness-detection-opencv/)

### Results 📊

<img src="https://github.com/akshaybahadur21/BLOB/blob/master/drowsy.gif">


### Execution 🐉
To run the code, type `python Drowsiness_Detection.py`

```
python Drowsiness_Detection.py
```

###### Made with ❤️ and 🦙 by Akshay Bahadur

## 📌 Cite Us

To cite this guide, use the below format:
```
@article{Drowsiness_Detection,
author = {Bahadur, Akshay},
journal = {https://github.com/akshaybahadur21/Drowsiness_Detection},
month = {01},
title = {{Drowsiness_Detection}},
year = {2018}
}
```

## References 🔱
 
 -   Adrian Rosebrock, [PyImageSearch Blog](https://www.pyimagesearch.com/2017/05/08/drowsiness-detection-opencv/)

