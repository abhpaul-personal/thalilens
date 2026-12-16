# Eval: sample-meal estimates

Three real calls to the deployed `/api/estimate` for each of the 5 sample photos in `public/samples/` (15 calls total), run directly against a real demo account's cookie so each call bypasses the `sample_estimate_cache` (Part 6) and hits the model fresh every time. This can't be run from this sandbox — it needs the live, deployed app and a real `ANTHROPIC_API_KEY` in production, neither of which this environment can reach. **Not yet run; this file is the runbook plus the empty table to fill in.**

## How to run it

```bash
# 1. Create a demo account on the live deploy and capture its tester cookie
curl -i -c cookies.txt https://<your-deploy>/ -X GET
curl -i -b cookies.txt -c cookies.txt -X POST https://<your-deploy>/ # "Try the demo" form submit

# 2. For each sample file, 3 times, call the real estimate endpoint
for file in thali dal-paneer-rice poha paratha-gravy protein-shake; do
  for i in 1 2 3; do
    b64=$(base64 -i "public/samples/$file.jpg")
    curl -s -b cookies.txt -X POST https://<your-deploy>/api/estimate \
      -H "Content-Type: application/json" \
      -d "{\"imageBase64\": \"$b64\"}" \
      | tee -a "docs/eval-raw-$file-$i.json"
  done
done
```

Record, per run: items recognised, grams, calorie range + best guess, confidence, whether a question was asked.

## Results

| Sample | Run | Items | Calories (best) | Confidence | Question asked? | Actual (weighed) |
|---|---|---|---|---|---|---|
| Thali | 1 | — | — | — | — | |
| Thali | 2 | — | — | — | — | |
| Thali | 3 | — | — | — | — | |
| Dal, paneer and rice | 1 | — | — | — | — | |
| Dal, paneer and rice | 2 | — | — | — | — | |
| Dal, paneer and rice | 3 | — | — | — | — | |
| Poha | 1 | — | — | — | — | |
| Poha | 2 | — | — | — | — | |
| Poha | 3 | — | — | — | — | |
| Paratha with gravy | 1 | — | — | — | — | |
| Paratha with gravy | 2 | — | — | — | — | |
| Paratha with gravy | 3 | — | — | — | — | |
| Protein shake | 1 | — | — | — | — | |
| Protein shake | 2 | — | — | — | — | |
| Protein shake | 3 | — | — | — | — | |

"Actual (weighed)" is left blank deliberately — no reference value is invented; fill it in only if a sample's ingredients were actually weighed.

## Run-to-run consistency

To fill in once the table above is populated: do the 3 runs per sample agree closely on items and grams, or does confidence/calorie range swing meaningfully between runs on the same photo?
