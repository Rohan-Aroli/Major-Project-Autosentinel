# AUTOSENTINEL – DRIVER FATIGUE STATE AND FLEET MONITORING SYSTEM

## Project overview

This project monitors a driver through a webcam. It detects a face and facial landmarks, measures eye and mouth movement, estimates head pose, and uses those measurements to classify the driver’s state.

The project can also save live state, trip information, important events, and driver scores to Supabase. A desktop dashboard displays the camera feed and live measurements.

The archive contains a `carla_codes/` folder, but that code was used exclusively for simulation testing. CARLA is **not required** to install or run the driver monitoring system described here.

### Main capabilities

- Detect a face and locate eye, mouth, and facial landmarks.
- Measure eye openness, eye closure over time, blink activity, and mouth opening.
- Detect prolonged eye closure, yawning, and changes in head orientation.
- Classify the current driver state, including `NORMAL`, `DROWSY`, and `UNRESPONSIVE`.
- Collect an individual driver baseline during calibration.
- Show the camera feed, state, and live measurements in a desktop dashboard.
- Optionally save driver, trip, live state, event, frame, and score data through Supabase.

> The state and score calculations are software estimates based on camera measurements. They are not a medical diagnosis or a substitute for a validated vehicle safety system.

## Software and equipment

- Windows 10 or 11
- Python 3.12, 64-bit recommended
- A webcam available as camera device `0`
- PowerShell
- Internet access and a Supabase project for database and image-storage features

Python libraries are listed in `face_detection_codes/requirements.txt`. They include OpenCV, MediaPipe, NumPy, FastAPI, Uvicorn, Streamlit, Supabase, and `python-dotenv`. The desktop dashboard uses Tkinter and Pillow.

## Detailed project structure

```text
project-root/
│
├── face_detection_codes/
│   ├── main.py
│   ├── dashboard.py
│   ├── streamlit_app.py
│   ├── start_dashboard.pyw
│   ├── requirements.txt
│   │
│   ├── backend/
│   │   ├── Streaming_frames_endpoint.py
│   │   ├── database_writer.py
│   │   ├── frame_uploader.py
│   │   ├── push_metrics.py
│   │   ├── supabase_client.py
│   │   └── db_schema_supabase.md
│   │
│   ├── core/
│   │   ├── camera_capture.py
│   │   ├── driver_manager.py
│   │   ├── driver_state_classifier.py
│   │   ├── enhanced_driver_state_classifier.py
│   │   ├── frame_bridge.py
│   │   ├── logger.py
│   │   └── system_mode_manager.py
│   │
│   ├── detection/
│   │   ├── face_detection.py
│   │   ├── eye_landmark_extractor.py
│   │   ├── mouth_landmark_extractor.py
│   │   └── head_pose_estimator.py
│   │
│   ├── metrics/
│   │   ├── baseline_calibration.py
│   │   ├── drowsiness_detector.py
│   │   ├── ear_calculator.py
│   │   ├── mar_calculator.py
│   │   ├── microsleep_detector.py
│   │   └── yawn_detector.py
│   │
│   ├── DriverScore/
│   │   ├── component_scores.py
│   │   ├── config.py
│   │   ├── db_repository.py
│   │   ├── driver_score.py
│   │   ├── historical_features.py
│   │   ├── models.py
│   │   ├── normalization.py
│   │   ├── profile_scores.py
│   │   ├── scoring_pipeline.py
│   │   └── trip_features.py
│   │
│   ├── calibration/
│   │   ├── calibration_tester.py
│   │   └── driver_registration.py
│   │
│   ├── config/
│   ├── shared/
│   ├── baselines/
│   ├── Tests/
│   ├── extraction testing/
│   └── driver_score_integration_notes/
│
├── shared/
├── Main.py
├── System_paths_config.py
├── subprocess_launcher.py
├── requirements_main.txt
├── carla_codes/                 # Simulation testing code; not required to run the monitor
└── .github/
    └── workflows/
        └── ci.yml
```

Some folders, such as `.venv/` and per-driver baseline files, are created or populated when the project is set up or run.

### What the main folders and files do

| Folder or file | Purpose |
|---|---|
| `face_detection_codes/main.py` | Runs the live camera processing loop. It initializes detection and measurement modules, loads or asks for a driver profile, handles calibration or monitoring, and coordinates database writes. |
| `face_detection_codes/dashboard.py` | Starts the Tkinter desktop dashboard. It shows the camera feed, current state, and selected measurements while the monitoring engine runs. |
| `face_detection_codes/streamlit_app.py` | Contains an alternative dashboard implementation using Streamlit. |
| `face_detection_codes/start_dashboard.pyw` | Windows Python launcher file associated with starting the dashboard. |
| `face_detection_codes/backend/` | Handles Supabase setup and database writing, event-frame uploads, metric publishing, and the FastAPI frame-streaming endpoint. |
| `face_detection_codes/core/` | Contains camera capture, state and mode management, driver management, frame sharing, and logging helpers. |
| `face_detection_codes/detection/` | Detects faces and extracts eye and mouth landmarks. It also estimates head pose from facial points. |
| `face_detection_codes/metrics/` | Calculates measurements from landmarks and applies the live drowsiness, yawn, microsleep, and calibration logic. |
| `face_detection_codes/DriverScore/` | Extracts trip and historical features, normalizes them, combines score components, and saves score history through its repository. |
| `face_detection_codes/calibration/` | Includes calibration and driver-registration support utilities. |
| `face_detection_codes/config/` | Holds JSON configuration and calibration data included in the archive. |
| `face_detection_codes/shared/` and root `shared/` | Hold JSON files used to share scores or driver-state information between parts of the project. |
| `face_detection_codes/baselines/` | Stores driver-specific baseline JSON files created by calibration when the application runs from the face detection folder. |
| `face_detection_codes/Tests/` | Contains Python test files for score, backend, normalization, feature, and monitoring behavior. |
| `face_detection_codes/extraction testing/` | Contains standalone scripts for experimenting with landmark and extraction functions. |
| `face_detection_codes/driver_score_integration_notes/` | Contains explanatory design notes for the driver-score work. The code and configuration files determine what is currently calculated. |
| `requirements.txt` | Lists dependencies for the face monitoring component. |
| `backend/db_schema_supabase.md` | Documents expected database tables and policies. It is a Markdown reference, not a SQL migration file. |
| `carla_codes/` | Simulation testing code, excluded from the face monitoring installation and run steps below. |

## How the processing pipeline works

1. **Capture a frame:** OpenCV reads images from the computer’s webcam.
2. **Detect a face:** The face detector finds the face region in the frame.
3. **Extract landmarks:** The eye and mouth extractors identify points used for measurements. Head-pose estimation uses selected face points.
4. **Calculate measurements:** The system calculates eye openness, mouth opening, and head orientation, then updates blink, closure, yawn, and microsleep tracking.
5. **Calibrate or classify:** If no saved baseline is available for the driver, the application collects one. Otherwise, it classifies the current driver state using thresholds and rules.
6. **Display and publish data:** The dashboard displays the frame and measurements. When Supabase is configured, the backend can write live state and supported events.
7. **Finalize trip scoring:** The score pipeline uses trip and historical data available through its repository to calculate and store score records.

## Mathematics and logic used

The formulas use stacked fraction lines and Unicode symbols so they remain readable in Markdown previews.

### 1. Landmark distance

The system measures the straight-line distance between two facial landmarks using the Euclidean distance formula:

```text
             ______________________________
d(pᵢ, pⱼ) = √   (xᵢ − xⱼ)² + (yᵢ − yⱼ)²
```

Here, pᵢ = (xᵢ, yᵢ) and pⱼ = (xⱼ, yⱼ) are points in the camera image.

### 2. Eye Aspect Ratio (EAR)

EAR estimates how open an eye is from six eye landmarks:

```text
             d(p₂, p₆) + d(p₃, p₅)
EAR =        ─────────────────────
                  2 × d(p₁, p₄)
```

The numerator represents two vertical eye distances; the denominator represents horizontal eye width. A lower EAR indicates a more closed-looking eye. The application calculates EAR for each eye and averages the two values.

To reduce sudden changes between frames, the project smooths the average EAR:

```text
Smoothed EARₜ = (0.3 × EARₜ) + (0.7 × Smoothed EARₜ₋₁)
```

### 3. PERCLOS-style eye-closure measure

The application keeps a rolling window of up to 90 frames. A frame counts as “closed” when the smoothed EAR is below the current eye-closure threshold. It calculates the fraction of closed frames in that window:

```text
                    Closed frames in window
Raw PERCLOS =        ───────────────────────
                    Total frames in window
```

The raw value is then smoothed over time:

```text
PERCLOSₜ = (0.85 × PERCLOSₜ₋₁) + (0.15 × Raw PERCLOSₜ)
```

The code calls this value PERCLOS. Because it uses a frame-based window, the window’s duration in seconds depends on the camera’s effective frame rate.

### 4. Blink tracking

A closed-eye period counts as a blink when its duration is between 0.1 and 0.8 seconds, inclusive:

```text
0.1 seconds ≤ Blink duration ≤ 0.8 seconds
```

The displayed blink count is the number of qualifying closures in the most recent 60 seconds. The application also tracks the average duration of recorded closures.

### 5. Live drowsiness score

The live drowsiness detector combines PERCLOS, average closure duration, and recent blink count. First, it limits the blink contribution to a maximum of 1:

```text
                            Blink count in last 60 seconds
Normalized blink count = ───────────────────────────────────
                                        20
```

The drowsiness score is:

```text
D = (0.5 × P) + [0.3 × min(C, 1.0)] + [0.2 × min(Normalized blink count, 1.0)]
```

Where:

- **D** = live drowsiness score
- **P** = smoothed PERCLOS value
- **C** = average closure duration in seconds

This is an internal indicator used by the live classifier. It is different from the trip-level Driver Score.

### 6. Mouth Aspect Ratio (MAR) and yawn detection

MAR estimates mouth opening using eight mouth landmarks. The implementation uses three vertical distances and one horizontal mouth-width distance:

```text
             d(p₂, p₈) + d(p₃, p₇) + d(p₄, p₆)
MAR =        ───────────────────────────────────
                          3 × d(p₁, p₅)
```

The yawn detector considers the mouth open when **MAR > 0.6**. It counts a yawn when the mouth remains above that threshold for at least **1 second**.

### 7. Microsleep tracking

The microsleep detector starts timing when EAR falls below the eye-closure threshold. A closure lasting at least 2 seconds is recorded as a microsleep when the eyes reopen:

```text
Microsleep event when closure duration ≥ 2 seconds
```

The live state classifier also uses prolonged closure when deciding whether to mark the driver `UNRESPONSIVE`.

### 8. Head-pose estimation

The head-pose estimator uses six facial landmarks and a generic 3D face model. OpenCV’s `solvePnP` method estimates the face’s rotation and position relative to the camera. The application converts the estimated rotation into pitch, yaw, and roll angles.

These angles are approximate because the estimator uses a generic face model and estimates camera parameters from the image dimensions.

### 9. Calibration and individual baselines

When a saved baseline is not found, the application collects valid measurements for 60 seconds. It calculates the arithmetic mean of each measurement:

```text
             Sum of collected values
Mean value = ────────────────────────
             Number of collected values
```

It saves baseline values such as EAR, MAR, PERCLOS, blink rate, closure duration, and head-pose angles in a driver-specific JSON file under `baselines/`.

The enhanced classifier uses baseline values to set some thresholds. For example, its closed-eye EAR threshold is derived from the driver’s mean EAR and bounded between 0.16 and 0.30. Calibration adjusts selected thresholds; it does not train a machine-learning model.

### 10. Driver-state classification

The enhanced classifier uses rule-based points rather than a trained classifier model. It adds points for signals such as low EAR, elevated PERCLOS, a high live drowsiness score, prolonged closure, microsleep, yawning, and head-angle changes.

- A combined rule score of **6 or more** results in `DROWSY`.
- Failure to detect a face or eyes for **4 seconds** can result in `UNRESPONSIVE`.
- An eye closure of **4 seconds** can result in `UNRESPONSIVE`.
- The classifier requires a period of healthy readings before returning from `DROWSY` or `UNRESPONSIVE` to `NORMAL`.

The exact rules and thresholds are in `face_detection_codes/core/enhanced_driver_state_classifier.py`. Results depend on the camera feed and calibration.

### 11. Trip features and historical aggregation

The DriverScore pipeline can derive features from stored trip data, including average PERCLOS, time spent drowsy, drowsy episodes per hour, yawns per hour, microsleeps per hour, and event risk per hour.

For irregularly spaced metric records, the project calculates a time-weighted average:

```text
             Σ(valueᵢ × intervalᵢ)
Average =    ─────────────────────
                 Σ(intervalᵢ)
```

Here, `intervalᵢ` is the time for which a recorded value is treated as representative.

Historical aggregation accounts for trip duration and recency. The recency factor decreases exponentially with trip age:

```text
Recency weight => R = e⁻⁰·⁰¹Δd
```

The weight for a trip’s continuous features is:

```text
Trip weight = Trip duration in hours × Recency weight
```

This gives longer and more recent trips more influence on selected historical averages.

### 12. Normalized component scores

For configured risk measures, the code maps values to a 0–100 score where lower risk produces a higher score:

```text
If x ≤ L:        Score = 100

If x ≥ U:        Score = 0

Otherwise:       U − x
                 ─────── × 100
                 U − L
```

Here, **x** is the measured risk value, **L** is the lower bound, and **U** is the upper bound.

The configured PERCLOS bounds are **L = 0.125** and **U = 0.30**. Other measures have their own configured bounds. The score module labels some of these as provisional engineering values, so they should be reviewed and calibrated against suitable data before being treated as validated thresholds.

### 13. Trip-level Driver Score

The Driver Score combines normalized component scores. In the formulas below, each component score is on a 0–100 scale, where higher means better performance.

The configured overall formula is:

```text
Driver Score =  (0.35 × F) + (0.25 × S) + (0.15 × A) + (0.15 × E) + (0.10 × H)
```

The configured component formulas are:

```text
F = (0.30 × P) + (0.25 × M) + (0.15 × Y) + (0.20 × D) + (0.10 × U)
```

```text
M = (0.50 × Mᵣ) + (0.30 × Mₐ) + (0.20 × Mₘₐₓ)
```

```text
Y = (0.70 × Yᵣ) + (0.30 × Yₐ)
```

```text
D = (0.70 × Dₜ) + (0.30 × Dₑ)
```

```text
A = (0.45 × Aᵣ) + (0.45 × Aₜ) + (0.10 × B)
```

```text
S = (0.40 × Eᵣ) + (0.25 × Bᵣ) + (0.20 × A𝚌) + (0.15 × T)
```

The score pipeline renormalizes the weights when one or more component values are unavailable:

```text
                                       Σ(weightᵢ × scoreᵢ)
         Available weighted score = ────────────────────────
                                           Σ(weightᵢ)
``` 

In the current normalizer, braking, acceleration, and steering scores are placeholders. If those values are unavailable, the safety formula uses the available safety components and renormalizes their weights.

Critical events can limit the score:

```text
One critical event:            Final score = min(raw score, 75)
Two or more critical events:    Final score = min(raw score, 50)
No critical events:             Final score = raw score
```

The score pipeline calculates a score for the current trip and an aggregate score using the driver’s trip history. The stored raw score represents the current trip; the final score incorporates historical trips and historical critical-event constraints.

#### Abbreviations

| Abbreviation | Meaning |
|---|---|
| **F** | Fatigue score |
| **S** | Safety score |
| **A** | Attention score |
| **E** | Experience score from the driver profile |
| **H** | Health score from the driver profile |
| **P** | Normalized PERCLOS score |
| **M** | Combined microsleep score |
| **Mᵣ** | Normalized microsleep rate score |
| **Mₐ** | Normalized average microsleep duration score |
| **Mₘₐₓ** | Normalized maximum microsleep duration score |
| **Y** | Combined yawn score |
| **Yᵣ** | Normalized yawn rate score |
| **Yₐ** | Normalized average yawn duration score |
| **D** | Combined drowsiness score |
| **Dₜ** | Normalized percentage of trip time spent drowsy |
| **Dₑ** | Normalized drowsy episode rate score |
| **U** | Normalized unresponsive-event rate score |
| **Aᵣ** | Normalized distraction rate score |
| **Aₜ** | Normalized distracted-time percentage score |
| **B** | Normalized blink deviation score compared with the driver baseline |
| **Eᵣ** | Normalized emergency risk rate score |
| **Bᵣ** | Normalized braking score; currently a placeholder |
| **A𝚌** | Normalized acceleration score; currently a placeholder |
| **T** | Normalized steering score; currently a placeholder |

The configured weights are engineering values in the project. The score also depends on the availability and quality of Supabase trip, metric, event, and driver-profile data. It is distinct from the live drowsiness score.
## Installation and execution

### 1. Download and extract the project

Extract the project ZIP. Open PowerShell and change to the extracted project folder:

```powershell
cd "C:\path\to\driver-monitoring-project-add-ci-workflow"
```

### 2. Install Python

Install Python 3.12 (64-bit) and make sure it is available in PowerShell:

```powershell
python --version
```

The output should show Python 3.12.x. If `python` is not recognized, install Python and enable the option to add it to PATH, or use `py -3.12` in the commands below.

### 3. Create an environment and install libraries

From the project root:

```powershell
py -3.12 -m venv face_detection_codes\.venv
.\face_detection_codes\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r .\face_detection_codes\requirements.txt
```

If PowerShell blocks environment activation, allow it for the current PowerShell window and activate again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\face_detection_codes\.venv\Scripts\Activate.ps1
```

### 4. Configure Supabase

Create `face_detection_codes/.env` with your own Supabase credentials:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_KEY=YOUR_SUPABASE_KEY
```

The archive does not include credentials. Do not commit or share a `.env` file containing credentials, and do not place a Supabase service-role key in a shared project folder.

The application expects Supabase tables for driver profiles, trips, live state, frames, events, metrics, baselines, and driver scores. See `face_detection_codes/backend/db_schema_supabase.md` for the project reference. It is documentation, not a SQL migration; configure the tables and access policies in Supabase before relying on database writes.

For incident image uploads, create a Storage bucket named `driver-feed` and configure its policies for the upload and URL behavior required by the application.

### 5. Start the desktop dashboard

Connect the webcam and close other applications that may be using it. From the project root, run:

```powershell
.\face_detection_codes\.venv\Scripts\Activate.ps1
python .\face_detection_codes\dashboard.py
```

Enter an employee ID or driver UUID when prompted.

- If the driver exists in Supabase, enter that driver’s ID.
- For a new driver, enter an ID and provide a name when prompted.
- Keep the driver’s face visible and well lit during calibration.
- The dashboard displays the camera feed, current state, and selected measurements.

Use **Stop monitoring** to end the dashboard session.

### Console alternative

To run the camera loop without the Tkinter dashboard:

```powershell
.\face_detection_codes\.venv\Scripts\Activate.ps1
python .\face_detection_codes\main.py
```

Enter a driver ID in the terminal. Press **Esc** in the video window or **Ctrl+C** in the terminal to stop monitoring.

The code opens camera device `0`. If your webcam uses a different index, update the `cv2.VideoCapture(0, ...)` call in `face_detection_codes/main.py`.

## Troubleshooting

- **`SUPABASE_URL missing from .env file` or `SUPABASE_KEY missing from .env file`:** Check that `face_detection_codes/.env` exists and contains both values.
- **Camera cannot be opened:** Connect the webcam, close other applications using it, and check the camera index in `face_detection_codes/main.py`.
- **Driver lookup or registration fails:** Check the Supabase connection, table structure, and access policies. Confirm that the entered ID is correct.
- **Incident frame upload fails:** Confirm that the `driver-feed` bucket exists and that its policies allow the required upload and URL behavior.
- **Database writes fail:** Live camera processing may still run, but trip history, events, scores, and image uploads may be incomplete or unavailable until Supabase configuration and permissions are corrected.
- **Dashboard starts but the camera feed is blank:** Check camera permissions, lighting, and whether another program is using the webcam.

## Notes about the supplied archive

- The `carla_codes/` folder contains simulation testing code and is not required by the driver monitoring setup described here.
- `requirements_main.txt`, `Main.py`, `System_paths_config.py`, and `subprocess_launcher.py` are associated with a separate simulation/testing launcher. They are not used by the dashboard commands in this README.
- The archive’s `Instructions,.txt` contains machine-specific CARLA path notes. They are not needed to install or run the face monitoring system.
- Supabase score generation depends on database records and configured profile data. A configured score formula does not guarantee that every score component has live data available.