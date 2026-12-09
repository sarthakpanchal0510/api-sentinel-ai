# API Sentinel AI

API Sentinel AI is an interactive demo of an API monitoring dashboard. It uses sample data to show endpoint health, latency trends, alerts, and predicted failure risk. Endpoint checks and sign-in are simulated. Two trained forests score the bundled synthetic telemetry windows in the browser. Your edits and alert acknowledgements are saved in your browser.

[Open the live dashboard](https://sarthakpanchal0510.github.io/api-sentinel-ai/)

## Explore the demo

- From the dashboard, select **Payments API** and open **AI Insights** to compare an observed anomaly with a five-minute failure risk score.
- In **Endpoints**, add a sample service, edit its check interval, or pause monitoring. New services start in the pending state.
- In **Alerts**, open a warning, acknowledge it, and follow the link to its endpoint.
- In **Analytics**, choose an endpoint and time range, then export the sample metrics as a CSV.

## Dashboard appearance

Choose **Dark** or **Light** in the navigation bar. Dark emphasizes the response-time chart on charcoal surfaces. Light leads with fleet health on an off-white canvas. Both use the same endpoint observations and model scores. The browser remembers the selection.

[Dark screenshot](docs/dashboard-dark.webp) · [Light screenshot](docs/dashboard-light.webp)

## Console layout

The Operations Overview links fleet health and incident counts to filtered views. Select Elevated risk to filter the inventory, then open an endpoint’s AI Insights tab. Analytics includes endpoint, time-range, and timezone filters, aligned latency and error-rate charts, a numeric table alternative, and a CSV export of the endpoint breakdown. Values are illustrative.

## Machine learning

**Isolation Forest** flags unusual current measurements. It learns from quiet training runs. **Random Forest** scores the onset of an outage in the next five minutes for endpoints that are still responding. The 0–100 risk score is uncalibrated. In **Endpoints → Payments API → AI Insights**, the browser traverses the trained trees for both results. Added endpoints and already-down endpoints have no eligible sample window.

Both models use ten consecutive one-minute observations. Inputs are latest p95 latency and error percentage, their ten-minute means, and the differences between the means of the final and first three minutes. Only the training label looks ahead. Each simulated run has its own baseline, noise, and scenario (quiet, transient spike, gradual failure, or sudden failure).

### Held-out synthetic evaluation

Training uses 160 complete simulated runs (seeds 0–159). Testing uses 60 separate runs (seeds 160–219), including 37 outages. No windows cross run boundaries. Each uninterrupted warning counts as one alert episode. A timely warning starts within the five minutes preceding outage onset.

| Method | Outages warned | False alert episodes | Median lead on warned outages |
| --- | ---: | ---: | ---: |
| Random Forest at 60/100 | 9 of 37 | 22 | 2 minutes |
| Fixed p95 threshold at 400 ms | 7 of 37 | 6 | 3 minutes |

Isolation Forest reached 37.4% precision and 100% recall against the simulator's per-minute anomaly label (pressure at least 0.4). Its decision threshold was fitted with 3% contamination on quiet training windows. The forecast detected two additional incidents at the cost of more false alerts. These results measure behavior on this generator; performance on real APIs is unknown.

### Reproduce the models

With Python 3.12 and Node.js available, run the following from the repository root. Training regenerates the browser trees, evaluation metrics, and held-out parity fixtures. The Node check compares browser inference with scikit-learn for both forests.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r ml/requirements.txt
python ml/train.py
node ml/check.cjs
```

## Run locally

With Git and Python 3 installed, run these commands in a terminal.

```sh
git clone https://github.com/sarthakpanchal0510/api-sentinel-ai.git
cd api-sentinel-ai
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local dashboard](http://127.0.0.1:8000/). The browser loads the HTML, CSS, and JavaScript directly. Press Ctrl+C in the terminal to stop the server.

## Make and release changes

1. Create a feature branch from the latest `main`.
2. Edit `app.js` for dashboard behavior and sample data, `style.css` for layout, or `index.html` for the page shell. Run the site locally and test the affected flow.
3. Update this README in the same pull request whenever a change affects features, setup, or deployment. Include what changed and how it was tested in the pull request description.
4. After review, merge into `main`. GitHub Pages publishes the repository root at the live dashboard URL above. Check the [deployment runs](https://github.com/sarthakpanchal0510/api-sentinel-ai/actions) and verify the affected flow on the live site.

To roll back a release, revert its change through a pull request and merge the revert into `main`. GitHub Pages will publish the reverted version.
