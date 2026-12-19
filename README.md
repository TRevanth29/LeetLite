# LeetSimple

LeetSimple puts a short, animated walkthrough in the LeetCode description area. Each lesson explains what an example means, which choices are valid and what the problem expects you to return or change. The algorithm is yours to work out.

![Two Sum preview with Simplify beside Hint in light mode and the inline walkthrough in dark mode](preview.png)

## Run locally

1. Download and unzip the extension or check out this branch.
2. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**.
3. Select the directory containing `manifest.json`. Refresh any open LeetCode tabs.
4. Click the extension icon to find a problem, or open [Rotate Image](https://leetcode.com/problems/rotate-image/description/). Choose **Simplify** beside **Hint**. On problems without a hint, look at the end of the same row. If the header is unavailable, a small fallback button appears above the statement.
5. Press **Play** or step through at your own pace. Drag the timeline to revisit a step. **Show Original** pauses playback and restores the page.

Use **Voice** to read the English captions aloud. This control is disabled if the browser offers no local English voice. Speed changes and pause/resume restart the current caption. The player respects reduced motion. If the browser takes longer than 41.7 ms between sampled frames, the current lesson switches to instant transitions. If the original example boundary is unclear, use **Show Original** to see the full text and constraints.

## Coverage

The first collection follows the Arrays section of [Striver’s A2Z DSA Sheet](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet). The [community mapping](https://github.com/divyansh1502/Striver-A2Z-DSA-Sheet/blob/main/03-Arrays/Arrays_Ques.md) helped match problems. Numbers in the popup indicate local reading order. Each walkthrough uses the LeetCode version, including right rotation in Rotate Array, spare capacity in Merge Sorted Array and duplicate-first output in Set Mismatch. Problems without a lesson keep their original page.

<details>
<summary>Browse the initial 27 lessons</summary>

- [Remove Duplicates from Sorted Array](https://leetcode.com/problems/remove-duplicates-from-sorted-array/description/)
- [Rotate Array](https://leetcode.com/problems/rotate-array/description/)
- [Move Zeroes](https://leetcode.com/problems/move-zeroes/description/)
- [Missing Number](https://leetcode.com/problems/missing-number/description/)
- [Max Consecutive Ones](https://leetcode.com/problems/max-consecutive-ones/description/)
- [Single Number](https://leetcode.com/problems/single-number/description/)
- [Two Sum](https://leetcode.com/problems/two-sum/description/)
- [Sort Colors](https://leetcode.com/problems/sort-colors/description/)
- [Majority Element](https://leetcode.com/problems/majority-element/description/)
- [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/description/)
- [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/description/)
- [Rearrange Array Elements by Sign](https://leetcode.com/problems/rearrange-array-elements-by-sign/description/)
- [Next Permutation](https://leetcode.com/problems/next-permutation/description/)
- [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/description/)
- [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/description/)
- [Rotate Image](https://leetcode.com/problems/rotate-image/description/)
- [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/description/)
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/description/)
- [Pascal’s Triangle](https://leetcode.com/problems/pascals-triangle/description/)
- [Majority Element II](https://leetcode.com/problems/majority-element-ii/description/)
- [3Sum](https://leetcode.com/problems/3sum/description/)
- [4Sum](https://leetcode.com/problems/4sum/description/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/description/)
- [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/description/)
- [Set Mismatch](https://leetcode.com/problems/set-mismatch/description/)
- [Reverse Pairs](https://leetcode.com/problems/reverse-pairs/description/)
- [Maximum Product Subarray](https://leetcode.com/problems/maximum-product-subarray/description/)
</details>

## How it works

- `content.js` watches for client-side navigation and description replacement. It requests a lesson by URL slug, ignores stale responses and restores hidden elements on teardown.
- `background.js` reads only packaged lesson JSON and the private player stylesheet. No API keys, analytics, accounts or remote lesson service are required.
- `player.js` renders a shadow DOM board, moves matching values between snapshots and schedules captions. Each scene can be displayed independently. The page button, player and toolbar popup use separate styles in `styles.css`, `player.css` and `lessons.css`.
- `lessons.js` discovers packaged JSON files when the toolbar popup opens.
- The extension runs on leetcode.com so that navigating from the problem list works. Its controls appear only when the problem slug and description element match a packaged lesson.

## Contributing and testing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the one-file lesson format. Run the validator from the repository root with Node.js.

```sh
node tests/validate.mjs
```

Run the browser tests using Python 3 with Playwright and Chromium.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

The default test loads the unpacked extension and intercepts LeetCode requests with controlled HTML. Set `CHROMIUM` to use a specific Chromium executable. For Chromium Headless Shell, set `FIXTURE_RUNTIME=1` to simulate extension messaging and package access. This mode exercises the scripts and UI but does not verify Chrome extension APIs. Both modes are offline tests. Before releasing, check one supported problem, one unsupported problem and navigation between them on the live site.
