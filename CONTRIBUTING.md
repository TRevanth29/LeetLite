# Add a LeetLite walkthrough

Pick a problem from Striver’s A2Z sheet that has a matching LeetCode page. Write your own example, text and diagrams. Explain the task and common mistakes without giving away the algorithm. Include the A2Z topic and LeetCode link in the pull request.

## Content and licensing

Contributions must be your own work or material you have permission to submit under the [MIT License](LICENSE). Write independent explanations, choose your own example inputs and create your own diagrams. Link to the LeetCode problem and relevant learning resources. Do not copy problem statements, editorials, screenshots, logos, illustrations or other third-party assets without permission. Identify the source and applicable license of any permitted third-party material, and discuss it with the maintainer before including it.

Avoid including API keys, credentials, personal information or private account details in commits, issues, or attachments.

## One file per problem

Copy `problems/two-sum.json` or `problems/rotate-image.json` to `problems/<slug>.json`. The slug is the part of the URL after `/problems/` and before the next slash. The popup counts every new slug-named JSON file automatically when it is installed. Keep a unique positive `order` number for the reading order, a short `topic`, a `title` and at least two `steps`.

Each step is a complete picture. The player moves tiles of equal value from their previous positions. Duplicate values are matched by occurrence from left to right. Choose small inputs so every tile is legible on a narrow screen.

```json
{
  "heading": "Which two positions work?",
  "caption": "Three and five are in different slots. Together they make eight.",
  "label": "Input",
  "values": [4, 3, 8, 5],
  "indices": true,
  "focus": [1, 3],
  "dim": [0, 2],
  "fact": "3 + 5 = 8"
}
```

- Use a brief heading, a label for the board and a fact showing the key calculation or result. Write a short caption that explains the change without relying on colour. Each step stays visible until the reader chooses Back or Next.
- Fill `values` with numbers or short strings. The default board is a single row. For a matrix, flatten the rows and specify `columns` between 1 and 9. Rows must be complete.
- Optional `focus`, `reject` and `dim` lists contain zero-based positions. They mark selected, invalid and background tiles respectively. Each position can occur in only one list. Set `indices` to true to label a single row.
- Start with the goal, show a concrete choice, explain one tricky rule and end with the expected output or mutation. Check examples by hand, especially repeated values, ties and boundary cases.
- Run `node tests/validate.mjs`, then reload the unpacked extension and refresh the problem page. Test Back and Next at both ends of the lesson, then switch to the original and return to the same step. Submit the JSON file in a pull request.

A new layout such as a tree or graph will need a shared renderer and validation support before contributors can use it in JSON.

## Interface checks

- Match the live problem header. Keep the star and label together, preserve keyboard focus rings, and wrap whole controls when space runs out. Check light and dark themes and a 300 px viewport.
- Use the site's neutral surfaces and shades of one accent hue. Keep small labels readable, put code and numbers in a monospace face with slashed zeros where supported, and explain invalid choices in words. Extend highlights past glyphs.
- Animate movement with transforms, fade overlapping elements together, and respect reduced motion. Test the 24 FPS fallback. On the toolbar page, keep metadata and the preview current without changing LeetCode’s document head.
