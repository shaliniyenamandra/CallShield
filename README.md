![CallShield — an arrest threat at 00:23, a payment demand at 00:27](docs/timeline.svg)

<div align="center">

**MULTILINGUAL SCAM DETECTION**　·　**LOCAL AI**　·　**ANDROID + WEB**

[**Try it in 60 seconds**](#try-it-in-60-seconds)　 • 　[**See the evidence**](#the-intervention-window)　 • 　[**Run the checks**](#verify-the-results)　 • 　[**Explore the AI**](local/knowledge.py)

</div>

# Can we spot the scam before the caller asks for money?

A caller claims to be a police officer. There’s a warrant in your name. You’re told to stay on the line.

**CallShield flags this sequence before the caller mentions a transfer.** It shows which phrases raised the alarm, when they appeared and what the listener can do next. Try deleting the final payment demand in the sample. The warning still appears on line three.

<p align="center">
  <img src="docs/start.png" width="31%" alt="CallShield recording and incident desk options">
  <img src="docs/lab.png" width="31%" alt="Transcript Lab showing the first critical warning on line three">
  <img src="docs/call.png" width="31%" alt="Playback warning with Telugu guidance and a payment demand">
</p>

<div align="center">

**3 languages**　 / 　**10 signal categories**　 / 　**5 reviewed timelines**　 / 　**69 engine checks**

</div>

## Try it in 60 seconds

From the repository root, start the web app with Python 3.

~~~sh
python -m http.server 8080 --bind 127.0.0.1 --directory web
~~~

Open [CallShield](http://127.0.0.1:8080) and select **Try a sample transcript**. Edit the caller’s words, then select **Check transcript**. This path runs the same rules as playback without downloading a model or storing an incident.

| Try this input | What to look for |
| --- | --- |
| The four-line example with its last line deleted | Authority + legal threat + isolation reach critical risk on line 3 |
| Never share your OTP | The prevention message is suppressed |
| వెంటనే మూడు లక్షలు పంపండి | A direct payment demand in Telugu |
| अभी पैसे भेजो | A direct payment demand in Hindi |

For the full workflow, choose **Check a recording** and add a short, non-sensitive audio clip. Expand **Timed transcript** and paste these synthetic phrases. The numbers mark seconds into playback. Use a clip longer than 12 seconds.

~~~text
1 I am calling from the police department.
4 There is a warrant in your name.
7 Stay on the line.
11 Transfer one lakh immediately.
~~~

Open **Incident desk** in a second tab of the same browser profile. Watch the case appear at the critical warning and update when the payment demand arrives. **Reset** clears the recording session in the current web tab. **Clear demo history** separately removes saved browser reports, which can contain transcript text.

## The intervention window

Four reviewed calls contained an arrest threat followed by a demand for money. The [timeline tests](local/test-engine.cjs) replay each annotated phrase in order and check when the detector first recognises each signal.

| Reviewed call | Arrest threat | First demand | Gap | Requested |
| --- | ---: | ---: | ---: | ---: |
| A | 00:23 | 00:27 | **4 s** | ₹1,00,000 |
| B | 00:26 | 00:29 | **3 s** | ₹1,00,000 |
| C | 00:42 | 00:46 | **4 s** | ₹3,00,000 |
| D | 00:31 | 00:36 | **5 s** | ₹3,00,000 |

The fifth call took a different path. Questions about bank access followed investigation pressure. CallShield has a separate privacy warning for this combination.

> **How to read these numbers**
> The gaps come from approximate, human-reviewed [phrase timings](web/cues.js). They describe the conversations. They do not measure transcription latency, model accuracy or money saved. Exact file matches use prepared notes. Original recordings are excluded.

## Inside CallShield

~~~mermaid
flowchart TD
  A[Recording] --> B[Reviewed notes or timed text]
  A --> C[Whisper transcription]
  C --> D[Optional local Qwen labels]
  C --> E[Timed phrases]
  B --> E
  D --> E
  E --> F[Multilingual rules and context]
  F --> G[Warning with phrase evidence]
  G --> H[Incident desk]
  G --> I[Trusted contact draft]
~~~

| Component | Engineering decision | Inspect |
| --- | --- | --- |
| Detection | Combine authority, threats and isolation across phrases. Suppress common prevention messages and past transfers. | [Rule engine](web/engine.js) |
| Speech | Browser Whisper Tiny runs with WebAssembly. The local Python service uses faster-whisper with CPU INT8 inference. | [Browser](web/app.js) · [Python](local/server.py) |
| Local classification | Qwen receives six phrases at a time with up to three preceding phrases. A strict schema requires one permitted label per input line. The original wording remains available for review. | [Classifier](local/knowledge.py) |
| Evidence | Guidance references are attached after classification so advisory text stays out of the caller transcript. | [Contract tests](local/test_model_contract.py) |
| Android | A Java WebView bridge supports vibration, a floating shield and an SMS draft that the user reviews. | [MainActivity](local/app/src/main/java/in/callshield/demo/MainActivity.java) |

**Where AI runs.** The public web build supports optional browser transcription and deterministic risk analysis. The local build adds Ollama and Qwen. Local classification can use later phrases in the same batch before playback, so use the rules-only path for timing comparisons.

## Verify the results

Use Python 3.11+ and Node.js 20+. The core suite needs no package installation, model weights, API keys or private audio.

~~~sh
python verify.py
~~~

- **69 JavaScript checks** cover warning timing, direct demands, negation and historical transactions.
- **7 Python tests** cover mocked model responses and timed input validation. They include malformed output and preservation of Telugu evidence.
- The runner also checks JavaScript syntax and verifies identical detection rules and reviewed notes across both builds. [GitHub Actions](.github/workflows/checks.yml) runs it on pushes and pull requests.

<details>
<summary><strong>Run the optional browser tests</strong></summary>

~~~sh
python -m pip install playwright
python -m playwright install chromium
python browser_check.py
~~~

The [browser test](browser_check.py) creates silent WAV data in memory. It checks the sample, multilingual edits, playback, cancelling Reset, confirming Reset and report retention at 360 px and 1200 px.

</details>

<details>
<summary><strong>Run local speech, Qwen and Android</strong></summary>

From the repository root, run the local training server.

~~~sh
cd local
python server.py
~~~

Open [the local console](http://127.0.0.1:8765). The terminal prints a fresh training desk password each time the server starts. Keep this service on loopback. The shared in-memory clips and cases clear on restart. Browser storage persists separately.

On Windows, start Ollama with the qwen3.5:2b model available. Run SetupAI.cmd for speech dependencies, then RunAI.cmd. Run the live six-example check separately with the following command from the local directory.

~~~sh
python CheckModel.py
~~~

The optional classifier covers up to 120 phrases. Model checks require a running Ollama instance. First-use speech downloads require network access. Recognition quality varies by language, accent and recording.

For Android, open the local directory in Android Studio with JDK 17 and SDK 35. Build the app module and connect a USB debugging device to the running laptop service.

~~~sh
adb reverse tcp:8765 tcp:8765
~~~

The Android source uses the local UI. Transcript Lab and session Reset are web features. The Android build and physical device behavior require separate verification.

</details>

## Deployment and scope

For Vercel, set **Root Directory** to **web**, choose **Other** and leave the build command empty. Only the [static site](web/) belongs on the public host. Keep the Python server, training desk credentials and local models on the laptop.

CallShield is a recorded-call training prototype. It does not intercept cellular calls, contact law enforcement or automatically send messages. A missed warning cannot establish that a call is safe. Use fictional details and recordings you have permission to process.

[PIB digital arrest advisory](https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2355644&lang=2&reg=48) · [RBI fraud awareness](https://www.rbi.org.in/FinancialEducation/FLW2026/English/69656_RBI%20FLW%20KYC%20Fraud%20POSM_Leaflet%20A5.pdf) · [SnorCall research](https://www.usenix.org/conference/usenixsecurity23/presentation/prasad)
