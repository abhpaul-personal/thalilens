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

Item recognition was broadly stable: the main dishes were the same across all three runs of each sample, with differences in wording (e.g. "toor" vs "yellow lentil" dal). It was not identical every time. Run 3 of the dal, paneer and rice plate listed a fourth item, a thin yellow dal, that the other two runs didn't.

Best-guess calories moved more than the item names did. Spread is the highest run minus the lowest, as a share of the lowest.

| Sample | Best guess, lowest to highest | Spread | Confidence | Question asked |
|---|---|---|---|---|
| Thali | 825 to 884 kcal | 59 kcal (7%) | 70% | 2 of 3 runs |
| Protein shake | 193 to 209 kcal | 16 kcal (8%) | 60 to 70% | 3 of 3 runs |
| Paratha with gravy | 813 to 961 kcal | 148 kcal (18%) | 60 to 70% | never |
| Dal, paneer and rice | 645 to 765 kcal | 120 kcal (19%) | 60% | 2 of 3 runs |
| Poha | 208 to 260 kcal | 52 kcal (25%) | 80 to 85% | never |

- The thali was the most consistent in relative terms and the protein shake in absolute terms.
- Poha had the largest relative swing (25%), even though it is a single dish and the model was most confident about it. The paratha had the largest absolute swing (148 kcal).
- Confidence stayed within 10 points for every sample, so it was more stable than the calorie figure. High confidence did not mean a stable number, as poha shows.
- A clarifying question was asked in 7 of 15 runs, on the thali, the dal, paneer and rice plate and the protein shake, and never on the poha or the paratha.

These runs measure consistency only. None of the meals were weighed, so they say nothing about accuracy.
