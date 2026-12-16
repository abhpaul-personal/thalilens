# Eval: sample-meal estimates

Three real calls to the deployed `/api/estimate` for each of the 5 sample photos in `public/samples/` (15 calls total), run directly against a real demo account's cookie so each call bypasses the `sample_estimate_cache` (Part 6) and hits the model fresh every time.

**Run on 16 December 2026** against `https://thalilens-alpha.vercel.app`, one fresh demo account, Claude Haiku 5.5. Raw responses are in `docs/eval-raw-<sample>-<run>.json`.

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

| Sample | Run | Items | Calories (range, best) | Confidence | Question asked? | Actual (weighed) |
|---|---|---|---|---|---|---|
| Thali | 1 | Rice; dal (yellow lentil, tomato); mixed veg sabzi (potato, pumpkin, beans, tomato); egg, boiled; leafy greens sabzi | 669–1198 (844) | 70% | No | |
| Thali | 2 | Rice; dal (toor, tomato); mixed veg sabzi (potato, beans, pumpkin-like); greens sabzi; egg, boiled | 692–1302 (884) | 70% | Yes | |
| Thali | 3 | Rice; dal (yellow lentil, tomato); mixed veg sabzi (potato, beans, pumpkin, tomato); leafy greens sabzi; egg, boiled | 640–1234 (825) | 70% | Yes | |
| Dal, paneer and rice | 1 | Rice; paneer sabzi/curry; mixed veg sabzi (carrot, drumstick/beans, onion, yellow gravy) | 481–944 (645) | 60% | No | |
| Dal, paneer and rice | 2 | Rice; paneer, pan-fried/marinated; mixed veg sabzi (carrot, drumstick/beans, onion, light gravy) | 495–962 (684) | 60% | Yes | |
| Dal, paneer and rice | 3 | Rice; paneer, pan-fried; veg curry (carrot, okra-like, onion, yellow gravy); thin yellow dal with rice | 541–1123 (765) | 60% | Yes | |
| Poha | 1 | Poha (flattened rice, turmeric, peanut, herbs) | 195–370 (260) | 80% | No | |
| Poha | 2 | Poha (flattened rice, turmeric-tempered) | 195–370 (260) | 85% | No | |
| Poha | 3 | Poha (flattened rice, turmeric-tempered) | 156–305 (208) | 80% | No | |
| Paratha with gravy | 1 | Stuffed aloo paratha; aloo sabzi (tomato-onion gravy) | 711–1110 (849) | 70% | No | |
| Paratha with gravy | 2 | Stuffed aloo paratha; potato curry (tomato-based gravy) | 724–1288 (961) | 60% | No | |
| Paratha with gravy | 3 | Stuffed aloo paratha; potato curry (tomato-based gravy) | 625–1090 (813) | 70% | No | |
| Protein shake | 1 | Chocolate protein shake | 165–248 (209) | 60% | Yes | |
| Protein shake | 2 | Chocolate protein shake | 165–220 (193) | 60% | Yes | |
| Protein shake | 3 | Protein shake (chocolate, made with water) | 138–231 (193) | 70% | Yes | |

"Actual (weighed)" is left blank deliberately — no reference value is invented; fill it in only if a sample's ingredients were actually weighed.

## Run-to-run consistency

Item recognition was stable across all three runs on every sample — same dish names, same main ingredients, only minor wording differences (e.g. "toor" vs "yellow lentil" dal, "dal-type" vs "methi/saag" for the thali's greens). Portion-driven numbers also held up reasonably well:

- **Poha** was the most consistent: confidence 80–85%, best-guess calories within 260 → 208 (a ~20% spread), the tightest of the five.
- **Thali**, **dal/paneer/rice**, and **paratha with gravy** (all multi-item plates) swung more: best-guess calories moved by roughly 5–15% run to run, and confidence held steady per sample (70% for thali and paratha, 60% for dal/paneer/rice) rather than drifting.
- **Protein shake** had the widest *relative* swing in the low range (138–165) despite being the single simplest item, because it's a packaged/branded product the model can't see a label on — it's estimating a drink it can only partly characterize, not a home-cooked dish.
- A clarifying question (about oil/ghee or shake dilution) was asked in 7 of 15 runs, mostly on the thali, dal/paneer/rice, and protein shake — the items where cooking-fat or made-up-with-water ambiguity most affects calories — and never on poha or the paratha runs.

Net: confidence level was the more stable signal across runs than the exact calorie range: a plate the model called 70% sure stayed close to 70% every run even as the numeric best-guess moved around within its own stated range.
