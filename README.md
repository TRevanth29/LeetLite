# LeetLite

LeetLite puts a self-paced walkthrough in the LeetCode description area. Each lesson explains what an example means, which choices are valid and what the problem expects you to return or change. The algorithm is yours to work out.

![LeetLite on Two Sum in light and dark mode, with Back and Next controls](preview.png)

## Run locally

1. Download and unzip the extension or check out this branch.
2. Open `chrome://extensions`, enable Developer mode and choose **Load unpacked**.
3. Select the directory containing `manifest.json`. Refresh any open LeetCode tabs.
4. Open [Rotate Image](https://leetcode.com/problems/rotate-image/description/). Choose **Simplify** beside **Hint**. On problems without a hint, look at the end of the same row. If the header is unavailable, a small fallback button appears above the statement.
5. Choose **Next** or **Back** to move one step at a time. **Show Original** restores the statement. Open **Simplify** again on the same problem to pick up where you left off.

The player respects reduced motion. If the browser takes longer than 41.7 ms between sampled frames, the current lesson switches to instant transitions. If the original example boundary is unclear, use **Show Original** to see the full text and constraints.

## When a lesson is missing

Choose **Simplify** to check for a walkthrough. If one is missing, the LeetLite kitten appears above the original statement. Choose **Contribute simplified version** to open the GitHub repository in a new tab or **Dismiss** to close the notice.

LeetLite checks for the problem’s JSON file again on the next **Simplify** click. For an unpacked install, pull the new files, reload LeetLite at `chrome://extensions` and refresh open LeetCode tabs. Packaged installs get new lessons with the extension update that includes them. A GitHub merge alone does not update an installed extension.

## Toolbar popup

Click the LeetLite icon to see how many questions your installed copy supports. Choose **Contribute** for a downloadable JSON example, instructions and the GitHub contribution guide. The guide and example work offline. Opening the repository requires access while it is private.

The popup recounts the slug-named JSON files in `problems/` every time it opens. Each new question counts once. Editing an existing walkthrough keeps the total unchanged. For an unpacked extension, pull the merged changes and reload the extension. Packaged installs reflect new lessons after updating to a release that includes them.

## Coverage

The first collection follows the Arrays section of [Striver’s A2Z DSA Sheet](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet). The [community mapping](https://github.com/divyansh1502/Striver-A2Z-DSA-Sheet/blob/main/03-Arrays/Arrays_Ques.md) helped match problems. Each walkthrough uses the LeetCode version, including right rotation in Rotate Array, spare capacity in Merge Sorted Array and duplicate-first output in Set Mismatch. The second collection covers ten problems from the Binary Search section. Problems without a lesson keep their original page.

<details>
<summary>Arrays (27 lessons)</summary>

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

<details>
<summary>Binary Search (10 lessons)</summary>

- [Binary Search](https://leetcode.com/problems/binary-search/description/)
- [Search Insert Position](https://leetcode.com/problems/search-insert-position/description/)
- [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/description/)
- [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/description/)
- [Search in Rotated Sorted Array II](https://leetcode.com/problems/search-in-rotated-sorted-array-ii/description/)
- [Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/description/)
- [Single Element in a Sorted Array](https://leetcode.com/problems/single-element-in-a-sorted-array/description/)
- [Find Peak Element](https://leetcode.com/problems/find-peak-element/description/)
- [Sqrt(x)](https://leetcode.com/problems/sqrtx/description/)
- [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/description/)
</details>

## How it works

- `content.js` watches for client-side navigation and description replacement. It requests a lesson by URL slug, ignores stale responses and restores hidden elements on teardown.
- `background.js` reads only packaged lesson JSON and the private player stylesheet. No API keys, analytics, accounts or remote lesson service are required.
- `player.js` renders a shadow DOM board, moves matching values between steps and updates the caption when you choose Back or Next. Each scene can be displayed independently. The page button, player and toolbar popup use separate styles in `styles.css`, `player.css` and `lessons.css`.
- `lessons.js` counts packaged JSON files when the toolbar popup opens.
- The extension runs on leetcode.com so that navigating from the problem list works. The Simplify button appears when a problem URL and description are present.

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


## Privacy

See [PRIVACY.md](PRIVACY.md) for the extension's site access, local processing, storage and network behavior.

## License

LeetLite's original project materials are licensed under the [MIT License](LICENSE). Third-party names, marks and content remain subject to their respective rights. LeetLite is an independent project and is not an official LeetCode product.
