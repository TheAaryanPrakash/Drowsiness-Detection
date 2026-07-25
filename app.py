"""
Flask web front end for the Drowsiness Detection project.

Runs a dlib/OpenCV eye-aspect-ratio (EAR) detector in a background thread,
streams the annotated webcam feed to the browser over MJPEG, and exposes a
small JSON status API that the front end polls to drive the on-screen
drowsiness alert.
"""

import threading
import time

import cv2
import dlib
import imutils
from flask import Flask, Response, jsonify, render_template
from imutils import face_utils
from scipy.spatial import distance

EAR_THRESHOLD = 0.25
CONSEC_FRAMES = 20
SHAPE_PREDICTOR_PATH = "models/shape_predictor_68_face_landmarks.dat"
CAMERA_INDEX = 0
PORT = 8000

# Binds to localhost only by default. The video feed has no authentication,
# so anyone who can reach this address can watch your webcam — switch to
# "0.0.0.0" only if you deliberately want it reachable from other devices
# on your network (e.g. viewing from a phone), and understand that risk.
HOST = "127.0.0.1"

ALERT_COLOR = (0, 0, 255)  # BGR red
EYE_COLOR = (0, 200, 0)


def eye_aspect_ratio(eye):
    a = distance.euclidean(eye[1], eye[5])
    b = distance.euclidean(eye[2], eye[4])
    c = distance.euclidean(eye[0], eye[3])
    return (a + b) / (2.0 * c)


class DrowsinessDetector:
    """Owns the camera, runs detection on a background thread, and
    exposes the latest annotated JPEG frame plus a status dict that the
    Flask routes read from. All shared state is behind self.lock."""

    def __init__(self):
        self.lock = threading.Lock()
        self.frame_bytes = None
        self.status = {
            "ready": False,
            "error": None,
            "camera_ok": False,
            "face_detected": False,
            "drowsy": False,
            "ear": 0.0,
            "ear_threshold": EAR_THRESHOLD,
            "consec_frames": CONSEC_FRAMES,
            "counter": 0,
            "alert_count": 0,
        }
        self._stop = False
        self._thread = None

    def start(self):
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()

    def stop(self):
        self._stop = True

    def _set_error(self, message):
        with self.lock:
            self.status["error"] = message
            self.status["ready"] = True

    def _run(self):
        try:
            detector = dlib.get_frontal_face_detector()
            predictor = dlib.shape_predictor(SHAPE_PREDICTOR_PATH)
        except Exception as exc:  # missing/corrupt model file
            self._set_error(f"Could not load face landmark model: {exc}")
            return

        (l_start, l_end) = face_utils.FACIAL_LANDMARKS_68_IDXS["left_eye"]
        (r_start, r_end) = face_utils.FACIAL_LANDMARKS_68_IDXS["right_eye"]

        cap = cv2.VideoCapture(CAMERA_INDEX)
        if not cap.isOpened():
            self._set_error(
                "Could not access the webcam. Check camera permissions "
                "and that no other app is using it."
            )
            return

        flag = 0
        alert_count = 0

        with self.lock:
            self.status["ready"] = True
            self.status["camera_ok"] = True

        while not self._stop:
            ok, frame = cap.read()
            if not ok:
                self._set_error("Lost connection to the webcam.")
                break

            frame = imutils.resize(frame, width=640)
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            subjects = detector(gray, 0)

            face_detected = False
            ear = 0.0
            drowsy = False

            for subject in subjects:
                face_detected = True
                shape = face_utils.shape_to_np(predictor(gray, subject))

                left_eye = shape[l_start:l_end]
                right_eye = shape[r_start:r_end]
                ear = (eye_aspect_ratio(left_eye) + eye_aspect_ratio(right_eye)) / 2.0

                cv2.drawContours(frame, [cv2.convexHull(left_eye)], -1, EYE_COLOR, 1)
                cv2.drawContours(frame, [cv2.convexHull(right_eye)], -1, EYE_COLOR, 1)

                if ear < EAR_THRESHOLD:
                    flag += 1
                    if flag >= CONSEC_FRAMES:
                        drowsy = True
                        cv2.putText(
                            frame, "ALERT! DROWSINESS DETECTED", (15, 30),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.7, ALERT_COLOR, 2,
                        )
                else:
                    if flag >= CONSEC_FRAMES:
                        alert_count += 1
                    flag = 0

                break  # only track the first detected face

            if not face_detected:
                flag = 0

            cv2.putText(
                frame, f"EAR: {ear:.2f}", (15, frame.shape[0] - 15),
                cv2.FONT_HERSHEY_SIMPLEX, 0.55, (60, 60, 60), 2,
            )

            ok, buffer = cv2.imencode(".jpg", frame)
            if ok:
                with self.lock:
                    self.frame_bytes = buffer.tobytes()
                    self.status.update({
                        "camera_ok": True,
                        "face_detected": face_detected,
                        "drowsy": drowsy,
                        "ear": round(float(ear), 3),
                        "counter": flag,
                        "alert_count": alert_count,
                        "error": None,
                    })

            time.sleep(0.01)

        cap.release()

    def get_frame(self):
        with self.lock:
            return self.frame_bytes

    def get_status(self):
        with self.lock:
            return dict(self.status)


detector = DrowsinessDetector()

app = Flask(__name__)


def mjpeg_generator():
    blank_delay = 0.05
    while True:
        frame = detector.get_frame()
        if frame is None:
            time.sleep(blank_delay)
            continue
        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n" + frame + b"\r\n"
        )
        time.sleep(0.03)


@app.route("/")
def index():
    return render_template("index.html", active="dashboard")


@app.route("/how-it-works")
def how_it_works():
    return render_template("how_it_works.html", active="how")


@app.route("/video_feed")
def video_feed():
    return Response(
        mjpeg_generator(), mimetype="multipart/x-mixed-replace; boundary=frame"
    )


@app.route("/api/status")
def api_status():
    return jsonify(detector.get_status())


if __name__ == "__main__":
    detector.start()
    app.run(host=HOST, port=PORT, debug=False, threaded=True)
