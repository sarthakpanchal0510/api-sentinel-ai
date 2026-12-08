# API Sentinel AI

API Sentinel AI is an interactive demo of an API monitoring dashboard. It uses sample data to show endpoint health, latency trends, alerts, and predicted failure risk. Endpoint checks, risk scores, and sign-in are simulated. Your edits and alert acknowledgements are saved in your browser.

[Open the live dashboard](https://sarthakpanchal0510.github.io/api-sentinel-ai/)

## Explore the demo

- From the dashboard, select **Payments API** and open **AI Insights** to compare an observed anomaly with a five-minute failure risk score.
- In **Endpoints**, add a sample service, edit its check interval, or pause monitoring. New services start in the pending state.
- In **Alerts**, open a warning, acknowledge it, and follow the link to its endpoint.
- In **Analytics**, choose an endpoint and time range, then export the sample metrics as a CSV.

## Console layout

The Operations Overview links fleet health and incident counts to filtered views. Investigate First ranks high-risk endpoints and opens their AI Insights tabs. Analytics includes endpoint, time-range, and timezone filters, aligned latency and error-rate charts, a numeric table alternative, and a CSV export of the endpoint breakdown. Values are illustrative.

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
