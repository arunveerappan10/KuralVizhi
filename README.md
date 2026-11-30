# KuralVizhi AI · குரல்விழி

**Hear the Knowledge. See the Meaning.**

**Live demo: [kuralvizhi-ai.vercel.app](https://kuralvizhi-ai.vercel.app)**. Open [Right-Angled Triangles](https://kuralvizhi-ai.vercel.app/#/student/demo-geometry) in Chrome or Edge, select **Use voice**, and ask *which one is the hypotenuse* or *கர்ணம் எது*. The two demo lessons are always available. Lessons created in Teacher Studio on the hosted copy are temporary ([details](#deploy-on-vercel)).

When a teacher says “Move this number to the other side,” a transcript loses the identity of *this number*. KuralVizhi saves the spoken words, the teacher’s gesture, the selected object, and the board at that moment. A student can return to the highlighted **7** in **3x + 7 = 22** after the board has been erased.

KuralVizhi is a local-first hackathon prototype with a teacher studio, a student lesson library, and two fictional English–Tamil demonstration lessons. Its binding and question-retrieval engines use deterministic rules and run without API keys.

## Run with Docker Compose

From the repository root, run the following with a Docker engine and the Compose plugin.

```sh
docker compose up --build
```

Open [KuralVizhi at localhost:3000](http://localhost:3000). The build installs dependencies, compiles the production app, and runs the automated suite. The running container serves the built React app and its API with one Express process on `0.0.0.0:3000`. Initial image and package downloads require network access. Application startup requires no external service, credentials, or `.env` file.

Check service health at [the health endpoint](http://localhost:3000/api/health), or run `docker compose ps`. The named volume `lessons` stores user lessons and audio under `/app/data`. To stop the application and retain lessons, run `docker compose down`.

## Run directly with Node.js

Use Node.js 22.12 or later with npm.

```sh
npm ci
npm run build
npm start
```

Open [the application](http://localhost:3000). For development, run `npm run dev`. The local defaults are port `3000` and data directory `./data`. Set `PORT` or `DATA_DIR` in the process environment to override them. The optional names and defaults are listed in [the environment example](.env.example).

### Voice input

Use Chrome or Edge, and open the app at `localhost` or over HTTPS. Browsers block the microphone and speech recognition on other plain-HTTP addresses, such as `http://<server-ip>:3000`. Firefox has no speech recognition. Typed questions and explanations work in every browser.

## Deploy on Vercel

Vercel serves the app over HTTPS, so voice input works for anyone who opens the link in Chrome or Edge.

1. Open [vercel.com/new](https://vercel.com/new) and import this GitHub repository.
2. Keep the detected settings. [vercel.json](vercel.json) sets the install and build commands. `npm run build:vercel` writes the static site and a bundled API function to `.vercel/output`.
3. Select **Deploy**, then open the `.vercel.app` address and check `/api/health`.

From a terminal, `npx vercel` creates a preview deployment and `npx vercel --prod` deploys to production.

On Vercel, the API runs as a serverless function ([server/vercel.ts](server/vercel.ts)) and saves lessons under `/tmp`:

- The two demonstration lessons are built in and always available.
- Lessons created in Teacher Studio last only while a function instance stays warm. They can disappear after a quiet period or a redeployment. Use Docker Compose with its named volume for lasting storage.
- Vercel limits each request to 4.5 MB, so a lesson with many audio clips or photos may fail to save.

## Three-minute demonstration

| Time | Action | What to look for |
| --- | --- | --- |
| 0:00–0:35 | Open **Student Workspace**, then **Linear Equations**. Ask **Which number was moved?** | The saved original equation highlights **7**. **Answer evidence** quotes “Move this number to the other side.” at **00:06**. Select **Show on board** to focus the referenced visual. |
| 0:35–1:05 | Ask **Why did the teacher subtract seven?**, then **What happened in the previous step?** | The first answer opens **3x = 22 − 7** and the explanation at **00:14**. The second recalls the preceding board. The previous-step question is relative to the board currently on screen. |
| 1:05–1:30 | Choose **Board erased** in **Board history**. Select **தமிழ்** and ask **அசல் சமன்பாட்டைக் காட்டு.** | The original equation returns. Expand the original teacher statement beneath the Tamil translation. **Read aloud** uses a device voice when available. |
| 1:30–2:00 | Return to the library, open **Right-Angled Triangles**, and ask **கர்ணம் எது?** or **Which side is the hypotenuse?** | Side **AC** is highlighted in the saved diagram. The evidence identifies its length and position opposite the right angle at B. |
| 2:00–3:00 | In **Teacher Studio**, create a **New lesson** titled *Moving a constant*, subject *Mathematics*. Add a **Number** labelled **7**. Type “Move this number to the other side.” Click the **7** while that transcript is open, then **Add explanation**. Select **Publish lesson**, wait for **Saved locally**, and open **Student view**. Ask **7**. | A real selection and transcript create a binding using the same engine as the examples. The published lesson can retrieve that quotation, object, and timestamp. |

## Teacher Studio

1. Choose **New lesson** and enter its title, subject, and language. Choose **My lessons** to reopen personal drafts and published lessons.
2. Add text, equations, numbers, or shapes to the whiteboard. Separate terms into individual objects when students need to reference a particular term. Select an object to edit, move, or remove it. Each board change creates a new snapshot.
3. For voice capture, obtain participants’ permission, check the consent box, and select **Start capture**. The recording indicator is visible while the microphone is active. Point to the relevant object during the explanation and select **Stop capture**. Review or type the transcript before choosing **Add explanation**. Typing an explanation and selecting its object works without microphone permission.
4. Use the binding review controls to inspect the saved board and select the intended target of an unresolved explanation. A teacher can also correct an existing association. **Board history** lets you inspect prior states. Select **Return to live board** to resume editing.
5. Select **Publish lesson** to make it available in Student Workspace. **Unpublish** removes it from the student library. **Delete lesson** asks for confirmation and removes that authored lesson, including its board history and audio clips.

### Physical classroom capture

Choose **Open classroom capture** in Teacher Studio. Enable the camera with participant consent, or choose a local MP4 or WebM file of up to 20 MiB. Microphone audio has its own opt-in control. Select **Record video** for a clip of up to 30 seconds, then play or download the recording before closing the dialog.

Use **Save board image** while viewing the camera or a video frame. Each lesson can hold up to eight JPEGs of up to 160 KiB each. Each image has a lesson timestamp, and a frame taken from playback also records its offset in the video. The source video stays in the browser. Published lessons show the saved images under **Classroom photos** in Student Workspace. Teachers can remove an image in the capture dialog. Semantic questions use teacher-authored SVG objects and confirmed explanations.

## Student Workspace

Browse published lessons or search by title or subject. Each lesson has a read-only board, a navigable timeline, timestamped explanations, and a question field. Select **Use voice** and ask aloud, or type a question. Words appear in the question field while you speak. Check the transcript and submit it. Natural spoken phrasings such as *which one is the hypotenuse*, *so why did the teacher subtract seven* or *கர்ணம் எது சொல்லுங்க* retrieve the same evidence as the suggested questions. Student questions are held in page memory.

Each successful answer opens a saved board version and identifies the linked object, the source quotation, the display timestamp, and the binding’s confirmation status. For the bilingual samples, **தமிழ்** displays an authored Tamil translation and preserves access to the original English quotation. **Read aloud** is synthesized speech. **Original teacher recording** appears when an actual clip is attached. The two fictional sample lessons have scripted text and gestures.

| Lesson | English question | Tamil question | Saved evidence |
| --- | --- | --- | --- |
| Linear Equations | Which number was moved? | எந்த எண்ணை மறுபக்கத்திற்குக் கொண்டு சென்றார்? | **7** on the original board at 00:06 |
| Linear Equations | Why did the teacher subtract seven? | ஆசிரியர் ஏன் ஏழைக் கழித்தார்? | Subtracting seven from both sides at 00:14 |
| Linear Equations | What happened in the previous step? | முந்தைய படியில் என்ன நடந்தது? | A captured explanation from the preceding board state, when available |
| Linear Equations | Show me the original equation. | அசல் சமன்பாட்டைக் காட்டு. | The initial equation and its explanation at 00:01 |
| Right-Angled Triangles | Where is the right angle? | செங்கோணம் எங்கே உள்ளது? | The right angle at vertex B at 00:10 |
| Right-Angled Triangles | Which side is the hypotenuse? | கர்ணம் எது? | Side AC at 00:20 |

Ask an unrelated question such as *Who wrote Hamlet?* to see the missing-evidence response. The student can continue exploring the board afterward.

## How binding works

The shared TypeScript engine in [src/core](src/core) operates on a lesson-relative clock measured in milliseconds. Board objects have stable IDs. Each significant board edit stores a labelled snapshot with copies of the objects as they existed at that time.

1. A speech segment supplies its original text, language, start, and end. English and Tamil reference patterns identify explicit labels, requested object types, deictic words such as “this,” and requests about the previous step.
2. The engine examines gestures during the utterance and in a short surrounding window. It looks up the board visible at each gesture. A gesture immediately before a board change cannot identify an object on the newly displayed board.
3. Candidate scores combine target selection, pointer distance, timing, matching labels, and object type. A minimum score and a required lead over competing candidates determine whether the result is sufficiently supported.
4. A confirmed binding stores the segment ID, snapshot ID, object ID, timestamp, score, and reason. Weak or competing candidates remain unresolved for teacher review. The scores express rule strength and have no probabilistic calibration.
5. Student retrieval searches confirmed evidence using the lesson title, transcript, object labels, and concept phrases in both languages. Original-board and previous-step questions also use the timeline. Every returned explanation comes from a stored segment or its authored translation.

## Project map

| Path | Responsibility |
| --- | --- |
| [src/core](src/core) | Domain models, session time, snapshot history, candidate ranking, evidence retrieval, bilingual fixtures |
| [src/components](src/components) | Shared interactive SVG board and reusable UI |
| [src/teacher](src/teacher) | Authoring, stateful capture, recording consent, binding review and publishing |
| [src/student](src/student) | Published lesson browser, questions, speech controls, evidence and timeline |
| [server](server) | Express API, validation, JSON persistence and production entry point |
| [tests](tests) | Automated engine and server checks |
| [Dockerfile](Dockerfile) and [docker-compose.yml](docker-compose.yml) | Multi-stage production image, unprivileged runtime, published port, volume and health check |

React, Vite, TypeScript, and Tailwind CSS provide the frontend. The client uses the browser’s speech recognition, speech synthesis, and MediaRecorder interfaces when available. Express serves the frontend and API from the same origin.

### Local API

| Method and route | Purpose |
| --- | --- |
| `GET /api/health` | Service health |
| `GET /api/lessons` | Local lesson collection, including the labelled demonstration data |
| `PUT /api/lessons/:id` | Validate and persist an authored lesson with its snapshots, segments, and bindings |
| `DELETE /api/lessons/:id` | Remove an authored lesson and its associated content |

Creating a lesson returns HTTP 201 with an assigned `revision`. Send the latest revision with subsequent saves. A conflicting edit returns HTTP 409 so another session’s work can be reloaded. Demonstration IDs are read-only. The API checks the request size, object bounds, timestamp order, references between records, and the format and container signatures of audio clips before persisting a lesson.

## Hackathon requirement map

| Requirement | Where to verify it |
| --- | --- |
| Key-free deployment and persistence | Compose builds a production image, maps port 3000, checks health, and mounts a named volume. Create a lesson, restart the service, and reopen **My lessons**. |
| Teacher capture and authoring | In Teacher Studio, create a lesson, add objects, point while recording or typing, review the association, and publish. |
| Physical classroom capture | Use a consented camera and optional microphone, or a local video. Save a frame, publish, then open the timestamped photo in Student Workspace. |
| Genuine semantic binding and ambiguity | The core tests compare near and stale gestures, competing targets, unsupported references, and explicit teacher confirmation. |
| Historical visual context | Edit or erase a board, then open a prior version. The **Board erased** state in Linear Equations illustrates recall after erasure. |
| Evidence-based student questions | Both samples return a source quotation, object, version, timestamp, and confirmation status. An unrelated question produces the missing-evidence state. |
| Bilingual learning | English and Tamil questions retrieve the same evidence in the two seeded examples. Students can switch language and inspect the original statement. |
| Accessibility controls | Use keyboard navigation, visible focus, labelled controls, high contrast, text sizing, diagram descriptions, dictation, and read-aloud playback. |
| Privacy and input handling | Teacher consent, short bounded audio clips, local storage, validated lesson payloads, and deletion of authored lessons. |

## Tests and verification

```sh
npm run typecheck
npm test
npm run build
```

The engine tests exercise gesture-based and ambiguous binding, timestamp windows, stable identifiers, history after erasure, bilingual retrieval, and missing evidence. The API and persistence suite exercises saving, publishing, restart, deletion, and input validation. To check the complete application manually, start it and follow the three-minute demonstration above.

### Verified on the development machine

| Check | Result |
| --- | --- |
| Strict TypeScript check and Vite/Express production build | Passed on Windows with Node.js 24.18.0. |
| Automated engine and HTTP tests | All 28 passed, including key-free startup, restoration after a restart, image validation, bounded retries for transient Windows file locks, and natural spoken English and Tamil phrasings. |
| Voice failure handling in Chromium 149 | Denied microphone access, network errors, stale recognition callbacks, interrupted read-aloud, missing Tamil voices and browsers without speech APIs all leave typed input working. |
| Isolated production startup | Built a separate project copy and launched its compiled server with an empty lesson store, no `.env`, and no API credentials. The main page, JavaScript bundle, health route and both seeded lessons passed HTTP checks. |
| Production HTTP | The application and built assets were served on port 3000. The health endpoint returned `{"status":"ok"}`. |
| CI HTTP checks exercised locally | Both phases of the CI smoke script passed against a native production process on port 3000 with no credentials. Publishing, process restart, retrieval of the saved board and deletion all passed. |
| Teacher workflow in Chromium 149 | Created and edited a lesson, selected a term by keyboard, captured and played a synthetic microphone clip, reviewed an ambiguous binding, cleared the board, published, reloaded, restored the original term in Student Workspace, and deleted the test lesson. |
| Student workflow in Chromium 149 | Checked English and Tamil evidence, unknown questions, the original teacher quotation, and read-only navigation. Tested a 390px viewport, high contrast and 125% text. Dictation, stop and replay callbacks used a test speech provider. |
| Classroom capture in Chromium 149 | Used synthetic camera and microphone input to exercise consent, recording, playback, file validation and timestamped image capture. Checked saved JPEGs after reload, the student photo gallery and device release on close. |
| Written Tamil demonstration content | AI bilingual editorial review completed for eight teacher statements, eight board states and six question pairs. [Tamil review record](docs/tamil-review.md) |
| Container execution on GitHub-hosted Ubuntu | **Passed.** The workflow built and started the app without a `.env` file, checked port 3000 in Chromium, and verified that a published lesson survived container recreation. [Successful Docker validation run for commit dedfa83](https://github.com/arunveerappan10/KuralVizhi/actions/runs/46474672702) · [Workflow](.github/workflows/docker-validation.yml) |

The workflow builds and starts the application from a checkout without a `.env` file. It checks the health endpoint, bundled assets, published demonstrations, and real Chromium interactions on port 3000. It creates a test lesson, recreates the service, and checks that the lesson and board survive in the named volume. Failures include Compose status and container logs in the job output. The cleanup step removes the job’s containers and volume. The passing hosted job is the Docker acceptance result.

For repeatable browser checks, run the production server in one terminal. In another, run the following optional test setup. The teacher and classroom checks use synthetic devices and remove their temporary fictional lessons. The student check uses the built-in demonstrations.

```sh
npm install --no-save --package-lock=false playwright@1.61.1
npx playwright install chromium
npm run test:teacher-browser
npm run test:student-browser
npm run test:classroom-browser
npm run test:voice-browser
```

## Privacy, browser capabilities, and prototype limits

- **Local access.** The prototype has no accounts or role-based authorization. Anyone with network access to this server can use its lesson API. Run it in a trusted demo environment. Public or school deployments require access controls and an appropriate retention policy.
- **Microphone and recording.** Teacher clips run for up to 30 seconds. The client accepts WebM, Ogg, and MP4 audio with a 1 MiB limit per clip. Saved recordings accompany their lesson in local storage. Use fictional or consented material. Browser dictation may send audio to the browser vendor’s speech service.
- **Speech and languages.** Recognition needs browser support and a working microphone. Dictation can fail when the browser’s speech service is offline. Typed input and local retrieval continue to work. Synthesized playback depends on device voices. Tamil sample responses are authored translations. Newly created lessons retain their original transcript language.
- **Classroom scope.** Digital SVG objects can be bound to speech. Saved camera and video frames are visual references for teachers and learners. Handwriting recognition and gesture interpretation would need an additional implementation.
- **Accessibility scope.** The interface includes accessibility controls and spoken descriptions. A screen-reader and assistive-technology audit is still needed before claiming compliance.
- **Storage scope.** Local JSON storage fits a single-server hackathon deployment. The server allows up to 200 authored lessons and 12 MiB per lesson, including embedded audio. It serializes mutations and replaces each lesson file using a temporary file in the same directory. For backups, stop the process and copy the data directory or back up the named volume before moving the deployment.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Port 3000 is in use | Stop the process using the port or change the host-side Compose port mapping. Direct Node runs also accept the `PORT` process environment variable. |
| The image build cannot download packages | Check network access for Docker image pulls and npm dependency installation, then rerun the build. |
| Docker cannot connect to its daemon | Start the local Docker engine, then run `docker compose up --build` again. Use the Node instructions when working on a machine without Docker. |
| No microphone prompt or no transcript | Open the app on localhost or HTTPS, check site microphone permissions, consent to capture in the studio, and check the browser’s speech capabilities. Use the transcript field if dictation is unavailable. |
| A recording has no transcript | Type and review the explanation, then select **Add explanation**. The audio and transcript can be saved together. |
| Tamil speech playback is unavailable | Install a Tamil system voice supported by the browser or read the displayed Tamil response. |
| A reference is unresolved | Open the review item and choose an object from that saved board. For the next segment, select the object while speaking or typing. |
| A published lesson is missing | Wait for **Saved locally**, reopen Student Workspace, and check the service’s health endpoint. Confirm the same data directory or volume is mounted after a restart. |
